"use client";

import { speak } from "@/lib/speech";

export function SpeakButton({ text, rate = 1, className = "" }: { text: string; rate?: number; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => speak(text, rate)}
      aria-label={`Nghe phát âm ${text}`}
      className={`clay-sm grid h-11 w-11 shrink-0 place-items-center bg-sky-light text-xl ${className}`}
    >
      🔊
    </button>
  );
}
