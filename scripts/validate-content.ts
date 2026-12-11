/**
 * Automated content validator for HànNgữ Vui (HSK 3.0).
 *
 * Checks:
 *  1. Vocabulary level compliance (only HSK 1..N words from data/hsk/hsk*.json)
 *  2. Grammar choice questions: valid answer in options & varied answer positions
 *  3. Grammar order questions: exact reconstruction of answer from given option tiles
 *  4. Pinyin tone marks & 一/不 tone sandhi checks
 *  5. Example sentences (data/examples_src/hsk{N}.json): target word present, vocab <= N, pinyin
 *  6. Listening & Exam seed files: vocab <= N, choice diversity, pass_score <= max_score
 *
 * Usage:
 *   npm run validate -- --level 1
 *   npm run validate -- --all
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

type Example = { hanzi: string; pinyin: string; vi: string };
type GrammarQuestion = {
  kind: "choice" | "fill" | "order";
  prompt: string;
  options?: string[];
  answer: string;
  explanation_vi?: string;
};
type GrammarLesson = {
  slug: string;
  hsk_level: number;
  sort_order?: number;
  title_hanzi: string;
  title_pinyin: string;
  title_vi: string;
  summary_vi: string;
  patterns: { formula: string; explanation_vi: string; examples: Example[] }[];
  common_mistakes?: { wrong: string; right: string; note?: string }[];
  confused_words?: { a: string; b: string; note: string }[];
  questions: GrammarQuestion[];
};
type ListeningLesson = {
  slug: string;
  hsk_level: number;
  title_vi: string;
  title_hanzi?: string;
  lines: { speaker?: string | null; hanzi: string; pinyin: string; vi: string }[];
};
type ExamPaper = {
  slug: string;
  hsk_level: number;
  title_vi: string;
  time_limit_min: number;
  pass_score: number;
  questions: {
    section: "listening" | "reading" | "writing";
    prompt: string;
    tts_text?: string;
    options?: string[];
    answer: string;
    points?: number;
    explanation_vi?: string;
  }[];
};

// Mirrors src/lib/text.ts answerNorm & answerMatches
function answerNorm(s: string) {
  return s.toLowerCase().replace(/[\s。？！，、；：.?!,;:"“”]/g, "");
}
function answerMatches(given: string, answer: string) {
  const g = answerNorm(given);
  return g !== "" && answer.split("|").some((a) => answerNorm(a) === g);
}

// Official optional short forms from HSK 2025 word lists (e.g. 没（有）, 有（一）点儿)
const OPTIONAL_SHORT_FORMS: Record<number, string[]> = {
  // 没（有）, 有（一）点儿 from HSK 1 word list; 杯 is explicitly in HSK 1 grammar syllabus (借用名量词：杯, from 杯子)
  1: ["没", "有点儿", "一点", "有点", "好玩", "面条", "玩儿", "杯", "点儿", "话"],
  2: ["有时"],
  // 为 (为1/为2), 不必, 盘, 所 are listed in the HSK 3 grammar syllabus as separate items
  3: ["为", "不必", "盘", "所", "成"],
  // 袋, 盒, 说不定 are listed in the HSK 4 grammar syllabus
  4: ["差点儿", "差点", "袋", "盒", "说不定"],
  5: ["要不"],
  // 型, 亚 are listed as affixes in the HSK 6 grammar syllabus
  6: ["凡", "型", "亚"],
};

// Separable verbs whose bound tail/head character may be separated by 了/过/数量/etc.
const SEPARABLE_VERBS: Record<number, [string, string][]> = {
  1: [
    ["睡", "觉"],
    ["说", "话"],
    ["上", "班"],
    ["下", "班"],
    ["生", "病"],
    ["打", "电话"],
    ["起", "床"],
    ["上", "课"],
    ["下", "课"],
    ["看", "病"],
    ["读", "书"],
    ["做", "饭"],
    ["下", "雨"],
    ["唱", "歌"],
  ],
  2: [
    ["洗", "澡"],
    ["游", "泳"],
    ["跑", "步"],
    ["跳", "舞"],
    ["帮", "忙"],
    ["见", "面"],
    ["照", "相"],
    ["旅", "游"],
    ["放", "假"],
    ["请", "假"],
  ],
  3: [
    ["结", "婚"],
    ["离", "婚"],
    ["生", "气"],
    ["着", "急"],
    ["聊", "天"],
    ["毕", "业"],
    ["散", "步"],
    ["理", "发"],
  ],
};

// Minimal proper-noun whitelist for Vietnamese learners & existing sample files
const PROPER_NOUNS = new Set(["越南", "北京", "阮安", "王小明", "小明"]);

const vocabCache = new Map<number, Set<string>>();
const exactLevelCache = new Map<number, Set<string>>();

function getExactLevelVocab(level: number): Set<string> {
  if (exactLevelCache.has(level)) return exactLevelCache.get(level)!;
  const file = `data/hsk/hsk${level}.json`;
  const words = JSON.parse(readFileSync(file, "utf8")) as { hanzi: string }[];
  const set = new Set(words.map((w) => w.hanzi));
  exactLevelCache.set(level, set);
  return set;
}

function getCumulativeVocab(level: number): Set<string> {
  if (vocabCache.has(level)) return vocabCache.get(level)!;
  const set = new Set<string>();
  for (let l = 1; l <= level; l++) {
    for (const w of getExactLevelVocab(l)) set.add(w);
    for (const s of OPTIONAL_SHORT_FORMS[l] ?? []) set.add(s);
  }
  for (const pn of PROPER_NOUNS) set.add(pn);
  vocabCache.set(level, set);
  return set;
}

function getSeparableVerbs(level: number): [string, string][] {
  const out: [string, string][] = [];
  for (let l = 1; l <= level; l++) out.push(...(SEPARABLE_VERBS[l] ?? []));
  return out;
}

/** Extract contiguous runs of Han characters from a string. */
function extractHanRuns(text: string): string[] {
  return text.match(/\p{Script=Han}+/gu) ?? [];
}

