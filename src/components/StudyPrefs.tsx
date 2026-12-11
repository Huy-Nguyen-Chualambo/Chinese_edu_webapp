"use client";

import { createContext, useContext, useEffect, useState } from "react";

type Prefs = { showPinyin: boolean; showMeaning: boolean };
type Ctx = Prefs & { toggle: (k: keyof Prefs) => void };

const StudyPrefsContext = createContext<Ctx>({ showPinyin: true, showMeaning: true, toggle: () => {} });
const KEY = "study-prefs";

export function StudyPrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>({ showPinyin: true, showMeaning: true });
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setPrefs((p) => ({ ...p, ...JSON.parse(saved) }));
    } catch {}
  }, []);
  const toggle = (k: keyof Prefs) =>
    setPrefs((p) => {
      const next = { ...p, [k]: !p[k] };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  return <StudyPrefsContext.Provider value={{ ...prefs, toggle }}>{children}</StudyPrefsContext.Provider>;
}

export const useStudyPrefs = () => useContext(StudyPrefsContext);

export function PrefsToggles() {
  const { showPinyin, showMeaning, toggle } = useStudyPrefs();
  const cls = (on: boolean) =>
    `clay-sm min-h-10 px-3 text-sm font-bold sm:min-h-11 sm:px-4 ${on ? "bg-grape text-white" : "bg-white text-ink-soft"}`;
  return (
    <div className="flex shrink-0 gap-1.5 sm:gap-2" role="group" aria-label="Tùy chọn hiển thị">
      <button type="button" aria-pressed={showPinyin} className={cls(showPinyin)} onClick={() => toggle("showPinyin")}>
        Pinyin
      </button>
      <button type="button" aria-pressed={showMeaning} className={cls(showMeaning)} onClick={() => toggle("showMeaning")}>
        Nghĩa
      </button>
    </div>
  );
}

/** Pinyin text that respects the global toggle. */
export function Pinyin({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { showPinyin } = useStudyPrefs();
  if (!showPinyin) return null;
  return <span className={className}>{children}</span>;
}

/** Vietnamese meaning/translation that respects the global toggle. */
export function Meaning({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { showMeaning } = useStudyPrefs();
  if (!showMeaning) return null;
  return <span className={className}>{children}</span>;
}
