/**
 * Import content into Supabase.
 *
 * Vocabulary (JSON or CSV) — also rebuilds word sets of ~20 for the level:
 *   npm run import -- --file supabase/seed/hsk1_words.json --level 1 --source "self-written"
 *   npm run import -- --file data/hsk2.csv --level 2 --source "HSK 3.0 list + CC-CEDICT"
 *
 *
 * Grammar lessons (JSON, see supabase/seed/grammar_hsk1.json for the shape).
 * Lessons are upserted by slug; their patterns/examples/questions are replaced:
 *   npm run import -- --type grammar --file supabase/seed/grammar_hsk1.json
 *
 * Listening lessons and exam papers (JSON, upserted by slug, children replaced):
 *   npm run import -- --type listening --file supabase/seed/listening_hsk1.json
 *   npm run import -- --type exam --file supabase/seed/exam_hsk1_mini.json
 *
 * CSV columns: hanzi,pinyin,meaning_vi,han_viet,part_of_speech,radical,stroke_count,
 *              ex1_hanzi,ex1_pinyin,ex1_vi,ex2_hanzi,ex2_pinyin,ex2_vi
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 * (service role bypasses RLS — never ship it to the browser).
 */
import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

type Example = { hanzi: string; pinyin: string; vi: string };
type InputWord = {
  hanzi: string; pinyin: string; meaning_vi: string; han_viet?: string;
  part_of_speech?: string; radical?: string; stroke_count?: number | string;
  examples?: Example[];
  [k: string]: unknown;
};

const SET_SIZE = 20;

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

function load(file: string): InputWord[] {
  const raw = readFileSync(file, "utf8");
  if (file.endsWith(".json")) return JSON.parse(raw);
  const rows = parse(raw, { columns: true, skip_empty_lines: true, trim: true }) as Record<string, string>[];
  return rows.map((r) => ({
    ...r,
    examples: [1, 2]
      .filter((n) => r[`ex${n}_hanzi`])
      .map((n) => ({ hanzi: r[`ex${n}_hanzi`], pinyin: r[`ex${n}_pinyin`], vi: r[`ex${n}_vi`] })),
  })) as InputWord[];
}

type GrammarInput = {
  slug: string; hsk_level: number; sort_order?: number;
  title_hanzi: string; title_pinyin: string; title_vi: string; summary_vi: string;
  common_mistakes?: unknown[]; confused_words?: unknown[];
  patterns: { formula: string; explanation_vi: string; examples: Example[] }[];
  questions: { kind: "choice" | "fill" | "order"; prompt: string; options?: string[]; answer: string; explanation_vi?: string }[];
};

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  return createClient(url, key, { auth: { persistSession: false } });
}

async function importGrammar(file: string) {
  const lessons = JSON.parse(readFileSync(file, "utf8")) as GrammarInput[];
  const client = adminClient();
  for (const l of lessons) {
    if (!(l.hsk_level >= 1 && l.hsk_level <= 6)) throw new Error(`${l.slug}: hsk_level must be 1-6`);
    const { data: lesson, error } = await client.from("grammar_lessons").upsert({
      slug: l.slug, hsk_level: l.hsk_level, sort_order: l.sort_order ?? 0,
      title_hanzi: l.title_hanzi, title_pinyin: l.title_pinyin, title_vi: l.title_vi, summary_vi: l.summary_vi,
      common_mistakes: l.common_mistakes ?? [], confused_words: l.confused_words ?? [],
    }, { onConflict: "slug" }).select("id").single();
    if (error) throw error;

    // Replace children (examples cascade from patterns)
    await client.from("grammar_patterns").delete().eq("lesson_id", lesson.id);
    await client.from("grammar_questions").delete().eq("lesson_id", lesson.id);

    for (const [i, p] of l.patterns.entries()) {
      const { data: pat, error: pErr } = await client.from("grammar_patterns")
        .insert({ lesson_id: lesson.id, sort_order: i, formula: p.formula, explanation_vi: p.explanation_vi })
        .select("id").single();
      if (pErr) throw pErr;
      const { error: eErr } = await client.from("grammar_examples")
        .insert(p.examples.map((e, j) => ({ pattern_id: pat.id, sort_order: j, ...e })));
      if (eErr) throw eErr;
    }
    const { error: qErr } = await client.from("grammar_questions").insert(
      l.questions.map((q, i) => ({
        lesson_id: lesson.id, sort_order: i, kind: q.kind, prompt: q.prompt,
        options: q.options ?? [], answer: q.answer, explanation_vi: q.explanation_vi ?? null,
      })),
    );
    if (qErr) throw qErr;
    console.log(`✓ ${l.slug}: ${l.patterns.length} patterns, ${l.questions.length} questions`);
  }
}