/**
 * Check if a Han string can be decomposed into HSK 1..level words using DP word-break.
 * Also allows genuine split forms of HSK 1..level separable verbs (e.g., 睡了一会儿觉 / 打了电话).
 * Returns uncovered substrings if any.
 */
function findOutOfVocab(text: string, level: number): string[] {
  const vocab = getCumulativeVocab(level);
  const sepVerbs = getSeparableVerbs(level);
  let maxLen = 1;
  for (const w of vocab) maxLen = Math.max(maxLen, [...w].length);

  const bad: string[] = [];
  for (const run of extractHanRuns(text)) {
    const chars = [...run];
    const n = chars.length;

    // Identify indices covered by a genuine split separable verb (head ... tail within distance 6)
    const sepHeadOrTail = new Set<number>();
    for (const [head, tail] of sepVerbs) {
      const hChars = [...head];
      const tChars = [...tail];
      for (let i = 0; i <= n - hChars.length; i++) {
        if (chars.slice(i, i + hChars.length).join("") !== head) continue;
        for (let j = i + hChars.length; j <= Math.min(n - tChars.length, i + hChars.length + 5); j++) {
          if (chars.slice(j, j + tChars.length).join("") === tail) {
            for (let k = i; k < i + hChars.length; k++) sepHeadOrTail.add(k);
            for (let k = j; k < j + tChars.length; k++) sepHeadOrTail.add(k);
          }
        }
      }
    }

    // DP: dp[i] = true iff chars[0..i) is completely covered
    const dp = new Array<boolean>(n + 1).fill(false);
    dp[0] = true;
    for (let i = 0; i < n; i++) {
      if (!dp[i]) continue;
      for (let len = 1; len <= Math.min(maxLen, n - i); len++) {
        const sub = chars.slice(i, i + len).join("");
        if (vocab.has(sub)) dp[i + len] = true;
      }
      // Allow single char if it is part of a verified split separable verb
      if (sepHeadOrTail.has(i)) dp[i + 1] = true;
      // Allow AABB reduplication of an HSK word AB (高高兴兴, 舒舒服服)
      if (i + 4 <= n && chars[i] === chars[i + 1] && chars[i + 2] === chars[i + 3] && vocab.has(chars[i] + chars[i + 2])) {
        dp[i + 4] = true;
      }
    }

    if (!dp[n]) {
      // Find specific uncovered characters/chunks via greedy fallback for clear error reporting
      const uncovered: string[] = [];
      for (let i = 0; i < n; ) {
        let matched = 0;
        for (let len = Math.min(maxLen, n - i); len >= 1; len--) {
          if (vocab.has(chars.slice(i, i + len).join(""))) {
            matched = len;
            break;
          }
        }
        if (matched > 0) {
          i += matched;
        } else if (sepHeadOrTail.has(i)) {
          i += 1;
        } else {
          uncovered.push(chars[i]);
          i += 1;
        }
      }
      bad.push(`${run} (không có ở HSK 1–${level}: ${[...new Set(uncovered)].join(",") || run})`);
    }
  }
  return bad;
}

