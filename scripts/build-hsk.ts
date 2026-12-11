/**
 * Build HSK 1-6 vocabulary (HSK 3.0 exam syllabus, Nov 2025) from open datasets.
 *
 *   npm run build:hsk      → data/hsk/hsk{1..6}.json + data/review/*.csv
 *   npm run import -- --file data/hsk/hsk1.json --level 1 --source auto --prune   (per level)
 *
 * Inputs (downloaded into data/raw/, see README "Nguồn nội dung"):
 *   hsk2025_level_{1..6}.txt   word list + levels       krmanik/HSK-3.0           CC BY-SA 4.0
 *   complete.min.json           readings, POS, radical   drkameleon/complete-hsk   MIT
 *   CVDICT.u8                   Vietnamese meanings      ph0ngp/CVDICT             CC BY-SA 4.0
 *   unihan/                     stroke counts            Unicode Unihan            Unicode License
 *   cmn_sentences / vie_sentences / cmn-vie_links (.tsv)   examples   Tatoeba     CC BY 2.0 FR
 * Curated, self-written inputs (checked into the repo):
 *   supabase/seed/hsk1_words.json   hand-written sample words (preferred when they match)
 *   data/examples_src/hsk{1..6}.json hand-written examples per level: { "<hanzi>": [{ hanzi, pinyin, vi }] } (preferred over Tatoeba)
 *   data/overrides.json             hand-written fixes: { "<hanzi>": { pinyin?, meaning_vi?, han_viet? } }
 *   data/hanviet.csv                char,han_viet,pinyin — hand-written Hán-Việt (built from data/hanviet_src_*.txt
 *                                   by scripts/build-hanviet.py); pinyin column only for polyphonic characters
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { convert, pinyin } from "pinyin-pro";

const RAW = "data/raw";
const OUT = "data/hsk";
const REVIEW = "data/review";
const SRC_WORD = "HSK 2025 list: krmanik/HSK-3.0 (CC BY-SA 4.0); meaning: CVDICT (CC BY-SA 4.0); readings/POS: complete-hsk-vocabulary (MIT)";

type Example = { hanzi: string; pinyin: string; vi: string; source?: string };
type OutWord = {
  hanzi: string; pinyin: string; meaning_vi: string; han_viet: string | null; part_of_speech: string | null;
  radical: string | null; stroke_count: number | null; source: string; examples: Example[];
};
type Reading = { pinyin: string; num: string };

const read = (f: string) => readFileSync(f, "utf8");
const csv = (rows: (string | number | null)[][]) =>
  rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n") + "\n";
/** Comparable numeric pinyin: lowercase, ü→v, neutral tone as 5, single spaces */
const numKey = (n: string) =>
  n.toLowerCase().replace(/u:/g, "v").replace(/ü/g, "v").trim().split(/\s+/).map((s) => s.replace(/0$/, "5")).map((s) => (/\d$/.test(s) ? s : s + "5")).join(" ");
