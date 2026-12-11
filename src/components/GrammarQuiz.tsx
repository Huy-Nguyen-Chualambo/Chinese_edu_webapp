"use client";

import { useEffect, useState, useTransition } from "react";
import { submitGrammarQuiz } from "@/app/(app)/actions";
import type { GrammarQuestion, QuizResult } from "@/lib/supabase/database.types";
import { answerMatches, shuffle } from "@/lib/text";

const KIND_LABEL = { choice: "Chọn đáp án", fill: "Điền vào chỗ trống", order: "Sắp xếp thành câu" };

export function GrammarQuiz({ lessonId, questions }: { lessonId: string; questions: GrammarQuestion[] }) {
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const q = questions[i];
  const value = q ? answers[q.id] ?? "" : "";
  const setValue = (v: string) => setAnswers((a) => ({ ...a, [q.id]: v }));

  const restart = () => { setI(0); setAnswers({}); setChecked(false); setResult(null); setError(null); setStarted(true); };

  const next = () => {
    setChecked(false);
    if (i + 1 < questions.length) { setI(i + 1); return; }
    setI(questions.length);
    start(async () => {
      try { setResult(await submitGrammarQuiz(lessonId, answers)); }
      catch { setError("Không lưu được kết quả, vui lòng thử lại."); }
    });
  };

  if (!questions.length) return null;

  if (!started) {
    return (
      <div className="clay bg-sun-light p-6 text-center">
        <p className="text-lg font-extrabold">Luyện tập: {questions.length} câu</p>
        <p className="mt-1 text-ink-soft">Đạt từ 70% để hoàn thành bài (lần đầu +20 XP, +20 xu).</p>
        <button type="button" onClick={() => setStarted(true)} className="clay-btn mt-4 bg-grape text-white">Bắt đầu luyện tập</button>
      </div>
    );
  }

  if (!q) {
    return (
      <div className="clay bg-mint-light p-6 text-center" role="status">
        {pending && <p>Đang chấm điểm…</p>}
        {error && <p className="text-coral">{error}</p>}
        {result && (
          <>
            <p className="text-5xl" aria-hidden>{result.score >= 70 ? "🏆" : "💪"}</p>
            <p className="mt-2 text-2xl font-extrabold">{result.correct}/{result.total} đúng · {result.score}%</p>
            <p className="mt-1 font-semibold">
              {result.score >= 70 ? "Bạn đã hoàn thành bài này!" : "Cần đạt 70% để hoàn thành. Thử lại nhé!"}
              {result.xp_awarded > 0 && ` +${result.xp_awarded} XP, +${result.xp_awarded} xu`}
            </p>
            {questions.some((x) => !result.results[x.id]) && (
              <ul className="mt-5 grid gap-2 text-left">
                {questions.filter((x) => !result.results[x.id]).map((x) => (
                  <li key={x.id} className="clay-sm bg-white p-3">
                    <p className="han font-semibold">{x.prompt}</p>
                    <p className="text-sm text-coral">Bạn trả lời: <span className="han">{answers[x.id] || "(bỏ trống)"}</span></p>
                    <p className="text-sm text-mint">Đáp án: <span className="han">{x.answer.split("|")[0]}</span></p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <button type="button" onClick={restart} className="clay-btn mt-5 bg-white text-ink">Làm lại</button>
      </div>
    );
  }

  const ok = checked && answerMatches(value, q.answer);
  return (
    <div className="clay bg-white p-6">
      <div className="flex items-center justify-between text-sm font-bold text-ink-soft">
        <span>{KIND_LABEL[q.kind]}</span><span>{i + 1}/{questions.length}</span>
      </div>
      <p className="han mt-3 text-2xl font-bold">{q.prompt}</p>

      {q.kind === "choice" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {q.options.map((o) => {
            const state = !checked ? (value === o ? "bg-grape text-white" : "bg-cream")
              : answerMatches(o, q.answer) ? "bg-mint text-white" : value === o ? "bg-coral text-white" : "bg-cream opacity-60";
            return (
              <button key={o} type="button" disabled={checked} aria-pressed={value === o} onClick={() => setValue(o)}
                className={`clay-sm han min-h-14 px-4 text-left text-lg font-semibold ${state}`}>{o}</button>
            );
          })}
        </div>
      )}
      {q.kind === "fill" && (
        <input value={value} onChange={(e) => setValue(e.target.value)} disabled={checked} lang="zh-CN" autoComplete="off"
          aria-label="Câu trả lời" placeholder="Gõ chữ Hán…" autoFocus
          onKeyDown={(e) => { if (e.key === "Enter" && value.trim()) setChecked(true); }}
          className="clay-sm han mt-4 min-h-14 w-full bg-cream px-5 text-xl" />
      )}
      {q.kind === "order" && <OrderInput key={q.id} tokens={q.options} disabled={checked} onChange={setValue} />}

      {checked && (
        <div role="status" className={`clay-sm mt-5 p-4 ${ok ? "bg-mint-light" : "bg-coral-light"}`}>
          <p className={`font-extrabold ${ok ? "text-mint" : "text-coral"}`}>{ok ? "Chính xác! 🎉" : "Chưa đúng"}</p>
          {!ok && <p className="han mt-1">Đáp án: {q.answer.split("|")[0]}</p>}
          {q.explanation_vi && <p className="mt-1 text-sm">{q.explanation_vi}</p>}
        </div>
      )}
      <div className="mt-5 flex justify-end">
        {!checked ? (
          <button type="button" disabled={!value.trim()} onClick={() => setChecked(true)} className="clay-btn bg-grape text-white disabled:opacity-60">Kiểm tra</button>
        ) : (
          <button type="button" autoFocus onClick={next} className="clay-btn bg-grape text-white">{i + 1 < questions.length ? "Câu tiếp" : "Xem kết quả"}</button>
        )}
      </div>
    </div>
  );
}

/** Tap word tiles to build the sentence; tap a placed tile to remove it. */
function OrderInput({ tokens, disabled, onChange }: { tokens: string[]; disabled: boolean; onChange: (v: string) => void }) {
  const [bank, setBank] = useState<{ t: string; k: number }[]>(() => tokens.map((t, k) => ({ t, k })));
  const [placed, setPlaced] = useState<{ t: string; k: number }[]>([]);
  // Shuffle after mount so server and client render the same markup first
  useEffect(() => setBank((b) => shuffle(b)), []);
  useEffect(() => onChange(placed.map((p) => p.t).join("")), [placed]); // eslint-disable-line react-hooks/exhaustive-deps

  const tile = "clay-sm han min-h-12 min-w-12 px-4 text-xl font-semibold";
  return (
    <div className="mt-4">
      <div className="flex min-h-16 flex-wrap gap-2 rounded-3xl border-2 border-dashed border-grape/40 p-3" aria-label="Câu của bạn">
        {placed.map((p) => (
          <button key={p.k} type="button" disabled={disabled} className={`${tile} bg-grape text-white`}
            onClick={() => { setPlaced((x) => x.filter((y) => y.k !== p.k)); setBank((b) => [...b, p]); }}>{p.t}</button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" aria-label="Các từ">
        {bank.map((b) => (
          <button key={b.k} type="button" disabled={disabled} className={`${tile} bg-cream`}
            onClick={() => { setBank((x) => x.filter((y) => y.k !== b.k)); setPlaced((p) => [...p, b]); }}>{b.t}</button>
        ))}
      </div>
    </div>
  );
}
