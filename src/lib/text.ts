/** Normalize pinyin for lenient comparison: drop tones, spaces, punctuation; v→u. */
export function normalizePinyin(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/v/g, "u")
    .replace(/[^a-z]/g, "");
}

/** True if the answer matches the hanzi exactly or the pinyin (tones optional). */
export function matchesWord(answer: string, word: { hanzi: string; pinyin: string }) {
  const a = answer.trim().replace(/[\s。，！？.,!?]/g, "");
  if (!a) return false;
  if (a === word.hanzi) return true;
  return normalizePinyin(a) === normalizePinyin(word.pinyin);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Mirrors public.answer_norm(): lowercase, drop whitespace and punctuation. */
export function answerNorm(s: string) {
  return s.toLowerCase().replace(/[\s。？！，、；：.?!,;:"“”]/g, "");
}

/** Mirrors public.answer_matches(): `answer` may list alternatives separated by "|". */
export function answerMatches(given: string, answer: string) {
  const g = answerNorm(given);
  return g !== "" && answer.split("|").some((a) => answerNorm(a) === g);
}

/**
 * Deterministic shuffle seeded by a string. Use in render paths of client
 * components so the server and the browser produce the same order (no hydration mismatch).
 */
export function seededShuffle<T>(arr: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
