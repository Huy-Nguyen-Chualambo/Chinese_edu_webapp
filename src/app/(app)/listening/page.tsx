import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const LEVEL_COLORS = ["bg-coral-light", "bg-sun-light", "bg-mint-light", "bg-sky-light", "bg-pink-light", "bg-grape-light"];

export default async function ListeningListPage() {
  const supabase = await createClient();
  const { data: lessons } = await supabase.from("listening_lessons").select("*").order("hsk_level").order("sort_order");

  return (
    <div>
      <h1 className="text-3xl font-extrabold">Luyện nghe</h1>
      <p className="mt-2 text-ink-soft">Nghe từng câu, chỉnh tốc độ, lặp lại và luyện nghe chép chính tả.</p>
      {!lessons?.length && <p className="clay mt-6 bg-white p-6 text-ink-soft">Chưa có bài nghe nào.</p>}
      {[1, 2, 3, 4, 5, 6].map((l) => {
        const items = (lessons ?? []).filter((x) => x.hsk_level === l);
        if (!items.length) return null;
        return (
          <section key={l} className="mt-8">
            <h2 className="text-xl font-extrabold">HSK {l}</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {items.map((x) => (
                <li key={x.id}>
                  <Link href={`/listening/${x.slug}`} className={`clay flex items-center gap-4 p-6 ${LEVEL_COLORS[l - 1]}`}>
                    <span className="clay-sm grid h-14 w-14 shrink-0 place-items-center bg-white text-2xl" aria-hidden>🎧</span>
                    <span>
                      <span className="block text-lg font-extrabold">{x.title_vi}</span>
                      {x.title_hanzi && <span className="han block text-ink-soft">{x.title_hanzi}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
