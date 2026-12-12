import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";
import { normalizePinyin } from "@/lib/text";

const LEVEL_COLORS = ["bg-coral-light", "bg-sun-light", "bg-mint-light", "bg-sky-light", "bg-pink-light", "bg-grape-light"];

export default async function GrammarListPage({ searchParams }: { searchParams: Promise<{ level?: string; q?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 40);
  const level = Number(sp.level) || 0;

  const supabase = await createClient();
  const user = await getCurrentUser();
  const [{ data: lessons }, { data: progress }] = await Promise.all([
    supabase.from("grammar_lessons").select("id, slug, hsk_level, sort_order, title_hanzi, title_pinyin, title_vi")
      .order("hsk_level").order("sort_order"),
    supabase.from("user_grammar_progress").select("lesson_id, best_score, completed_at").eq("user_id", user!.id),
  ]);
  const prog = new Map((progress ?? []).map((p) => [p.lesson_id, p]));

  // Search title (vi), hanzi and pinyin (tones optional). The lesson list is small, so filter here.
  const qLower = q.toLowerCase();
  const qPinyin = normalizePinyin(q);
  const filtered = (lessons ?? []).filter((l) =>
    (!level || l.hsk_level === level) &&
    (!q || l.title_vi.toLowerCase().includes(qLower) || l.title_hanzi.includes(q) ||
      (qPinyin && normalizePinyin(l.title_pinyin).includes(qPinyin))),
  );
  const field = "clay-sm min-h-12 bg-white px-4 font-semibold";

  return (
    <div>
      <h1 className="text-3xl font-extrabold">Ngữ pháp</h1>
      <form method="get" role="search" className="mt-5 flex flex-wrap gap-3">
        <label className="sr-only" htmlFor="q">Tìm bài ngữ pháp</label>
        <input id="q" name="q" defaultValue={q} placeholder="Tìm theo tên, chữ Hán hoặc pinyin…" className={`${field} han min-w-0 flex-1`} />
        <select name="level" defaultValue={level || ""} className={field} aria-label="Cấp độ">
          <option value="">Mọi cấp</option>
          {[1, 2, 3, 4, 5, 6].map((l) => <option key={l} value={l}>HSK {l}</option>)}
        </select>
        <button className="clay-btn bg-grape text-white">Tìm</button>
      </form>

      {!filtered.length ? (
        <p className="clay mt-6 bg-white p-6 text-ink-soft">Không có bài nào phù hợp.</p>
      ) : (
        [1, 2, 3, 4, 5, 6].map((l) => {
          const items = filtered.filter((x) => x.hsk_level === l);
          if (!items.length) return null;
          const done = items.filter((x) => prog.get(x.id)?.completed_at).length;
          return (
            <section key={l} className="mt-8">
              <h2 className="text-xl font-extrabold">HSK {l} <span className="text-base font-semibold text-ink-soft">· {done}/{items.length} hoàn thành</span></h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {items.map((x) => {
                  const p = prog.get(x.id);
                  return (
                    <li key={x.id}>
                      <Link href={`/grammar/${x.slug}`} className={`clay block p-6 ${LEVEL_COLORS[l - 1]}`}>
                        <div className="flex items-start justify-between gap-3">
                          <p className="han text-2xl font-bold">{x.title_hanzi}</p>
                          {p?.completed_at && <span className="clay-sm bg-mint px-3 py-1 text-xs font-bold text-white">✓ Hoàn thành</span>}
                        </div>
                        <p className="font-semibold text-grape">{x.title_pinyin}</p>
                        <p className="mt-1 font-bold">{x.title_vi}</p>
                        {p && <p className="mt-2 text-sm text-ink-soft">Điểm cao nhất: {p.best_score}%</p>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
