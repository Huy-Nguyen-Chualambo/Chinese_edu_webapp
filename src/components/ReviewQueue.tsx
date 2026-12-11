"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { reviewWord } from "@/app/(app)/actions";
import type { ExampleSentence, Word } from "@/lib/supabase/database.types";
import { Flashcard } from "./Flashcard";

export function ReviewQueue({ words, examples }: { words: Word[]; examples: ExampleSentence[] }) {
  const [queue, setQueue] = useState(words);
  const [done, setDone] = useState(0);
  const [known, setKnown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const current = queue[0];
  if (!current) {
    return (
      <div className="clay mx-auto max-w-md bg-mint-light p-8 text-center">
        <p className="text-5xl" aria-hidden>🎉</p>
        <p className="mt-3 text-2xl font-extrabold">Xong lượt ôn!</p>
        <p className="mt-2">{done} lượt · {known} thuộc · +{done} XP</p>
        <div className="mt-6 flex justify-center gap-3">
          <button className="clay-btn bg-white text-ink" onClick={() => router.refresh()}>Tải lại</button>
          <Link href="/home" className="clay-btn bg-grape text-white">Về trang chủ</Link>
        </div>
      </div>
    );
  }

  const answer = (isKnown: boolean) =>
    start(async () => {
      try {
        await reviewWord(current.id, isKnown);
        setDone((d) => d + 1);
        if (isKnown) setKnown((k) => k + 1);
        // "Quên" puts the word back at the end of this session's queue
        setQueue((q) => (isKnown ? q.slice(1) : [...q.slice(1), q[0]]));
        setError(null);
      } catch {
        setError("Không lưu được kết quả, vui lòng thử lại.");
      }
    });

  return (
    <div>
      <p className="mb-4 text-center font-bold text-ink-soft">Còn {queue.length} thẻ</p>
      {error && <p role="alert" className="clay-sm mx-auto mb-4 max-w-md bg-coral-light p-3 text-coral">{error}</p>}
      <Flashcard word={current} examples={examples.filter((e) => e.word_id === current.id)} onAnswer={answer} busy={pending} />
    </div>
  );
}
