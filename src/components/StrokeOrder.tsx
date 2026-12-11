"use client";

import { useEffect, useRef, useState } from "react";

/** Stroke-order animation with Hanzi Writer (data: Make Me a Hanzi, loaded from jsDelivr). */
export function StrokeOrder({ text }: { text: string }) {
  const chars = [...text].filter((c) => /\p{Script=Han}/u.test(c));
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const writerRef = useRef<{ animateCharacter: () => void; loopCharacterAnimation: () => void } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const el = ref.current;
    if (!el || !chars[active]) return;
    el.innerHTML = "";
    setFailed(false);
    import("hanzi-writer").then(({ default: HanziWriter }) => {
      if (cancelled) return;
      writerRef.current = HanziWriter.create(el, chars[active], {
        width: 220, height: 220, padding: 10,
        strokeColor: "#6d3fd9", radicalColor: "#c2410c", outlineColor: "#e9ddff",
        strokeAnimationSpeed: 1, delayBetweenStrokes: 250,
        onLoadCharDataError: () => setFailed(true),
      });
      writerRef.current.animateCharacter();
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, active]);

  if (!chars.length) return null;
  return (
    <div className="clay bg-white p-6 text-center">
      <p className="font-bold">Thứ tự nét</p>
      {chars.length > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          {chars.map((c, i) => (
            <button key={i} type="button" aria-pressed={i === active} onClick={() => setActive(i)}
              className={`clay-sm han h-11 w-11 text-xl ${i === active ? "bg-grape text-white" : "bg-cream"}`}>{c}</button>
          ))}
        </div>
      )}
      <div ref={ref} className="mx-auto mt-4 h-[220px] w-[220px] rounded-3xl bg-cream" aria-label={`Hoạt ảnh nét chữ ${chars[active]}`} role="img" />
      {failed && <p className="mt-2 text-sm text-coral">Không tải được dữ liệu nét chữ.</p>}
      <button type="button" onClick={() => writerRef.current?.animateCharacter()} className="clay-btn mt-4 bg-sky-light text-ink">▶ Xem lại</button>
    </div>
  );
}
