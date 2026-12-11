"use client";

import { useEffect, useRef, useState } from "react";
import { recordListeningPractice } from "@/app/(app)/actions";
import type { ListeningLine } from "@/lib/supabase/database.types";
import { canSpeak, speak } from "@/lib/speech";
import { answerNorm, normalizePinyin } from "@/lib/text";
import { Meaning, Pinyin } from "./StudyPrefs";
import { VoiceWarning } from "./VoiceWarning";

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
type Loop = "off" | "line" | "all";

/**
 * Text + browser TTS player. Real audio (audio_url + start/end ms) can replace
 * speak() later without changing the UI.
 */
export function ListeningPlayer({ lines }: { lines: ListeningLine[] }) {
  const [mode, setMode] = useState<"transcript" | "dictation">("transcript");
  const [rate, setRate] = useState(1);
  const [loop, setLoop] = useState<Loop>("off");
  const [current, setCurrent] = useState<number | null>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const run = useRef(0); // invalidates callbacks of stopped playback
  const recorded = useRef(false);
  const settings = useRef({ rate, loop, playingAll });
  settings.current = { rate, loop, playingAll };

  useEffect(() => () => { run.current++; if (canSpeak()) window.speechSynthesis.cancel(); }, []);

  const markPracticed = () => {
    if (!recorded.current) { recorded.current = true; recordListeningPractice().catch(() => {}); }
  };

  const play = (i: number, all: boolean) => {
    const id = ++run.current;
    setCurrent(i);
    setPlayingAll(all);
    markPracticed();
    speak(lines[i].hanzi, settings.current.rate, () => {
      if (id !== run.current) return;
      const { loop: lp } = settings.current;
      const gap = () => new Promise((r) => setTimeout(r, 600));
      if (lp === "line") gap().then(() => id === run.current && play(i, all));
      else if (all && i + 1 < lines.length) gap().then(() => id === run.current && play(i + 1, true));
      else if (all && lp === "all") gap().then(() => id === run.current && play(0, true));
      else { setPlayingAll(false); setCurrent(null); }
    });
  };

  const stop = () => { run.current++; window.speechSynthesis.cancel(); setPlayingAll(false); setCurrent(null); };

  const chip = (on: boolean) => `clay-sm min-h-11 px-3 text-sm font-bold ${on ? "bg-grape text-white" : "bg-white"}`;

  return (
    <div>
      <div className="clay grid gap-4 bg-sky-light p-5">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chế độ">
          <button role="tab" aria-selected={mode === "transcript"} className={chip(mode === "transcript")} onClick={() => setMode("transcript")}>📜 Bài nghe</button>
          <button role="tab" aria-selected={mode === "dictation"} className={chip(mode === "dictation")} onClick={() => { stop(); setMode("dictation"); }}>✍️ Nghe chép</button>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Tốc độ">
          <span className="text-sm font-bold">Tốc độ</span>
          {RATES.map((r) => (
            <button key={r} type="button" aria-pressed={rate === r} className={chip(rate === r)} onClick={() => setRate(r)}>{r}x</button>
          ))}
        </div>
        {mode === "transcript" && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lặp lại">
            <span className="text-sm font-bold">Lặp</span>
            {(["off", "line", "all"] as Loop[]).map((l) => (
              <button key={l} type="button" aria-pressed={loop === l} className={chip(loop === l)} onClick={() => setLoop(l)}>
                {l === "off" ? "Tắt" : l === "line" ? "1 câu" : "Cả bài"}
              </button>
            ))}
            <span className="flex-1" />
            {playingAll || current !== null
              ? <button type="button" className="clay-btn bg-coral text-white" onClick={stop}>⏹ Dừng</button>
              : <button type="button" className="clay-btn bg-grape text-white" onClick={() => play(0, true)}>▶ Phát cả bài</button>}
          </div>
        )}
      </div>
      <VoiceWarning className="mt-4" />

      {mode === "transcript" ? (
        <ol className="mt-6 grid gap-3">
          {lines.map((l, i) => (
            <li key={l.id}>
              <button type="button" onClick={() => play(i, false)} aria-current={current === i ? "true" : undefined}
                className={`clay-sm flex w-full items-start gap-4 p-4 text-left transition ${current === i ? "bg-sun-light ring-4 ring-sun" : "bg-white"}`}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-light font-bold" aria-hidden>
                  {current === i ? "🔊" : l.speaker ?? i + 1}
                </span>
                <span>
                  <span className="han block text-xl">{l.hanzi}</span>
                  <Pinyin className="block text-grape">{l.pinyin}</Pinyin>
                  <Meaning className="block text-ink-soft">{l.vi}</Meaning>
                </span>
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <Dictation lines={lines} rate={rate} onPlay={markPracticed} />
      )}
    </div>
  );
}

/** Compare typed hanzi with the line, character by character (punctuation ignored). */
function diff(expected: string, given: string) {
  const e = [...answerNorm(expected)];
  const g = [...answerNorm(given)];
  return e.map((ch, i) => ({ ch, ok: g[i] === ch }));
}

function Dictation({ lines, rate, onPlay }: { lines: ListeningLine[]; rate: number; onPlay: () => void }) {
  const [i, setI] = useState(0);
  const [value, setValue] = useState("");
  const [hint, setHint] = useState(0);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const line = lines[i];

  useEffect(() => { if (line) { speak(line.hanzi, rate); onPlay(); } }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!line) {
    return (
      <div className="clay mt-6 bg-mint-light p-8 text-center">
        <p className="text-5xl" aria-hidden>🎉</p>
        <p className="mt-2 text-2xl font-extrabold">Đúng {score}/{lines.length} câu</p>
        <button type="button" className="clay-btn mt-5 bg-grape text-white" onClick={() => { setI(0); setScore(0); setValue(""); setHint(0); setChecked(false); }}>Làm lại</button>
      </div>
    );
  }

  const chars = [...answerNorm(line.hanzi)];
  const exact = answerNorm(value) === answerNorm(line.hanzi);
  const byPinyin = !exact && normalizePinyin(value) !== "" && normalizePinyin(value) === normalizePinyin(line.pinyin);
  const ok = exact || byPinyin;

  const check = () => { if (!value.trim()) return; setChecked(true); if (ok) setScore((s) => s + 1); };
  const next = () => { setI(i + 1); setValue(""); setHint(0); setChecked(false); };

  return (
    <div className="clay mt-6 bg-white p-6">
      <div className="flex items-center justify-between text-sm font-bold text-ink-soft">
        <span>Câu {i + 1}/{lines.length}</span><span>Đúng: {score}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => speak(line.hanzi, rate)} className="clay-btn bg-sky-light text-ink">🔊 Nghe lại</button>
        <button type="button" disabled={checked || hint >= chars.length + 1} onClick={() => setHint((h) => h + 1)}
          className="clay-btn bg-sun-light text-ink disabled:opacity-60">💡 Gợi ý</button>
      </div>
      {hint > 0 && !checked && (
        <div className="clay-sm mt-4 bg-sun-light p-3" aria-live="polite">
          <p className="text-grape">{line.pinyin}</p>
          {hint > 1 && <p className="han text-xl">{chars.slice(0, hint - 1).join("")}{"＿".repeat(Math.max(0, chars.length - hint + 1))}</p>}
        </div>
      )}
      <form className="mt-4 flex gap-3" onSubmit={(e) => { e.preventDefault(); if (!checked) check(); }}>
        <label htmlFor="dict" className="sr-only">Gõ câu bạn nghe được</label>
        <input id="dict" value={value} onChange={(e) => setValue(e.target.value)} disabled={checked} autoFocus lang="zh-CN"
          autoComplete="off" placeholder="Gõ chữ Hán (hoặc pinyin)…" className="clay-sm han min-h-14 flex-1 bg-cream px-5 text-xl" />
        {!checked && <button type="submit" disabled={!value.trim()} className="clay-btn bg-grape text-white disabled:opacity-60">Kiểm tra</button>}
      </form>
      {checked && (
        <div role="status" className={`clay-sm mt-4 p-4 ${ok ? "bg-mint-light" : "bg-coral-light"}`}>
          <p className={`font-extrabold ${ok ? "text-mint" : "text-coral"}`}>
            {exact ? "Chính xác! 🎉" : byPinyin ? "Đúng pinyin! Thử gõ cả chữ Hán nhé." : "Chưa đúng"}
          </p>
          <p className="han mt-2 text-2xl" aria-label={`Đáp án: ${line.hanzi}`}>
            {diff(line.hanzi, value).map((d, k) => (
              <span key={k} className={d.ok ? "text-mint" : "rounded bg-coral/15 text-coral underline"}>{d.ch}</span>
            ))}
          </p>
          <p className="text-grape">{line.pinyin}</p>
          <p>{line.vi}</p>
          <button type="button" autoFocus onClick={next} className="clay-btn mt-4 bg-grape text-white">
            {i + 1 < lines.length ? "Câu tiếp" : "Xem kết quả"}
          </button>
        </div>
      )}
    </div>
  );
}
