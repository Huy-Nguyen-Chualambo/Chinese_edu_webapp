import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const LEVEL_COLORS = ["bg-coral-light", "bg-sun-light", "bg-mint-light", "bg-sky-light", "bg-pink-light", "bg-grape-light"];

export default async function RoadmapPage({ searchParams }: { searchParams: Promise<{ level?: string }> }) {
  const level = Math.min(6, Math.max(1, Number((await searchParams).level) || 1));
  const supabase = await createClient();
  const [{ data: levels }, { data: sets }] = await Promise.all([
    supabase.rpc("level_progress"),
    supabase.rpc("set_progress", { p_level: level }),
  ]);
  const byLevel = new Map((levels ?? []).map((l) => [l.hsk_level, l]));

  return (
    <div>
      <h1 className="text-3xl font-extrabold">Lộ trình từ vựng HSK 3.0</h1>
      <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6" aria-label="Chọn cấp độ">
        {[1, 2, 3, 4, 5, 6].map((l) => {
          const p = byLevel.get(l);
          return (
            <li key={l}>
              <Link href={`/roadmap?level=${l}`} aria-current={l === level ? "page" : undefined}
                className={`clay-sm block p-3 text-center ${l === level ? "bg-grape text-white" : LEVEL_COLORS[l - 1]}`}>
                <span className="block text-lg font-extrabold">HSK {l}</span>
                <span className="text-xs font-semibold">{p ? `${p.mastered}/${p.total} thuộc` : "Chưa có dữ liệu"}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-10 text-xl font-extrabold">Các bộ từ HSK {level}</h2>
      {!sets?.length ? (
        <p className="clay mt-4 bg-white p-6 text-ink-soft">Cấp này chưa có dữ liệu từ vựng. Quản trị viên có thể nạp bằng script import.</p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((s) => {
            const pct = s.total ? Math.round((s.mastered / s.total) * 100) : 0;
            const learnPct = s.total ? Math.round((s.learning / s.total) * 100) : 0;
            return (
              <li key={s.set_id}>
                <Link href={`/roadmap/${s.set_id}`} className={`clay block p-6 ${LEVEL_COLORS[level - 1]}`}>
                  <p className="text-lg font-extrabold">{s.title_vi}</p>
                  <p className="mt-1 text-sm text-ink-soft">{s.total} từ · {s.mastered} đã thuộc · {s.learning} đang học</p>
                  <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-white" role="progressbar"
                    aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Tiến độ ${s.title_vi}`}>
                    <div className="h-full bg-mint" style={{ width: `${pct}%` }} />
                    <div className="h-full bg-sun" style={{ width: `${learnPct}%` }} />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
