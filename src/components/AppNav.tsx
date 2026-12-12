"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/home", label: "Trang chủ", icon: "🏠" },
  { href: "/roadmap", label: "Lộ trình", icon: "🗺️" },
  { href: "/review", label: "Ôn tập", icon: "🔁" },
  { href: "/practice", label: "Luyện tập", icon: "🎮" },
  { href: "/grammar", label: "Ngữ pháp", icon: "🧩" },
  { href: "/listening", label: "Luyện nghe", icon: "🎧" },
  { href: "/exam", label: "Thi thử", icon: "📝" },
  { href: "/words", label: "Từ điển", icon: "📖" },
];

export function AppNav() {
  const path = usePathname();
  return (
    <nav aria-label="Điều hướng ứng dụng"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-ink/10 bg-cream pb-[env(safe-area-inset-bottom)] md:static md:pb-0 md:border-0 md:bg-transparent">
      <ul className="mx-auto flex max-w-5xl gap-1 overflow-x-auto overscroll-x-contain px-2 py-2 md:flex-wrap md:gap-3 md:overflow-visible md:px-5">
        {ITEMS.map((it) => {
          const active = path === it.href || path.startsWith(it.href + "/");
          return (
            <li key={it.href} className="shrink-0">
              <Link href={it.href} aria-current={active ? "page" : undefined}
                className={`flex min-h-12 min-w-12 flex-col items-center justify-center rounded-2xl px-2 text-[11px] md:px-3 font-bold md:flex-row md:gap-2 md:text-sm ${
                  active ? "clay-sm bg-grape text-white" : "text-ink-soft hover:text-grape"}`}>
                <span aria-hidden className="text-lg">{it.icon}</span>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
