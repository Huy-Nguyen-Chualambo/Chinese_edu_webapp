"use client";

import { useMemo, useState } from "react";
import type { Word } from "@/lib/supabase/database.types";
import { seededShuffle } from "@/lib/text";
import { Pinyin } from "../StudyPrefs";
import { SpeakButton } from "../SpeakButton";
import { Feedback } from "./Feedback";
import type { AnswerFn } from "./GameRunner";

export function MultipleChoice({ word, pool, onAnswer }: { word: Word; pool: Word[]; onAnswer: AnswerFn }) {
  const options = useMemo(() => {
    const seen = new Set([word.meaning_vi]);
    const distractors: Word[] = [];
    for (const w of seededShuffle(pool, word.id)) {
      if (distractors.length === 3) break;
      if (w.id !== word.id && !seen.has(w.meaning_vi)) { seen.add(w.meaning_vi); distractors.push(w); }
    }
    return seededShuffle([word, ...distractors], word.id + ":opts");
  }, [word, pool]);
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-xl">
      <div className="clay bg-white p-8 text-center">
        <p className="han text-7xl font-bold">{word.hanzi}</p>
        <div className="mt-3 flex items-center justify-center gap-3">
          <Pinyin className="text-xl font-semibold text-grape">{word.pinyin}</Pinyin>
          <SpeakButton text={word.hanzi} />
        </div>
      </div>
      <p className="mt-5 font-bold">Chọn nghĩa đúng:</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {options.map((o) => {
          const state = picked == null ? "" : o.id === word.id ? "bg-mint text-white" : o.id === picked ? "bg-coral text-white" : "opacity-60";
          return (
            <button key={o.id} type="button" disabled={picked != null} onClick={() => setPicked(o.id)}
              className={`clay-sm min-h-14 bg-white px-4 text-left font-semibold ${state}`}>
              {o.meaning_vi}
            </button>
          );
        })}
      </div>
      {picked && <Feedback ok={picked === word.id} word={word} onNext={() => onAnswer(picked === word.id)} />}
    </div>
  );
}
