import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export default async function ExamListPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  const [{ data: papers }, { data: attempts }] = await Promise.all([
    supabase.from("exam_papers").select("*").eq("is_published", true).order("hsk_level").order("title_vi"),
    supabase.from("exam_attempts").select("paper_id, score, passed").eq("user_id", user!.id).not("submitted_at", "is", null),
  ]);

  return (
    <div>
      <h1 className="text-3xl font-extrabold">Thi thử</h1>
      <p className="mt-2 text-ink-soft">Đề thi thử theo cấp HSK, có tính giờ, tự nộp khi hết giờ và xem lại câu sai.</p>
      {!papers?.length && <p className="clay mt-6 bg-white p-6 text-ink-soft">Chưa có đề thi nào.</p>}
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {(papers ?? []).map((p) => {
          const mine = (attempts ?? []).filter((a) => a.paper_id === p.id);
          const best = mine.length ? Math.max(...mine.map((a) => a.score ?? 0)) : null;
          return (
            <li key={p.id}>
              <Link href={`/exam/${p.slug}`} className="clay block bg-white p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className="clay-sm bg-grape-light px-3 py-1 text-sm font-extrabold text-grape">HSK {p.hsk_level}</span>
                  {mine.some((a) => a.passed) && <span className="clay-sm bg-mint px-3 py-1 text-xs font-bold text-white">✓ Đã đạt</span>}
                </div>
                <p className="mt-3 text-xl font-extrabold">{p.title_vi}</p>
                <p className="mt-1 text-sm text-ink-soft">⏱ {p.time_limit_min} phút · Đạt: {p.pass_score}/{p.max_score}</p>
                <p className="mt-2 text-sm font-semibold">{mine.length ? `${mine.length} lần thi · cao nhất ${best}/${p.max_score}` : "Chưa thi"}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
