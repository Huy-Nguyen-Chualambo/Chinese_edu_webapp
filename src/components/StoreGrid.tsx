"use client";

import { useState, useTransition } from "react";
import { buyItem, equipItem } from "@/app/(app)/actions";
import type { ShopCategory, ShopItem } from "@/lib/supabase/database.types";

const SECTIONS: { cat: ShopCategory; title: string }[] = [
  { cat: "avatar", title: "Avatar" },
  { cat: "background", title: "Hình nền" },
  { cat: "streak_freeze", title: "Vật phẩm" },
];

export function StoreGrid({ items, owned, coins, freezes, equippedAvatar, equippedBackground }: {
  items: ShopItem[]; owned: string[]; coins: number; freezes: number;
  equippedAvatar: string | null; equippedBackground: string | null;
}) {
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const run = (id: string, fn: () => Promise<{ error?: string }>, success: string) => {
    setBusyId(id);
    start(async () => {
      const r = await fn();
      setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: success });
      setBusyId(null);
    });
  };

  return (
    <div>
      {msg && (
        <p role="status" className={`clay-sm mt-5 p-3 font-semibold ${msg.ok ? "bg-mint-light text-mint" : "bg-coral-light text-coral"}`}>{msg.text}</p>
      )}
      {SECTIONS.map(({ cat, title }) => {
        const list = items.filter((i) => i.category === cat);
        if (!list.length) return null;
        return (
          <section key={cat} className="mt-8">
            <h2 className="text-xl font-extrabold">{title}</h2>
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {list.map((it) => {
                const isOwned = owned.includes(it.id);
                const equipped = it.id === equippedAvatar || it.id === equippedBackground;
                const affordable = coins >= it.price_coins;
                const busy = pending && busyId === it.id;
                const kind = cat === "avatar" ? "avatar" : "background";
                return (
                  <li key={it.id} className="clay flex flex-col items-center bg-white p-5 text-center">
                    <div className="clay-sm grid h-24 w-24 place-items-center text-5xl"
                      style={it.data.css ? { background: it.data.css } : { background: "var(--color-cream)" }} aria-hidden>
                      {it.data.emoji ?? (cat === "background" ? "" : "🎁")}
                    </div>
                    <p className="mt-3 font-extrabold">{it.name_vi}</p>
                    {cat === "streak_freeze" ? (
                      <>
                        <p className="text-sm text-ink-soft">Giữ chuỗi khi lỡ 1 ngày. Đang có {freezes}/3.</p>
                        <button type="button" disabled={busy || !affordable || freezes >= 3}
                          onClick={() => run(it.id, () => buyItem(it.id), "Đã mua thẻ đóng băng chuỗi!")}
                          className="clay-btn mt-3 w-full bg-grape text-white disabled:opacity-50">
                          {busy ? "…" : `🪙 ${it.price_coins}`}
                        </button>
                      </>
                    ) : equipped ? (
                      <button type="button" disabled={busy}
                        onClick={() => run(it.id, () => equipItem(kind, null), "Đã gỡ trang bị.")}
                        className="clay-btn mt-3 w-full bg-mint text-white">✓ Đang dùng</button>
                    ) : isOwned ? (
                      <button type="button" disabled={busy}
                        onClick={() => run(it.id, () => equipItem(kind, it.id), "Đã trang bị!")}
                        className="clay-btn mt-3 w-full bg-sky-light text-ink">{busy ? "…" : "Dùng"}</button>
                    ) : (
                      <button type="button" disabled={busy || !affordable}
                        onClick={() => run(it.id, () => buyItem(it.id), `Đã mua ${it.name_vi}! Bấm "Dùng" để trang bị.`)}
                        className="clay-btn mt-3 w-full bg-grape text-white disabled:opacity-50"
                        aria-label={`Mua ${it.name_vi} giá ${it.price_coins} xu`}>
                        {busy ? "…" : it.price_coins === 0 ? "Nhận miễn phí" : `🪙 ${it.price_coins}`}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
