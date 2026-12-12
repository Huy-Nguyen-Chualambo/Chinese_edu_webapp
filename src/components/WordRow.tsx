"use client";

import Link from "next/link";
import type { Word } from "@/lib/supabase/database.types";
import { Meaning, Pinyin } from "./StudyPrefs";
import { SpeakButton } from "./SpeakButton";

const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: "Mới", cls: "bg-white text-ink-soft" },
  learning: { label: "Đang học", cls: "bg-sun-light text-ink" },
  mastered: { label: "Đã thuộc", cls: "bg-mint-light text-mint" },
};

export function WordRow({ word, status = "new" }: { word: Word; status?: string }) {
  const st = STATUS[status] ?? STATUS.new;
  return (
    <li className="clay-sm flex items-center gap-3 bg-white p-3 sm:gap-4 sm:p-4">
      <SpeakButton text={word.hanzi} />
      <Link href={`/words/${word.id}`} className="min-w-0 flex-1">
        <p className="han text-2xl font-bold">{word.hanzi}</p>
        <p className="text-sm">
          <Pinyin className="mr-2 font-semibold text-grape">{word.pinyin}</Pinyin>
          <Meaning>{word.meaning_vi}</Meaning>
        </p>
        {word.han_viet && <p className="text-xs font-semibold uppercase text-ink-soft">{word.han_viet}</p>}
      </Link>
      <span className={`clay-sm shrink-0 px-3 py-1 text-xs font-bold ${st.cls}`}>{st.label}</span>
    </li>
  );
}
