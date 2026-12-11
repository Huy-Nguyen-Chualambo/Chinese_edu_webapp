"use client";

import { useEffect, useRef, useState } from "react";
import type { Word } from "@/lib/supabase/database.types";
import { speak } from "@/lib/speech";
import { matchesWord } from "@/lib/text";
import { VoiceWarning } from "../VoiceWarning";
import { Feedback } from "./Feedback";
import type { AnswerFn } from "./GameRunner";

/** mode "meaning": see Vietnamese meaning, type the word. mode "listen": hear it, type it. */
export function TypeGame({ word, mode, onAnswer }: { word: Word; mode: "meaning" | "listen"; onAnswer: AnswerFn }) {
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  const [rate, setRate] = useState(1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    if (mode === "listen") speak(word.hanzi, rate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word.id]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checked !== null) return;
    setChecked(matchesWord(value, word));
  };

  return (
    <div className="mx-auto max-w-xl">
      {mode === "listen" && <VoiceWarning className="mb-4" />}
      <div className="clay bg-white p-8 text-center">
        {mode === "meaning" ? (
          <>
            <p className="text-sm font-bold uppercase text-ink-soft">Gõ chữ Hán hoặc pinyin của từ:</p>
            <p className="mt-3 text-3xl font-extrabold">{word.meaning_vi}</p>
            {word.han_viet && <p className="mt-1 text-sm font-semibold uppercase text-ink-soft">Hán-Việt: {word.han_viet}</p>}
          </>
        ) : (
          <>
            <p className="text-sm font-bold uppercase text-ink-soft">Nghe và gõ chữ Hán hoặc pinyin:</p>
            <button type="button" onClick={() => speak(word.hanzi, rate)} aria-label="Nghe lại"
              className="clay-btn mt-4 h-24 w-24 bg-sky-light text-4xl">🔊</button>
            <div className="mt-4 flex justify-center gap-2" role="group" aria-label="Tốc độ">
              {[0.5, 0.75, 1].map((r) => (
                <button key={r} type="button" aria-pressed={rate === r} onClick={() => { setRate(r); speak(word.hanzi, r); }}
                  className={`clay-sm min-h-11 px-4 text-sm font-bold ${rate === r ? "bg-grape text-white" : "bg-white"}`}>{r}x</button>
              ))}
            </div>
          </>
        )}
      </div>
      <form onSubmit={submit} className="mt-5 flex gap-3">
        <label className="sr-only" htmlFor="answer">Câu trả lời</label>
        <input id="answer" ref={inputRef} value={value} onChange={(e) => setValue(e.target.value)}
          disabled={checked !== null} autoComplete="off" lang="zh-CN" placeholder="vd: 你好 hoặc ni hao"
          className="clay-sm han min-h-14 flex-1 bg-white px-5 text-xl" />
        <button type="submit" disabled={checked !== null || !value.trim()} className="clay-btn bg-grape text-white disabled:opacity-60">Kiểm tra</button>
      </form>
      {checked === null && (
        <button type="button" onClick={() => setChecked(false)} className="mt-3 text-sm font-bold text-ink-soft underline">Bỏ qua</button>
      )}
      {checked !== null && <Feedback ok={checked} word={word} onNext={() => onAnswer(checked)} />}
    </div>
  );
}
