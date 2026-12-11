"use client";

let cachedVoice: SpeechSynthesisVoice | null | undefined;

function zhVoice(): SpeechSynthesisVoice | null {
  if (cachedVoice !== undefined && cachedVoice !== null) return cachedVoice;
  const voices = window.speechSynthesis.getVoices();
  cachedVoice =
    voices.find((v) => v.lang === "zh-CN") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("zh")) ??
    null;
  return cachedVoice;
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Speak Chinese text with the browser's zh-CN voice. */
export function speak(text: string, rate = 1, onEnd?: () => void) {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  u.rate = rate;
  const v = zhVoice();
  if (v) u.voice = v;
  if (onEnd) u.onend = onEnd;
  window.speechSynthesis.speak(u);
}

/** Resolves true if the browser has a Chinese voice. Voices load asynchronously, so wait briefly. */
export function hasChineseVoice(timeoutMs = 1500): Promise<boolean> {
  if (!canSpeak()) return Promise.resolve(false);
  const check = () => window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith("zh"));
  if (check()) return Promise.resolve(true);
  return new Promise((resolve) => {
    const done = () => { window.speechSynthesis.removeEventListener("voiceschanged", onChange); resolve(check()); };
    const onChange = () => { if (check()) done(); };
    window.speechSynthesis.addEventListener("voiceschanged", onChange);
    setTimeout(done, timeoutMs);
  });
}
