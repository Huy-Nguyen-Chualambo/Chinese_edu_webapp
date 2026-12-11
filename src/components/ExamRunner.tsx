"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { submitExam } from "@/app/(app)/actions";
import { formatDuration, SECTION_LABEL, SECTIONS } from "@/lib/exam";
import type { ExamQuestionPublic, ExamSection } from "@/lib/supabase/database.types";
import { speak } from "@/lib/speech";
import { VoiceWarning } from "./VoiceWarning";

const MAX_PLAYS = 2;

export function ExamRunner({ attemptId, title, deadline, questions }: {
  attemptId: string; title: string; deadline: number; questions: ExamQuestionPublic[];
}) {
  const storeKey = `exam-${attemptId}`;
  const sections = SECTIONS.filter((s) => questions.some((q) => q.section === s));
  const [section, setSection] = useState<ExamSection>(sections[0] ?? "listening");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [plays, setPlays] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(() => Math.round((deadline - Date.now()) / 1000));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const submitted = useRef(false);

  // Restore answers saved in this browser (survives reloads)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey) ?? "{}");
      if (saved.answers) setAnswers(saved.answers);
      if (saved.plays) setPlays(saved.plays);
    } catch {}
  }, [storeKey]);
  useEffect(() => { localStorage.setItem(storeKey, JSON.stringify({ answers, plays })); }, [answers, plays, storeKey]);

  const answersRef = useRef(answers);
  answersRef.current = answers;

  const submit = useCallback(async (auto: boolean) => {
    if (submitted.current) return;
    submitted.current = true;
    setSubmitting(true);
    try {
      await submitExam(attemptId, answersRef.current, auto);
      localStorage.removeItem(storeKey);
      router.replace(`/exam/result/${attemptId}`);
    } catch {
      submitted.current = false;
      setSubmitting(false);
      setError("Nộp bài không thành công. Kiểm tra mạng rồi bấm Nộp bài lại.");
    }
  }, [attemptId, router, storeKey]);

  useEffect(() => {
    const t = setInterval(() => {
      const s = Math.round((deadline - Date.now()) / 1000);
      setLeft(s);
      if (s <= 0) { clearInterval(t); submit(true); }
    }, 1000);
    return () => clearInterval(t);
  }, [deadline, submit]);

  const answered = questions.filter((q) => answers[q.id]?.trim()).length;
  const list = questions.filter((q) => q.section === section);
  const urgent = left <= 60;

  const play = (q: ExamQuestionPublic) => {
    if (!q.tts_text || (plays[q.id] ?? 0) >= MAX_PLAYS) return;
    setPlays((p) => ({ ...p, [q.id]: (p[q.id] ?? 0) + 1 }));
    speak(q.tts_text, 1);
  };

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-5 bg-cream/95 px-5 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-extrabold">{title}</h1>
          <div className="flex items-center gap-3">
            <span role="timer" aria-live={urgent ? "assertive" : "off"} aria-label="Thời gian còn lại"
              className={`clay-sm px-4 py-2 font-mono text-xl font-extrabold ${urgent ? "bg-coral text-white" : "bg-white"}`}>
              ⏱ {formatDuration(left)}
            </span>
            <button type="button" disabled={submitting} className="clay-btn bg-grape text-white disabled:opacity-60"
              onClick={() => {
                const missing = questions.length - answered;
                if (window.confirm(missing ? `Còn ${missing} câu chưa làm. Nộp bài?` : "Nộp bài?")) submit(false);
              }}>
              {submitting ? "Đang nộp…" : "Nộp bài"}
            </button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Phần thi">
          {sections.map((s) => {
            const qs = questions.filter((q) => q.section === s);
            const done = qs.filter((q) => answers[q.id]?.trim()).length;
            return (
              <button key={s} role="tab" aria-selected={s === section} onClick={() => setSection(s)}
                className={`clay-sm min-h-11 px-4 text-sm font-bold ${s === section ? "bg-grape text-white" : "bg-white"}`}>
                {SECTION_LABEL[s]} {done}/{qs.length}
              </button>
            );
          })}
        </div>
      </div>
      {sections.includes("listening") && <VoiceWarning className="mt-4" />}
      {error && <p role="alert" className="clay-sm mt-4 bg-coral-light p-3 text-coral">{error}</p>}

      <ol className="mt-4 grid gap-4">
        {list.map((q) => {
          const n = questions.indexOf(q) + 1;
          const used = plays[q.id] ?? 0;
          return (
            <li key={q.id} className="clay bg-white p-6">
              <p className="text-sm font-bold text-ink-soft">Câu {n} · {q.points} điểm</p>
              <p className="han mt-1 text-xl font-semibold">{q.prompt}</p>
              {q.tts_text && (
                <button type="button" disabled={used >= MAX_PLAYS} onClick={() => play(q)}
                  className="clay-btn mt-3 bg-sky-light text-ink disabled:opacity-50">
                  🔊 Nghe ({MAX_PLAYS - used} lượt)
                </button>
              )}
              {q.options.length ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={`Đáp án câu ${n}`}>
                  {q.options.map((o) => (
                    <label key={o} className={`clay-sm flex min-h-14 cursor-pointer items-center gap-3 px-4 font-semibold ${answers[q.id] === o ? "bg-grape text-white" : "bg-cream"}`}>
                      <input type="radio" name={q.id} value={o} checked={answers[q.id] === o} className="h-5 w-5 accent-grape"
                        onChange={() => setAnswers((a) => ({ ...a, [q.id]: o }))} />
                      <span className="han">{o}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <input aria-label={`Trả lời câu ${n}`} value={answers[q.id] ?? ""} lang="zh-CN" autoComplete="off"
                  onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                  placeholder="Gõ chữ Hán…" className="clay-sm han mt-4 min-h-14 w-full bg-cream px-5 text-xl" />
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-6 text-center font-semibold text-ink-soft">Đã làm {answered}/{questions.length} câu</p>
    </div>
  );
}
