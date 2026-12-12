"use client";

import { useMemo, useState } from "react";
import type { Word } from "@/lib/supabase/database.types";
import { speak } from "@/lib/speech";
import { seededShuffle } from "@/lib/text";

const BATCH = 5;

/**
 * Match hanzi with meaning (odd rounds) or pinyin (even rounds), 5 pairs per round.
 * Calls onPair(true) when a pair is matched with no mistakes, onPair(false) otherwise.
 */
export function MatchingGame({ words, onPair }: { words: Word[]; onPair: (ok: boolean) => void }) {
  const [round, setRound] = useState(0);
  const batch = useMemo(() => words.slice(round * BATCH, round * BATCH + BATCH), [words, round]);
  const target: "meaning" | "pinyin" = round % 2 === 0 ? "meaning" : "pinyin";
  const right = useMemo(() => seededShuffle(batch, `${round}:${batch.map((w) => w.id).join()}`), [batch, round]);

  const [left, setLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string | null>(null);

  const pick = (rightId: string) => {
    if (!left) return;
    if (left === rightId) {
      const w = batch.find((x) => x.id === left)!;
      speak(w.hanzi);
      const next = new Set(matched).add(left);
      setMatched(next);
      setLeft(null);
      onPair(!missed.has(left));
      if (next.size === batch.length) {
        setRound((r) => r + 1);
        setMatched(new Set());
        setMissed(new Set());
      }
    } else {
      setMissed((m) => new Set(m).add(left));
      setWrong(rightId);
      setTimeout(() => setWrong(null), 500);
    }
  };

  const cell = "clay-sm min-h-16 w-full break-words px-2 text-sm font-semibold transition sm:px-3 sm:text-base";
  return (
    <div className="mx-auto max-w-2xl">
      <p className="mb-4 text-center font-bold text-ink-soft">
        Nối chữ Hán với {target === "meaning" ? "nghĩa tiếng Việt" : "pinyin"}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <ul className="grid gap-3">
          {batch.map((w) => (
            <li key={w.id}>
              <button type="button" disabled={matched.has(w.id)} aria-pressed={left === w.id}
                onClick={() => setLeft(w.id)}
                className={`${cell} han text-2xl ${matched.has(w.id) ? "bg-mint-light opacity-50" : left === w.id ? "bg-grape text-white" : "bg-white"}`}>
                {w.hanzi}
              </button>
            </li>
          ))}
        </ul>
        <ul className="grid gap-3">
          {right.map((w) => (
            <li key={w.id}>
              <button type="button" disabled={matched.has(w.id)} onClick={() => pick(w.id)}
                className={`${cell} ${matched.has(w.id) ? "bg-mint-light opacity-50" : wrong === w.id ? "bg-coral text-white" : "bg-white"}`}>
                {target === "meaning" ? w.meaning_vi : w.pinyin}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
