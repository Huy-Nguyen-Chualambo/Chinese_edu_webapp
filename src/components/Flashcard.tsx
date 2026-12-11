"use client";

import { useEffect, useState } from "react";
import type { ExampleSentence, Word } from "@/lib/supabase/database.types";
import { speak } from "@/lib/speech";
import { Meaning, Pinyin } from "./StudyPrefs";
import { SpeakButton } from "./SpeakButton";

/** Flip card with "Quên" / "Thuộc" buttons. Front: hanzi. Back: pinyin, meaning, Hán-Việt, examples. */
export function Flashcard({
  word, examples = [], onAnswer, busy = false,
}: {
  word: Word; examples?: ExampleSentence[]; onAnswer: (known: boolean) => void; busy?: boolean;
}) {
  const [flipped, setFlipped] = useState(false);
  useEffect(() => setFlipped(false), [word.id]);

  return (
    <div className="mx-auto max-w-md">
      <button type="button" onClick={() => { setFlipped(true); speak(word.hanzi); }}
        aria-label={flipped ? "Thẻ đã lật" : "Lật thẻ"}
        className="clay block w-full bg-white p-8 text-center">
        <p className="han text-7xl font-bold sm:text-8xl">{word.hanzi}</p>
        {!flipped && <p className="mt-6 text-sm font-semibold text-ink-soft">Chạm để lật thẻ</p>}
      </button>

      {flipped && (
        <div className="clay mt-4 bg-grape-light p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <Pinyin className="block text-2xl font-bold text-grape">{word.pinyin}</Pinyin>
              <Meaning className="block text-lg">{word.meaning_vi}</Meaning>
              {word.han_viet && <p className="text-sm font-semibold uppercase text-ink-soft">Hán-Việt: {word.han_viet}</p>}
              {word.part_of_speech && <p className="text-sm text-ink-soft">{word.part_of_speech}</p>}
            </div>
            <SpeakButton text={word.hanzi} />
          </div>
          {examples.length > 0 && (
            <ul className="mt-4 space-y-3">
              {examples.map((e) => (
                <li key={e.id} className="rounded-2xl bg-white/80 p-3">
                  <button type="button" className="han text-left text-lg" onClick={() => speak(e.hanzi)}>{e.hanzi} 🔊</button>
                  <Pinyin className="block text-sm text-grape">{e.pinyin}</Pinyin>
                  <Meaning className="block text-sm">{e.vi}</Meaning>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-4">
        <button type="button" disabled={busy} onClick={() => onAnswer(false)} className="clay-btn bg-coral-light text-coral disabled:opacity-60">Quên</button>
        <button type="button" disabled={busy} onClick={() => onAnswer(true)} className="clay-btn bg-mint text-white disabled:opacity-60">Thuộc</button>
      </div>
    </div>
  );
}
