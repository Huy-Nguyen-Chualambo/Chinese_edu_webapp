import { WordRow } from "@/components/WordRow";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export default async function WordsPage({ searchParams }: { searchParams: Promise<{ q?: string; by?: string; level?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 40);
  const by = sp.by === "radical" ? "radical" : "word";
  const level = Number(sp.level) || 0;

  const supabase = await createClient();
  let query = supabase.from("words").select("*").order("hsk_level").order("pinyin").limit(60);
  if (level >= 1 && level <= 6) query = query.eq("hsk_level", level);
  if (q) {
    // Strip characters that have meaning in PostgREST filter syntax
    const safe = q.replace(/[,()%*\\]/g, "");
    query = by === "radical"
      ? query.eq("radical", safe)
      : query.or(`hanzi.ilike.%${safe}%,pinyin.ilike.%${safe}%,meaning_vi.ilike.%${safe}%,han_viet.ilike.%${safe}%`);
  }
  const { data: words } = await query;

  const user = await getCurrentUser();
  const ids = (words ?? []).map((w) => w.id);
  const { data: progress } = ids.length
    ? await supabase.from("user_word_progress").select("word_id, status").eq("user_id", user!.id).in("word_id", ids)
    : { data: [] };
  const statusOf = new Map((progress ?? []).map((p) => [p.word_id, p.status]));
  const field = "clay-sm min-h-12 bg-white px-4 font-semibold";

  return (
    <div>
      <h1 className="text-3xl font-extrabold">Từ điển</h1>
      <form method="get" className="mt-5 flex flex-wrap gap-3" role="search">
        <label className="sr-only" htmlFor="q">Tìm kiếm</label>
        <input id="q" name="q" defaultValue={q} placeholder="Chữ Hán, pinyin, nghĩa, Hán-Việt hoặc bộ thủ…"
          className={`${field} han min-w-0 flex-1`} />
        <select name="by" defaultValue={by} className={field} aria-label="Tìm theo">
          <option value="word">Theo từ</option>
          <option value="radical">Theo bộ thủ</option>
        </select>
        <select name="level" defaultValue={level || ""} className={field} aria-label="Cấp độ">
          <option value="">Mọi cấp</option>
          {[1, 2, 3, 4, 5, 6].map((l) => <option key={l} value={l}>HSK {l}</option>)}
        </select>
        <button className="clay-btn bg-grape text-white">Tìm</button>
      </form>
      {words?.length ? (
        <ul className="mt-6 grid gap-3">
          {words.map((w) => <WordRow key={w.id} word={w} status={statusOf.get(w.id)} />)}
        </ul>
      ) : (
        <p className="clay mt-6 bg-white p-6 text-ink-soft">Không tìm thấy từ nào.</p>
      )}
    </div>
  );
}
