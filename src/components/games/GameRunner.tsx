"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { finishGame, reviewWord } from "@/app/(app)/actions";
import type { ExampleSentence, GameType, Word } from "@/lib/supabase/database.types";
import { Flashcard } from "../Flashcard";
import { MatchingGame } from "./MatchingGame";
import { MultipleChoice } from "./MultipleChoice";
import { TypeGame } from "./TypeGame";

const TITLES: Record<GameType, string> = {
  flashcard: "Thẻ từ", multiple_choice: "Trắc nghiệm", matching: "Nối từ", type_word: "Gõ từ", listen_type: "Nghe & gõ",
};

export type AnswerFn = (correct: boolean) => void;

export function GameRunner({
  game, words, pool, examples, setId, settings,
}: {
  game: GameType; words: Word[]; pool: Word[]; examples: ExampleSentence[];
  setId: string | null; settings: Record<string, unknown>;
}) {
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [result, setResult] = useState<{ xp: number; coins: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const total = words.length;
  const finished = index >= total;

  const finish = (finalCorrect: number) =>
    start(async () => {
      try {
        setResult(await finishGame({ game, setId, settings, total, correct: finalCorrect }));
      } catch {
        setError("Không lưu được kết quả lượt chơi.");
      }
    });

  const answer: AnswerFn = (isCorrect) => {
    const nextCorrect = correct + (isCorrect ? 1 : 0);
    setCorrect(nextCorrect);
    setIndex((i) => i + 1);
    if (index + 1 >= total) finish(nextCorrect);
  };

  if (!total) {
    return (
      <div className="clay mx-auto max-w-md bg-white p-8 text-center">
        <p className="text-xl font-extrabold">Không có từ nào phù hợp bộ lọc</p>
        <Link href="/practice" className="clay-btn mt-6 bg-grape text-white">Đổi cài đặt</Link>
      </div>
    );
  }

  if (finished) {
    const pct = Math.round((correct / total) * 100);
    return (
      <div className="clay mx-auto max-w-md bg-mint-light p-8 text-center">
        <p className="text-5xl" aria-hidden>{pct >= 80 ? "🏆" : pct >= 50 ? "👏" : "💪"}</p>
        <p className="mt-3 text-2xl font-extrabold">{correct}/{total} đúng ({pct}%)</p>
        {pending && <p className="mt-2">Đang lưu…</p>}
        {result && (
          <p className="mt-2 text-lg font-bold">
            {result.xp > 0 ? `+${result.xp} XP · +${result.coins} xu` : "Lượt này không được cộng thưởng (ít hơn 5 câu hoặc đã đạt giới hạn ngày)."}
          </p>
        )}
        {error && <p role="alert" className="mt-2 text-coral">{error}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button className="clay-btn bg-white text-ink" onClick={() => window.location.reload()}>Chơi lại</button>
          <Link href="/practice" className="clay-btn bg-grape text-white">Trò khác</Link>
        </div>
      </div>
    );
  }

  const word = words[index];
  return (
    <div>
      <div className="mx-auto mb-6 flex max-w-xl items-center gap-4">
        <Link href="/practice" className="font-bold text-grape" aria-label="Thoát">✕</Link>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-white" role="progressbar"
          aria-valuenow={index} aria-valuemin={0} aria-valuemax={total} aria-label="Tiến độ lượt chơi">
          <div className="h-full rounded-full bg-grape transition-all" style={{ width: `${(index / total) * 100}%` }} />
        </div>
        <span className="text-sm font-bold">{TITLES[game]} · {index + 1}/{total}</span>
      </div>

      {game === "flashcard" && (
        <Flashcard word={word} examples={examples.filter((e) => e.word_id === word.id)}
          onAnswer={(known) => { reviewWord(word.id, known).catch(() => {}); answer(known); }} />
      )}
      {game === "multiple_choice" && <MultipleChoice key={word.id} word={word} pool={pool.concat(words)} onAnswer={answer} />}
      {game === "type_word" && <TypeGame key={word.id} word={word} mode="meaning" onAnswer={answer} />}
      {game === "listen_type" && <TypeGame key={word.id} word={word} mode="listen" onAnswer={answer} />}
      {game === "matching" && (
        <MatchingGame words={words} onPair={(ok) => {
          // Matching reports one result per word; reuse the same counters
          answer(ok);
        }} />
      )}
    </div>
  );
}