/** Check if target (already normalized) can be formed by concatenating EVERY tile in `tokens` in some permutation. */
function canReconstructOrder(tokens: string[], answerAlt: string): boolean {
  const target = answerNorm(answerAlt);
  const normTokens = tokens.map(answerNorm);
  const totalLen = normTokens.reduce((s, t) => s + t.length, 0);
  if (totalLen !== target.length) return false;

  const used = new Array<boolean>(normTokens.length).fill(false);
  function dfs(pos: number): boolean {
    if (pos === target.length) return used.every(Boolean);
    const tried = new Set<string>();
    for (let i = 0; i < normTokens.length; i++) {
      if (used[i]) continue;
      const tok = normTokens[i];
      if (tried.has(tok)) continue;
      if (target.startsWith(tok, pos)) {
        tried.add(tok);
        used[i] = true;
        if (dfs(pos + tok.length)) return true;
        used[i] = false;
      }
    }
    return false;
  }
  return dfs(0);
}

const FOURTH_TONE_RE = /[àèìòùǜÀÈÌÒÙǛ]/;
const TONE_MARK_RE = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙǕǗǙǛ]/;

function checkPinyin(py: string, hanzi: string): string[] {
  const issues: string[] = [];
  if (!py.trim()) return ["Pinyin rỗng"];
  if (/[a-zA-Z][1-5]\b/.test(py)) issues.push(`Pinyin dùng số thanh thay vì dấu thanh: "${py}"`);
  if (extractHanRuns(hanzi).length > 0 && !TONE_MARK_RE.test(py)) {
    issues.push(`Pinyin thiếu dấu thanh: "${py}"`);
  }
  // Check 不 tone sandhi: bù followed directly (space or joined) by a 4th-tone syllable
  // Split by punctuation first so clause boundaries don't trigger false positives
  const clauses = py.split(/[,.;:?!…"“”()（）/—–-]+/);
  for (const clause of clauses) {
    const words = clause.trim().split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      const w = words[i].toLowerCase();
      // Separate token "bù" before a word whose first syllable has 4th tone
      // Only applies when the Chinese text actually contains 不 (部/步/布 are also read bù)
      const hasBu = hanzi.includes("不");
      if (hasBu && w === "bù" && i + 1 < words.length) {
        // Inspect first syllable of next word (up to first vowel cluster with tone mark)
        const nextFirst = words[i + 1].toLowerCase().match(/^[^āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]*[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/)?.[0] ?? "";
        if (FOURTH_TONE_RE.test(nextFirst)) {
          issues.push(`Biến điệu 不: "${words[i]} ${words[i + 1]}" nên là "bú ..." trong "${py}"`);
        }
      }
      // Joined word starting with "bù" followed by 4th-tone syllable (e.g. bùshì, bùkèqi, bùcuò)
      if (hasBu && /^bù[a-z]/i.test(w)) {
        const restFirst = w.slice(2).match(/^[^āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]*[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/)?.[0] ?? "";
        if (FOURTH_TONE_RE.test(restFirst)) {
          issues.push(`Biến điệu 不 trong từ ghép: "${words[i]}" nên là "bú..." trong "${py}"`);
        }
      }
      // Check common 一 + measure-word / fixed sandhi mistakes: "yī ge", "yī běn", "yī bēi", "yī tiān", "yī xià", "yī diǎnr", "yī kuài", "yī jiàn", "yī zhī", "yī kǒu"
      if (w === "yī" && i + 1 < words.length) {
        const nxt = words[i + 1].toLowerCase();
        if (/^(ge|gè|běn|bēi|tiān|nián|suì|xià|diǎnr|kuài|jiàn|zhī|kǒu|bàn|xiē|yuán|fēn|diǎn|wǎn|shēng|cì|zhāng|tiáo|bǎ|liàng)$/.test(nxt)) {
          issues.push(`Biến điệu 一: "${words[i]} ${words[i + 1]}" nên đổi thanh yí/yì trong "${py}"`);
        }
      }
    }
  }
  return issues;
}

class Reporter {
  errors: string[] = [];
  warnings: string[] = [];
  err(msg: string) { this.errors.push(msg); }
  warn(msg: string) { this.warnings.push(msg); }
}

function validateGrammarFile(file: string, expectedLevel: number, rep: Reporter) {
  const lessons = JSON.parse(readFileSync(file, "utf8")) as GrammarLesson[];
  const slugs = new Set<string>();
  const globalChoicePos: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  let totalChoice = 0;
  let totalOrder = 0;
  let totalFill = 0;

  for (const l of lessons) {
    const tag = `[grammar ${l.slug}]`;
    if (!new RegExp(`^hsk${expectedLevel}-[a-z0-9-]+$`).test(l.slug)) {
      rep.err(`${tag} Slug không đúng dạng hsk${expectedLevel}-<ten-khong-dau>`);
    }
    if (slugs.has(l.slug)) rep.err(`${tag} Slug bị trùng`);
    slugs.add(l.slug);

    if (l.hsk_level !== expectedLevel) rep.err(`${tag} hsk_level=${l.hsk_level} != ${expectedLevel}`);
    if (!l.title_hanzi || !l.title_pinyin || !l.title_vi || !l.summary_vi) {
      rep.err(`${tag} Thiếu trường tiêu đề hoặc tóm tắt`);
    }
    if (l.patterns.length < 2 || l.patterns.length > 5) {
      rep.warn(`${tag} Có ${l.patterns.length} patterns (khuyến nghị 2–5)`);
    }

    // Check patterns & examples
    for (const [pi, p] of l.patterns.entries()) {
      if (!p.formula || !p.explanation_vi || !p.examples?.length) {
        rep.err(`${tag} pattern[${pi}] thiếu formula/explanation_vi/examples`);
        continue;
      }
      for (const [ei, ex] of p.examples.entries()) {
        if (!ex.hanzi || !ex.pinyin || !ex.vi) {
          rep.err(`${tag} pattern[${pi}].examples[${ei}] thiếu trường`);
          continue;
        }
        for (const oov of findOutOfVocab(ex.hanzi, expectedLevel)) {
          rep.err(`${tag} pattern[${pi}].examples[${ei}] từ vượt cấp: ${oov}`);
        }
        for (const piIssue of checkPinyin(ex.pinyin, ex.hanzi)) {
          rep.err(`${tag} pattern[${pi}].examples[${ei}] ${piIssue}`);
        }
      }
    }

    // Check common mistakes (right sentence must use <= level vocab)
    for (const [mi, m] of (l.common_mistakes ?? []).entries()) {
      for (const oov of findOutOfVocab(m.right, expectedLevel)) {
        rep.err(`${tag} common_mistakes[${mi}].right từ vượt cấp: ${oov}`);
      }
      for (const oov of findOutOfVocab(m.wrong, expectedLevel)) {
        rep.err(`${tag} common_mistakes[${mi}].wrong từ vượt cấp: ${oov}`);
      }
    }

    // Check questions
    if (!l.questions || l.questions.length < 12) {
      rep.warn(`${tag} Chỉ có ${l.questions?.length ?? 0} câu luyện (mục tiêu ~15)`);
    }
    const lessonChoicePos: Record<number, number> = {};
    let lessonChoiceCount = 0;

    for (const [qi, q] of (l.questions ?? []).entries()) {
      const qTag = `${tag} Q${qi + 1}(${q.kind})`;
      if (!q.prompt || !q.answer) {
        rep.err(`${qTag} thiếu prompt hoặc answer`);
        continue;
      }

      // Vocab check on prompt, options, answer
      if (q.kind === "fill" && q.prompt.includes("___")) {
        for (const alt of q.answer.split("|")) {
          const completed = q.prompt.replace(/___+/g, alt);
          for (const oov of findOutOfVocab(completed, expectedLevel)) {
            rep.err(`${qTag} câu điền xong từ vượt cấp: ${oov}`);
          }
        }
      } else {
        for (const oov of findOutOfVocab(q.prompt, expectedLevel)) {
          rep.err(`${qTag} prompt từ vượt cấp: ${oov}`);
        }
        for (const alt of q.answer.split("|")) {
          for (const oov of findOutOfVocab(alt, expectedLevel)) {
            rep.err(`${qTag} answer từ vượt cấp: ${oov}`);
          }
        }
      }
      for (const opt of q.options ?? []) {
        for (const oov of findOutOfVocab(opt, expectedLevel)) {
          rep.err(`${qTag} option "${opt}" từ vượt cấp: ${oov}`);
        }
      }

      if (q.kind === "choice") {
        totalChoice++;
        lessonChoiceCount++;
        const opts = q.options ?? [];
        if (opts.length < 3) rep.err(`${qTag} ít hơn 3 lựa chọn`);
        if (new Set(opts).size !== opts.length) rep.err(`${qTag} có lựa chọn bị trùng`);
        const matchingIndices = opts
          .map((o, idx) => (answerMatches(o, q.answer) ? idx : -1))
          .filter((idx) => idx >= 0);
        if (matchingIndices.length !== 1) {
          rep.err(`${qTag} phải có đúng 1 đáp án khớp trong options, hiện có ${matchingIndices.length}`);
        } else {
          const idx = matchingIndices[0];
          lessonChoicePos[idx] = (lessonChoicePos[idx] ?? 0) + 1;
          globalChoicePos[idx] = (globalChoicePos[idx] ?? 0) + 1;
        }
      } else if (q.kind === "order") {
        totalOrder++;
        const opts = q.options ?? [];
        if (opts.length < 2) {
          rep.err(`${qTag} câu order phải có ít nhất 2 mảnh`);
          continue;
        }
        const alts = q.answer.split("|");
        for (const alt of alts) {
          if (!canReconstructOrder(opts, alt)) {
            rep.err(`${qTag} không thể ghép đúng "${alt}" từ các mảnh [${opts.join(", ")}]`);
          }
        }
      } else if (q.kind === "fill") {
        totalFill++;
        if (!answerNorm(q.answer)) rep.err(`${qTag} answer sau normalize bị rỗng`);
      } else {
        rep.err(`${qTag} kind không hợp lệ`);
      }
    }

    // Per-lesson choice position distribution check
    if (lessonChoiceCount >= 4) {
      const distinct = Object.keys(lessonChoicePos).length;
      const minDistinct = lessonChoiceCount >= 6 ? 3 : 2;
      if (distinct < minDistinct) {
        rep.err(`${tag} Đáp án câu choice chỉ rơi vào ${distinct} vị trí (${JSON.stringify(lessonChoicePos)}), cần ít nhất ${minDistinct} vị trí khác nhau`);
      }
      const maxFreq = Math.max(...Object.values(lessonChoicePos));
      if (maxFreq / lessonChoiceCount > 0.6) {
        rep.err(`${tag} Đáp án câu choice bị lệch quá nhiều về 1 vị trí (${JSON.stringify(lessonChoicePos)})`);
      }
    }
  }

  // Global choice position balance check
  if (totalChoice >= 8) {
    for (const idx of [0, 1, 2, 3]) {
      const ratio = (globalChoicePos[idx] ?? 0) / totalChoice;
      if (ratio < 0.12 || ratio > 0.42) {
        rep.warn(`[grammar HSK ${expectedLevel}] Tỷ lệ đáp án ở vị trí ${idx} là ${(ratio * 100).toFixed(1)}% (${globalChoicePos[idx]}/${totalChoice})`);
      }
    }
  }

  console.log(
    `Grammar HSK ${expectedLevel}: ${lessons.length} lessons, ${totalChoice + totalOrder + totalFill} questions ` +
    `(choice=${totalChoice}, fill=${totalFill}, order=${totalOrder}), choice positions=${JSON.stringify(globalChoicePos)}`
  );
}

function validateExamplesSrc(file: string, level: number, rep: Reporter) {
  const data = JSON.parse(readFileSync(file, "utf8")) as Record<string, Example[]>;
  const levelWords = getExactLevelVocab(level);
  let wordCount = 0;
  let sentenceCount = 0;

  for (const [word, exs] of Object.entries(data)) {
    wordCount++;
    const tag = `[examples HSK ${level} "${word}"]`;
    if (!levelWords.has(word)) {
      rep.err(`${tag} Từ không nằm trong data/hsk/hsk${level}.json`);
    }
    if (!Array.isArray(exs) || exs.length === 0 || exs.length > 2) {
      rep.err(`${tag} Phải có 1–2 câu ví dụ`);
      continue;
    }
    for (const [i, ex] of exs.entries()) {
      sentenceCount++;
      if (!ex.hanzi || !ex.pinyin || !ex.vi) {
        rep.err(`${tag}[${i}] thiếu hanzi/pinyin/vi`);
        continue;
      }
      // Target word must appear in the sentence (also allow split separable verb if applicable)
      const hasWord = ex.hanzi.includes(word) ||
        (word.length === 2 && new RegExp(`${word[0]}.{1,4}${word[1]}`).test(ex.hanzi)) ||
        (word === "没有" && ex.hanzi.includes("没")) ||
        (word === "有一点儿" && (ex.hanzi.includes("有点儿") || ex.hanzi.includes("有一点儿")));
      if (!hasWord) {
        rep.err(`${tag}[${i}] Câu "${ex.hanzi}" không chứa từ "${word}"`);
      }
      if (ex.hanzi.includes("→") || ex.pinyin.includes("→") || ex.vi.includes("→")) {
        rep.err(`${tag}[${i}] Còn ký tự nháp "→" trong câu ví dụ`);
      }
      if ([...ex.hanzi].length > 30) {
        rep.warn(`${tag}[${i}] Câu hơi dài (${[...ex.hanzi].length} ký tự): "${ex.hanzi}"`);
      }
      for (const oov of findOutOfVocab(ex.hanzi, level)) {
        rep.err(`${tag}[${i}] từ vượt cấp: ${oov}`);
      }
      for (const piIssue of checkPinyin(ex.pinyin, ex.hanzi)) {
        rep.err(`${tag}[${i}] ${piIssue}`);
      }
    }
  }
  console.log(`Examples src HSK ${level}: ${wordCount} words, ${sentenceCount} sentences`);
}

function validateListeningFile(file: string, level: number, rep: Reporter) {
  const lessons = JSON.parse(readFileSync(file, "utf8")) as ListeningLesson[];
  for (const l of lessons) {
    const tag = `[listening ${l.slug}]`;
    if (l.hsk_level !== level) rep.err(`${tag} hsk_level=${l.hsk_level} != ${level}`);
    for (const [i, line] of l.lines.entries()) {
      for (const oov of findOutOfVocab(line.hanzi, level)) {
        rep.err(`${tag} line[${i}] từ vượt cấp: ${oov}`);
      }
      for (const piIssue of checkPinyin(line.pinyin, line.hanzi)) {
        rep.err(`${tag} line[${i}] ${piIssue}`);
      }
    }
  }
  console.log(`Listening HSK ${level}: ${lessons.length} lessons`);
}

function validateExamFile(file: string, level: number, rep: Reporter) {
  const papers = JSON.parse(readFileSync(file, "utf8")) as ExamPaper[];
  for (const p of papers) {
    const tag = `[exam ${p.slug}]`;
    if (p.hsk_level !== level) rep.err(`${tag} hsk_level=${p.hsk_level} != ${level}`);
    const max = p.questions.reduce((s, q) => s + (q.points ?? 1), 0);
    if (p.pass_score > max) rep.err(`${tag} pass_score ${p.pass_score} > max ${max}`);
    const pos: Record<number, number> = {};
    let choiceCount = 0;
    for (const [i, q] of p.questions.entries()) {
      const qTag = `${tag} Q${i + 1}`;
      for (const text of [q.prompt, q.tts_text ?? "", q.answer, ...(q.options ?? [])]) {
        for (const oov of findOutOfVocab(text, level)) {
          rep.err(`${qTag} từ vượt cấp: ${oov}`);
        }
      }
      if (q.options && q.options.length > 0) {
        choiceCount++;
        const matches = q.options.map((o, idx) => (answerMatches(o, q.answer) ? idx : -1)).filter((x) => x >= 0);
        if (matches.length !== 1) rep.err(`${qTag} phải có đúng 1 đáp án khớp, hiện có ${matches.length}`);
        else pos[matches[0]] = (pos[matches[0]] ?? 0) + 1;
      }
    }
    if (choiceCount >= 4 && Object.keys(pos).length < 3) {
      rep.err(`${tag} Đáp án trắc nghiệm ít đa dạng vị trí: ${JSON.stringify(pos)}`);
    }
    console.log(`Exam HSK ${level} (${p.slug}): ${p.questions.length} questions, max=${max}, choice positions=${JSON.stringify(pos)}`);
  }
}

function main() {
  const argIdx = process.argv.indexOf("--level");
  const all = process.argv.includes("--all");
  const levels = argIdx > -1 ? [Number(process.argv[argIdx + 1])] : all ? [1, 2, 3, 4, 5, 6] : [1];

  const rep = new Reporter();

  for (const lvl of levels) {
    const gFile = `supabase/seed/grammar_hsk${lvl}.json`;
    if (existsSync(gFile)) validateGrammarFile(gFile, lvl, rep);

    const exFile = `data/examples_src/hsk${lvl}.json`;
    if (existsSync(exFile)) validateExamplesSrc(exFile, lvl, rep);

    const lFile = `supabase/seed/listening_hsk${lvl}.json`;
    if (existsSync(lFile)) validateListeningFile(lFile, lvl, rep);

    if (existsSync("supabase/seed")) {
      for (const f of readdirSync("supabase/seed")) {
        if (f.startsWith(`exam_hsk${lvl}_`) && f.endsWith(".json")) {
          validateExamFile(path.join("supabase/seed", f), lvl, rep);
        }
      }
    }
  }

  if (rep.warnings.length) {
    console.log(`\n⚠️  Warnings (${rep.warnings.length}):`);
    for (const w of rep.warnings) console.log(`  - ${w}`);
  }
  if (rep.errors.length) {
    console.error(`\n❌ Errors (${rep.errors.length}):`);
    for (const e of rep.errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log("\n✅ Validation passed with 0 errors!");
}

main();