type ListeningInput = {
  slug: string; hsk_level: number; sort_order?: number; title_vi: string; title_hanzi?: string; audio_url?: string | null;
  lines: { speaker?: string | null; hanzi: string; pinyin: string; vi: string; start_ms?: number; end_ms?: number }[];
};

async function importListening(file: string) {
  const client = adminClient();
  for (const l of JSON.parse(readFileSync(file, "utf8")) as ListeningInput[]) {
    const { data: lesson, error } = await client.from("listening_lessons").upsert({
      slug: l.slug, hsk_level: l.hsk_level, sort_order: l.sort_order ?? 0, title_vi: l.title_vi,
      title_hanzi: l.title_hanzi ?? null, audio_url: l.audio_url ?? null,
    }, { onConflict: "slug" }).select("id").single();
    if (error) throw error;
    await client.from("listening_lines").delete().eq("lesson_id", lesson.id);
    const { error: lErr } = await client.from("listening_lines").insert(
      l.lines.map((x, i) => ({ lesson_id: lesson.id, sort_order: i, speaker: x.speaker ?? null, hanzi: x.hanzi,
        pinyin: x.pinyin, vi: x.vi, start_ms: x.start_ms ?? null, end_ms: x.end_ms ?? null })),
    );
    if (lErr) throw lErr;
    console.log(`✓ ${l.slug}: ${l.lines.length} lines`);
  }
}

type ExamInput = {
  slug: string; hsk_level: number; title_vi: string; time_limit_min: number; pass_score: number;
  questions: { section: "listening" | "reading" | "writing"; prompt: string; tts_text?: string; options?: string[];
    answer: string; points?: number; explanation_vi?: string }[];
};

async function importExam(file: string) {
  const client = adminClient();
  for (const e of JSON.parse(readFileSync(file, "utf8")) as ExamInput[]) {
    const max = e.questions.reduce((s, q) => s + (q.points ?? 1), 0);
    if (e.pass_score > max) throw new Error(`${e.slug}: pass_score ${e.pass_score} > max ${max}`);
    const { data: paper, error } = await client.from("exam_papers").upsert({
      slug: e.slug, hsk_level: e.hsk_level, title_vi: e.title_vi, time_limit_min: e.time_limit_min,
      pass_score: e.pass_score, max_score: max,
    }, { onConflict: "slug" }).select("id").single();
    if (error) throw error;
    // Note: replacing questions also removes answers of past attempts on this paper (cascade)
    await client.from("exam_questions").delete().eq("paper_id", paper.id);
    const { error: qErr } = await client.from("exam_questions").insert(
      e.questions.map((q, i) => ({ paper_id: paper.id, section: q.section, sort_order: i, prompt: q.prompt,
        tts_text: q.tts_text ?? null, options: q.options ?? [], answer: q.answer, points: q.points ?? 1,
        explanation_vi: q.explanation_vi ?? null })),
    );
    if (qErr) throw qErr;
    console.log(`✓ ${e.slug}: ${e.questions.length} questions, max ${max}, pass ${e.pass_score}`);
  }
}

