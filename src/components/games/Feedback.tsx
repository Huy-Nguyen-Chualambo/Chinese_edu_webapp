"use client";

import type { Word } from "@/lib/supabase/database.types";
import { Meaning, Pinyin } from "../StudyPrefs";
import { SpeakButton } from "../SpeakButton";

export function Feedback({ ok, word, onNext }: { ok: boolean; word: Word; onNext: () => void }) {
  return (
    <div role="status" className={`clay mt-5 p-5 ${ok ? "bg-mint-light" : "bg-coral-light"}`}>
      <p className={`text-lg font-extrabold ${ok ? "text-mint" : "text-coral"}`}>{ok ? "Chính xác! 🎉" : "Chưa đúng"}</p>
      <div className="mt-2 flex items-center gap-3">
        <SpeakButton text={word.hanzi} />
        <div>
          <span className="han mr-2 text-2xl font-bold">{word.hanzi}</span>
          <Pinyin className="mr-2 font-semibold text-grape">{word.pinyin}</Pinyin>
          <Meaning>{word.meaning_vi}</Meaning>
        </div>
      </div>
      <button type="button" autoFocus onClick={onNext} className="clay-btn mt-4 w-full bg-grape text-white">Tiếp tục</button>
    </div>
  );
}