const toneless = (n: string) => numKey(n).replace(/\d/g, "");
/** Tone-marked pinyin ("nǐ hǎo", spaced syllables) → numeric ("ni3 hao3"); neutral tone → 5 */
function toNum(marked: string) {
  return marked.trim().split(/\s+/).map((syl) => {
    const d = syl.normalize("NFD");
    const tone = d.includes("\u0304") ? 1 : d.includes("\u0301") ? 2 : d.includes("\u030C") ? 3 : d.includes("\u0300") ? 4 : 5;
    return d.replace(/[\u0300-\u036f]/g, (m) => (m === "\u0308" ? ":" : "")).replace(/u:/g, "v").toLowerCase() + tone;
  }).join(" ");
}
/** Letters only, no tones/spaces: compares "bàba" with "ba4 ba5" */
const letters = (p: string) => p.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z]/g, "").replace(/[0-9]/g, "").toLowerCase();
const isProper = (r: Reading) => /^[A-Z]/.test(r.num) || /^[A-ZĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(r.pinyin);
/** "xiū xi" → "xiūxi"; keep apostrophe before a/o/e syllables ("Xī'ān") */
const joinSyllables = (p: string) => p.trim().split(/\s+/).reduce((acc, s, i) => (i && /^[aoeāáǎàōóǒòēéěè]/i.test(s) ? `${acc}'${s}` : acc + s), "");

/** Tone (1-4, 0 = neutral) of a tone-marked syllable */
const toneOf = (syl: string) => {
  const d = syl.normalize("NFD");
  return d.includes("\u0304") ? 1 : d.includes("\u0301") ? 2 : d.includes("\u030C") ? 3 : d.includes("\u0300") ? 4 : 0;
};
/** Tone sandhi for 一 / 不 inside a word, as HSK lists write it: 一起 yìqǐ, 一下 yíxià, 不客气 búkèqi */
function sandhiWord(hanzi: string, spaced: string) {
  const chars = [...hanzi];
  const syl = spaced.trim().split(/\s+/);
  if (syl.length !== chars.length) return spaced;
  for (let i = 0; i < chars.length - 1; i++) {
    const next = toneOf(syl[i + 1]);
    if (chars[i] === "一" && /^yī$/.test(syl[i]) && next) syl[i] = next === 4 ? "yí" : "yì";
    if (chars[i] === "不" && /^bù$/.test(syl[i]) && next === 4) syl[i] = "bú";
  }
  return syl.join(" ");
}

// ---------------------------------------------------------------- word lists
type ListItem = { raw: string; hanzi: string; base: string; erhua: boolean; sense: number | null; level: number; order: number };
const items: ListItem[] = [];
for (let level = 1; level <= 6; level++) {
  read(`${RAW}/hsk2025_level_${level}.txt`).split("\n").map((l) => l.trim()).filter(Boolean).forEach((line, order) => {
    const m = /^(.+?)(\d+)?$/.exec(line)!;
    // Optional parts in the syllabus, e.g. 没（有）, 有（一）点儿: keep the full form
    const hanzi = m[1].replace(/[（(）)]/g, "");
    const erhua = hanzi.length > 1 && hanzi.endsWith("儿");
    items.push({ raw: line, hanzi, base: erhua ? hanzi.slice(0, -1) : hanzi, erhua, sense: m[2] ? Number(m[2]) : null, level, order });
  });
}

// ---------------------------------------------------------------- complete-hsk-vocabulary
type DrkEntry = { s: string; r?: string; p?: string[]; f: { i: { y: string; n: string } }[] };
const drk = new Map<string, DrkEntry>();
for (const e of JSON.parse(read(`${RAW}/complete.min.json`)) as DrkEntry[]) if (!drk.has(e.s)) drk.set(e.s, e);

// ---------------------------------------------------------------- CVDICT
/** Split "/a/b (x/y)/c/" on "/" but not inside brackets */
function splitGlosses(body: string) {
  const out: string[] = [];
  let cur = "", depth = 0;
  for (const ch of body) {
    if (ch === "(" || ch === "（") depth++;
    if ((ch === ")" || ch === "）") && depth) depth--;
    if (ch === "/" && depth === 0) { if (cur.trim()) out.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
/** Remove dictionary markup: classifier notes, trad|simp pairs, [pinyin] */
function cleanGloss(g: string) {
  return g
    .replace(/\(?\s*(LT|CL)\s*:[^)]*\)?/g, "")
    .replace(/\(\s*lượng từ\s*:[^)]*\)/gi, "")
    .replace(/[^\s|,;()（）]+\|([^\s|,;()（）\[]+)/g, "$1")
    .replace(/\[[a-z0-9 :]+\]/gi, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
type Cv = { num: string; glosses: string[] };
const cvdict = new Map<string, Cv[]>();
const t2s = new Map<string, string>();
let maxWordLen = 1;
for (const line of read(`${RAW}/CVDICT.u8`).split("\n")) {
  const m = /^(\S+) (\S+) \[([^\]]+)\] \/(.*)\/\s*$/.exec(line);
  if (!m) continue;
  const [, trad, simp, num, body] = m;
  cvdict.set(simp, [...(cvdict.get(simp) ?? []), { num, glosses: splitGlosses(body) }]);
  maxWordLen = Math.max(maxWordLen, [...simp].length);
  if (trad.length === simp.length) for (let i = 0; i < trad.length; i++) if (trad[i] !== simp[i]) t2s.set(trad[i], simp[i]);
}

// ---------------------------------------------------------------- Unihan stroke counts
const strokes = new Map<string, number>();
for (const line of read(`${RAW}/unihan/Unihan_IRGSources.txt`).split("\n")) {
  const p = line.split("\t");
  if (p[1] === "kTotalStrokes" && p[0].startsWith("U+")) strokes.set(String.fromCodePoint(parseInt(p[0].slice(2), 16)), parseInt(p[2], 10));
}

// ---------------------------------------------------------------- curated inputs
type Seed = { hanzi: string; pinyin: string; meaning_vi: string; han_viet?: string; part_of_speech?: string; examples?: Example[] };
const seed = new Map<string, Seed>();
for (const w of JSON.parse(read("supabase/seed/hsk1_words.json")) as Seed[]) seed.set(w.hanzi, w);
const overrides: Record<string, { pinyin?: string; meaning_vi?: string; han_viet?: string }> =
  existsSync("data/overrides.json") ? JSON.parse(read("data/overrides.json")) : {};
const selfExamples = new Map<string, Example[]>();
for (let lvl = 1; lvl <= 6; lvl++) {
  const f = `data/examples_src/hsk${lvl}.json`;
  if (!existsSync(f)) continue;
  const obj = JSON.parse(read(f)) as Record<string, Example[]>;
  for (const [hz, exs] of Object.entries(obj)) {
    if (Array.isArray(exs) && exs.length) selfExamples.set(`${lvl}|${hz}`, exs);
  }
}

// Hán-Việt: default per character, per character+reading for polyphonic ones (行 hang2 → hàng),
// and whole-word entries where the same reading has two Hán-Việt sounds (容易 dung dị).
const hanviet = new Map<string, string>();
const hanvietByPinyin = new Map<string, string>(); // "行|hang2" and "行|hang"
const hanvietWord = new Map<string, string>();
if (existsSync("data/hanviet.csv")) {
  for (const line of read("data/hanviet.csv").split("\n").slice(1)) {
    const [ch, hv, pin] = line.split(",").map((s) => s?.replace(/"/g, "").trim());
    if (!ch || !hv) continue;
    if ([...ch].length > 1) hanvietWord.set(ch, hv);
    else if (pin) hanvietByPinyin.set(`${ch}|${pin}`, hv);
    else hanviet.set(ch, hv);
  }
}
for (const w of seed.values()) {
  const parts = (w.han_viet ?? "").toLowerCase().split(/\s+/);
  if (parts.length === [...w.hanzi].length) [...w.hanzi].forEach((c, i) => { if (!hanviet.has(c)) hanviet.set(c, parts[i]); });
}

// ---------------------------------------------------------------- readings & meanings
/** Candidate readings, best first: lowercase over proper nouns; for multi-syllable words the
 *  neutral-tone variant (东西 dōngxi "thing" vs dōngxī "east-west"); then agreement with pinyin-pro. */
function readingsOf(word: string): Reading[] {
  const seen = new Set<string>();
  const out: Reading[] = [];
  const add = (r: Reading) => {
    const k = numKey(r.num);
    const at = out.findIndex((x) => numKey(x.num) === k);
    if (at === -1) { seen.add(k); out.push(r); }
    else if (isProper(out[at]) && !isProper(r)) out[at] = r; // 水: keep "shuǐ", not the surname "Shuǐ"
  };
  for (const f of drk.get(word)?.f ?? []) add({ pinyin: f.i.y, num: f.i.n });
  for (const c of cvdict.get(word) ?? []) add({ pinyin: convert(c.num.replace(/u:/g, "v")), num: c.num });
  if (!out.length) add({ pinyin: pinyin(word, { toneType: "symbol" }), num: pinyin(word, { toneType: "num" }) });

  const ppro = numKey(pinyin(word, { toneType: "num" }));
  const multi = [...word].length > 1;
  const score = (r: Reading, i: number) =>
    (isProper(r) ? -100 : 0) +
    (multi && /5$/.test(numKey(r.num)) ? 20 : 0) +
    (numKey(r.num) === ppro ? 10 : 0) +
    (meaningFor(word, r) ? 50 : 0) -
    i * 0.01;
  return out.map((r, i) => ({ r, s: score(r, i) })).sort((a, b) => b.s - a.s).map((x) => x.r);
}

function shortGloss(glosses: string[]) {
  const clean = glosses.map(cleanGloss).filter((g) => g && !/^(CL:|LT:|lượng từ\s*:|biến thể|xem |cũng viết|dạng cổ)/i.test(g));
  const preferred = clean.filter((g) => !/^\(hình thức kết hợp\)/.test(g));
  const use = preferred.length ? preferred : clean.map((g) => g.replace(/^\(hình thức kết hợp\)\s*/, ""));
  let out = "";
  for (const g of use) {
    const next = out ? `${out}; ${g}` : g;
    if (next.length > 90 && out) break;
    out = next;
    if (out.split("; ").length >= 3) break;
  }
  return out;
}

function meaningFor(word: string, r: Reading) {
  const list = cvdict.get(word) ?? [];
  const exact = list.filter((c) => numKey(c.num) === numKey(r.num));
  const lower = exact.filter((c) => !/^[A-Z]/.test(c.num));
  return shortGloss((lower.length ? lower : exact).flatMap((c) => c.glosses));
}

/** Hán-Việt of a word, choosing per-reading values for polyphonic characters.
 *  `numPinyin` is the word's numeric pinyin ("yin2 hang2"); an erhua 儿 has no syllable of its own and is skipped. */
function hanVietOf(hanzi: string, numPinyin: string, erhua: boolean) {
  if (hanvietWord.has(hanzi)) return hanvietWord.get(hanzi)!;
  const chars = [...(erhua ? hanzi.slice(0, -1) : hanzi)];
  const syl = numKey(numPinyin.replace(/ r$/, "")).split(" ");
  const parts = chars.map((c, i) => {
    const s = syl.length === chars.length ? syl[i] : undefined;
    return (s && hanvietByPinyin.get(`${c}|${s}`))
      ?? hanviet.get(c);
  });
  return parts.length && parts.every(Boolean) ? parts.join(" ") : null;
}

// ---------------------------------------------------------------- build words
const byHanzi = new Map<string, ListItem[]>();
for (const it of items) byHanzi.set(it.hanzi, [...(byHanzi.get(it.hanzi) ?? []), it]);

const placed: { level: number; order: number; word: OutWord }[] = [];
const chosenPinyin = new Map<string, string>(); // hanzi → marked pinyin (for sentence pinyin)
const review = {
  polyphonic: [["hanzi", "level", "chosen_pinyin", "other_readings", "meaning_vi"]] as (string | number | null)[][],
  senses: [["hanzi", "list_entries", "result", "detail"]] as (string | number | null)[][],
  noMeaning: [["hanzi", "pinyin", "level"]] as (string | number | null)[][],
  examplesPinyin: [["word", "sentence", "auto_pinyin", "vi", "source"]] as (string | number | null)[][],
};
const usedKeys = new Set<string>();

for (const [hanzi, occ] of byHanzi) {
  const first = occ[0];
  // A final 儿 is erhua (一点儿 yìdiǎnr) unless the dictionary has the whole word with its own syllable (女儿 nǚ'ér)
  const fullNum = drk.get(hanzi)?.f?.[0]?.i.n ?? cvdict.get(hanzi)?.find((c) => !/^[A-Z]/.test(c.num))?.num;
  const erhua = first.erhua && !(fullNum && /er2?$|er5$/i.test(fullNum.trim()));
  const base = erhua ? first.base : hanzi;
  let readings = readingsOf(base);
  if (erhua) readings = readings.map((r) => ({ pinyin: r.pinyin + "r", num: r.num + " r" }));
  const ov = overrides[hanzi];
  if (ov?.pinyin) readings = [{ pinyin: ov.pinyin, num: toNum(ov.pinyin) }, ...readings];

  const numbered = occ.filter((o) => o.sense !== null).sort((a, b) => a.sense! - b.sense!);
  let assignments: { item: ListItem; reading: Reading }[];
  if (numbered.length > 1 && readings.filter((r) => !isProper(r)).length >= numbered.length) {
    // e.g. 得1/得2: separate entries per reading, in dictionary order
    const common = readings.filter((r) => !isProper(r));
    assignments = numbered.map((item, i) => ({ item, reading: common[i] }));
    review.senses.push([hanzi, numbered.map((n) => `${n.raw}@HSK${n.level}`).join(" "), "tách theo âm đọc",
      assignments.map((a) => `${a.item.raw}→${a.reading.pinyin} (HSK${a.item.level})`).join("; ")]);
  } else {
    const lowest = [...occ].sort((a, b) => a.level - b.level || a.order - b.order)[0];
    assignments = [{ item: lowest, reading: readings[0] }];
    if (occ.length > 1) review.senses.push([hanzi, occ.map((n) => `${n.raw}@HSK${n.level}`).join(" "), "gộp nghĩa", `HSK${lowest.level} ${readings[0].pinyin}`]);
  }

  for (const { item, reading } of assignments) {
    const s = seed.get(hanzi);
    const useSeed = !!s && letters(s.pinyin) === letters(reading.num.replace(/\d/g, ""));
    const marked = useSeed ? s!.pinyin : joinSyllables(sandhiWord(base, erhua ? reading.pinyin.replace(/r$/, "") : reading.pinyin) + (erhua ? "r" : ""));
    const key = `${hanzi}|${marked}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    let meaning = ov?.meaning_vi ?? (useSeed ? s!.meaning_vi : (erhua && meaningFor(hanzi, reading)) || meaningFor(base, erhua ? { ...reading, num: reading.num.replace(/ r$/, "") } : reading));
    if (!meaning) { review.noMeaning.push([hanzi, marked, item.level]); continue; }
    if (readings.length > 1 && assignments.length === 1 && !ov?.pinyin) {
      review.polyphonic.push([hanzi, item.level, marked, readings.slice(1).filter((r) => !isProper(r)).map((r) => joinSyllables(r.pinyin)).join(" / "), meaning]);
    }
    if (!chosenPinyin.has(hanzi)) chosenPinyin.set(hanzi, marked);
    const chars = [...hanzi];
    placed.push({
      level: item.level, order: item.order,
      word: {
        hanzi,
        pinyin: marked,
        meaning_vi: meaning,
        han_viet: ov?.han_viet ?? (useSeed && s!.han_viet ? s!.han_viet : hanVietOf(hanzi, reading.num, erhua)),
        part_of_speech: useSeed && s!.part_of_speech ? s!.part_of_speech : posVi(drk.get(base)?.p),
        radical: drk.get(base)?.r ?? null,
        stroke_count: chars.length === 1 ? strokes.get(chars[0]) ?? null : null,
        source: (useSeed ? "self-written sample; " : "") + SRC_WORD,
        examples: [],
      },
    });
  }
}

function posVi(codes?: string[]) {
  const POS_VI: Record<string, string> = {
    n: "danh từ", v: "động từ", a: "tính từ", d: "phó từ", r: "đại từ", m: "số từ", q: "lượng từ",
    p: "giới từ", c: "liên từ", u: "trợ từ", y: "trợ từ ngữ khí", e: "thán từ", o: "từ tượng thanh",
    t: "từ chỉ thời gian", f: "từ chỉ phương vị", s: "từ chỉ nơi chốn", i: "thành ngữ", l: "cụm từ cố định",
    vn: "động từ", an: "tính từ", ad: "tính từ", vd: "động từ", nr: "danh từ riêng", ns: "địa danh", nz: "danh từ riêng", b: "tính từ",
  };
  const labels = [...new Set((codes ?? []).map((c) => POS_VI[c]).filter(Boolean))];
  return labels.length ? labels.slice(0, 2).join(", ") : null;
}

// ---------------------------------------------------------------- sentence pinyin
const PUNCT: Record<string, string> = { "，": ",", "。": ".", "？": "?", "！": "!", "、": ",", "：": ":", "；": ";", "“": "\"", "”": "\"", "…": "…" };
const PRONOUNS = new Set(["我", "你", "他", "她", "它", "我们", "你们", "他们", "她们", "咱们", "您", "大家"]);

/** Longest-match segmentation over CVDICT + HSK words, readings from the chosen HSK pinyin,
 *  simple context rules for 得 and tone sandhi for 一 / 不. Output: "Tāmen shēnghuó de hěn xìngfú." */
function segment(s: string) {
  const chars = [...s];
  const segs: string[] = [];
  for (let i = 0; i < chars.length;) {
    let len = Math.min(maxWordLen, chars.length - i);
    for (; len > 1; len--) {
      const w = chars.slice(i, i + len).join("");
      if (chosenPinyin.has(w) || cvdict.has(w)) break;
    }
    segs.push(chars.slice(i, i + len).join(""));
    i += len;
  }
  return segs;
}

function sentencePinyin(s: string) {
  const segs = segment(s);
  const out: string[] = [];
  segs.forEach((seg, i) => {
    if (PUNCT[seg] !== undefined || !/\p{Script=Han}/u.test(seg)) { out.push(PUNCT[seg] ?? seg); return; }
    let p: string;
    if (seg === "了") p = "le";
    else if (seg === "得") p = PRONOUNS.has(segs[i - 1]) ? "děi" : segs[i + 1]?.startsWith("到") ? "dé" : "de";
    else if (seg === "一" || seg === "不") {
      const next = segs[i + 1];
      const nextTone = next && /\p{Script=Han}/u.test(next) ? Number((pinyin([...next][0], { toneType: "num" }).match(/\d/) ?? ["0"])[0]) : 0;
      if (seg === "一") p = !nextTone ? "yī" : nextTone === 4 ? "yí" : "yì";
      else p = nextTone === 4 ? "bú" : "bù";
    } else p = chosenPinyin.get(seg) ?? joinSyllables(pinyin(seg, { toneType: "symbol" }));
    out.push(p);
  });
  let text = out.join(" ").replace(/\s+([,.?!:;…])/g, "$1").replace(/\s+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---------------------------------------------------------------- Tatoeba examples
const cmn = new Map<string, string>();
for (const line of read(`${RAW}/cmn_sentences.tsv`).split("\n")) { const [id, , text] = line.split("\t"); if (text) cmn.set(id, text); }
const vie = new Map<string, string>();
for (const line of read(`${RAW}/vie_sentences.tsv`).split("\n")) { const [id, , text] = line.split("\t"); if (text) vie.set(id, text); }
const pairs: { id: string; zh: string; vi: string }[] = [];
const seenZh = new Set<string>();
for (const line of read(`${RAW}/cmn-vie_links.tsv`).split("\n")) {
  const [a, b] = line.split("\t");
  const zh = cmn.get(a); const vi = vie.get(b);
  if (!zh || !vi || seenZh.has(zh)) continue;
  if ([...zh].some((c) => t2s.has(c))) continue; // skip traditional-character sentences
  if ([...zh].length > 30) continue;
  seenZh.add(zh);
  pairs.push({ id: a, zh, vi });
}
pairs.sort((x, y) => [...x.zh].length - [...y.zh].length);
const pairSegs = new Map(pairs.map((p) => [p.id, new Set(segment(p.zh))]));

for (const p of placed) {
  const w = p.word;
  const custom = selfExamples.get(`${p.level}|${w.hanzi}`);
  if (custom?.length) {
    w.examples = custom.slice(0, 2).map((e) => ({ hanzi: e.hanzi, pinyin: e.pinyin, vi: e.vi, source: "self-written" }));
    continue;
  }
  const s = seed.get(w.hanzi);
  if (s?.examples?.length && w.source.startsWith("self-written")) {
    w.examples = s.examples.map((e) => ({ ...e, source: "self-written" }));
    continue;
  }
  for (const pair of pairs) {
    // the word must be its own segment (不 should not match inside 不客气), and skip one-word "sentences"
    if (!pairSegs.get(pair.id)!.has(w.hanzi) || [...pair.zh.replace(/[，。？！、“”"!?.,]/g, "")].length <= [...w.hanzi].length) continue;
    const ex = { hanzi: pair.zh, pinyin: sentencePinyin(pair.zh), vi: pair.vi, source: `Tatoeba #${pair.id} (CC BY 2.0 FR)` };
    w.examples.push(ex);
    review.examplesPinyin.push([w.hanzi, ex.hanzi, ex.pinyin, ex.vi, ex.source]);
    if (w.examples.length === 2) break;
  }
}

// ---------------------------------------------------------------- write
const levels: OutWord[][] = [[], [], [], [], [], []];
placed.sort((a, b) => a.level - b.level || a.order - b.order).forEach((p) => levels[p.level - 1].push(p.word));
mkdirSync(OUT, { recursive: true });
mkdirSync(REVIEW, { recursive: true });
levels.forEach((ws, i) => writeFileSync(`${OUT}/hsk${i + 1}.json`, JSON.stringify(ws, null, 1)));

const charCount = new Map<string, number>();
const firstLevel = new Map<string, number>();
levels.forEach((ws, i) => ws.forEach((w) => [...w.hanzi].forEach((c) => {
  if (!/\p{Script=Han}/u.test(c)) return;
  if (!firstLevel.has(c)) firstLevel.set(c, i + 1);
  if (!hanviet.has(c)) charCount.set(c, (charCount.get(c) ?? 0) + 1);
})));
writeFileSync(`${REVIEW}/hanviet_missing_chars.csv`, csv([["char", "han_viet", "first_level", "used_in_words"],
  ...[...charCount].sort((a, b) => firstLevel.get(a[0])! - firstLevel.get(b[0])! || b[1] - a[1]).map(([c, n]) => [c, "", firstLevel.get(c)!, n])]));
writeFileSync(`${REVIEW}/polyphonic.csv`, csv(review.polyphonic));
writeFileSync(`${REVIEW}/numbered_senses.csv`, csv(review.senses));
writeFileSync(`${REVIEW}/no_meaning.csv`, csv(review.noMeaning));
writeFileSync(`${REVIEW}/example_pinyin.csv`, csv(review.examplesPinyin));

const all = levels.flat();
let cum = 0;
console.log("Level  words  cumulative  with_examples  with_han_viet");
levels.forEach((ws, i) => {
  cum += ws.length;
  console.log(`HSK ${i + 1}  ${String(ws.length).padStart(5)}  ${String(cum).padStart(10)}  ${String(ws.filter((w) => w.examples.length).length).padStart(13)}  ${String(ws.filter((w) => w.han_viet).length).padStart(13)}`);
});
console.log(`Total ${all.length} words from ${items.length} list entries; usable Tatoeba pairs ${pairs.length}`);
console.log(`Review: polyphonic ${review.polyphonic.length - 1}, numbered senses ${review.senses.length - 1}, no meaning ${review.noMeaning.length - 1}, chars missing Hán-Việt ${charCount.size}`);