async function main() {
  const file = arg("file");
  const type = arg("type");
  if ((type === "listening" || type === "exam") && file) {
    return type === "listening" ? importListening(file) : importExam(file);
  }
  if (arg("type") === "grammar") {
    if (!file) throw new Error("Usage: --type grammar --file <path.json>");
    return importGrammar(file);
  }
  const level = Number(arg("level"));
  const source = arg("source") ?? "unknown";
  const prune = process.argv.includes("--prune");
  if (!file || !(level >= 1 && level <= 6)) {
    throw new Error("Usage: --file <path.json|csv> --level <1-6> [--source <license note>] [--prune]");
  }
  const db = adminClient();
  // PostgREST returns at most 1000 rows per request (max_rows), so read level words page by page
  const levelWordsAll = async (cols: string) => {
    const out: Record<string, string>[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from("words").select(cols).eq("hsk_level", level).order("id").range(from, from + 999);
      if (error) throw error;
      out.push(...(data as unknown as Record<string, string>[]));
      if (data!.length < 1000) return out;
    }
  };
  const chunks = <T,>(arr: T[], n = 200) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

  const words = load(file);
  console.log(`Importing ${words.length} words into HSK ${level}…`);

  const inserted: { id: string; hanzi: string; pinyin: string }[] = [];
  for (const part of chunks(words, 500)) {
    const { data, error } = await db.from("words").upsert(
      part.map((w) => ({
        hanzi: w.hanzi, pinyin: w.pinyin, meaning_vi: w.meaning_vi,
        han_viet: w.han_viet || null, part_of_speech: w.part_of_speech || null,
        radical: w.radical || null,
        stroke_count: w.stroke_count ? Number(w.stroke_count) : null,
        hsk_level: level, source: (w.source as string | undefined) ?? source,
      })),
      { onConflict: "hanzi,pinyin" },
    ).select("id, hanzi, pinyin");
    if (error) throw error;
    inserted.push(...data!);
  }
  const idOf = new Map(inserted.map((w) => [`${w.hanzi}|${w.pinyin}`, w.id]));
  const ids = words.map((w) => idOf.get(`${w.hanzi}|${w.pinyin}`)!).filter(Boolean);

  // --prune: remove words of this level that are no longer in the file
  // (this also deletes learners' progress on those words)
  if (prune) {
    const keep = new Set(ids);
    const existing = await levelWordsAll("id, hanzi");
    const stale = existing.filter((w) => !keep.has(w.id));
    for (const part of chunks(stale.map((w) => w.id))) {
      const { error: delErr } = await db.from("words").delete().in("id", part);
      if (delErr) throw delErr;
    }
    if (stale.length) console.log(`Pruned ${stale.length} words: ${stale.slice(0, 15).map((w) => w.hanzi).join(" ")}${stale.length > 15 ? " …" : ""}`);
  }

  // Examples: replace existing ones for these words
  for (const part of chunks(ids)) await db.from("example_sentences").delete().in("word_id", part);
  const examples = words.flatMap((w) =>
    ((w.examples ?? []) as (Example & { source?: string })[]).slice(0, 2).map((e, i) => ({
      word_id: idOf.get(`${w.hanzi}|${w.pinyin}`)!, hanzi: e.hanzi, pinyin: e.pinyin, vi: e.vi, sort_order: i,
      source: e.source ?? source,
    })),
  );
  for (const part of chunks(examples, 500)) {
    const { error: exErr } = await db.from("example_sentences").insert(part);
    if (exErr) throw exErr;
  }

  // Rebuild word sets: words from the file in file order (syllabus order), then any others of the level
  const levelWords = await levelWordsAll("id");
  const inFile = new Set(ids);
  const ordered = [...new Set(ids), ...levelWords.map((w) => w.id).filter((id) => !inFile.has(id))];
  await db.from("word_sets").delete().eq("hsk_level", level);
  for (let i = 0; i < ordered.length; i += SET_SIZE) {
    const n = i / SET_SIZE + 1;
    const { data: set, error: sErr } = await db
      .from("word_sets").insert({ hsk_level: level, set_number: n, title_vi: `HSK ${level} · Bộ ${n}` })
      .select("id").single();
    if (sErr) throw sErr;
    const items = ordered.slice(i, i + SET_SIZE).map((id, j) => ({ set_id: set.id, word_id: id, sort_order: j }));
    const { error: iErr } = await db.from("word_set_items").insert(items);
    if (iErr) throw iErr;
  }
  console.log(`Done: ${inserted.length} words, ${examples.length} examples, ${Math.ceil(ordered.length / SET_SIZE)} sets.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
