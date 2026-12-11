"use client";

import { useEffect, useState } from "react";
import { canSpeak, hasChineseVoice } from "@/lib/speech";

/** Warns when the browser cannot read Chinese aloud (no SpeechSynthesis or no zh voice installed). */
export function VoiceWarning({ className = "" }: { className?: string }) {
  const [state, setState] = useState<"ok" | "no-api" | "no-voice">("ok");
  useEffect(() => {
    if (!canSpeak()) { setState("no-api"); return; }
    hasChineseVoice().then((ok) => setState(ok ? "ok" : "no-voice"));
  }, []);
  if (state === "ok") return null;
  return (
    <p role="alert" className={`clay-sm bg-coral-light p-4 text-coral ${className}`}>
      <b>Không phát được âm thanh tiếng Trung.</b>{" "}
      {state === "no-api"
        ? "Trình duyệt không hỗ trợ đọc văn bản. Hãy dùng Chrome, Edge hoặc Safari."
        : "Thiết bị chưa có giọng đọc tiếng Trung. Hãy dùng Chrome/Edge trên máy tính, hoặc cài giọng đọc tiếng Trung (Trung Quốc) trong cài đặt ngôn ngữ của hệ điều hành."}
    </p>
  );
}
