import Link from "next/link";
import { notFound } from "next/navigation";
import { startExam } from "@/app/(app)/actions";
import { VoiceWarning } from "@/components/VoiceWarning";
import { SECTION_LABEL, SECTIONS } from "@/lib/exam";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export default async function ExamIntroPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: paper } = await supabase.from("exam_papers").select("*").eq("slug", slug).eq("is_published", true).maybeSingle();
  if (!paper) notFound();
  const user = await getCurrentUser();
  const [{ data: questions }, { data: attempts }] = await Promise.all([
    supabase.rpc("get_exam_questions", { p_paper_id: paper.id }),
    supabase.from("exam_attempts").select("*").eq("user_id", user!.id).eq("paper_id", paper.id).order("started_at", { ascending: false }),
  ]);
  const inProgress = (attempts ?? []).find((a) =>
    !a.submitted_at && new Date(a.started_at).getTime() + paper.time_limit_min * 60_000 > Date.now());

  return (
    <div>
      <Link href="/exam" className="font-bold text-grape">← Thi thử</Link>
      <div className="clay mt-4 bg-grape-light p-7">
        <p className="text-sm font-extrabold uppercase text-grape">HSK {paper.hsk_level}</p>
        <h1 className="text-3xl font-extrabold">{paper.title_vi}</h1>
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SECTIONS.map((s) => {
            const n = (questions ?? []).filter((q) => q.section === s).length;
            return n ? (
              <div key={s} className="clay-sm bg-white p-3"><dt className="text-sm font-bold">{SECTION_LABEL[s]}</dt><dd className="text-2xl font-extrabold">{n} câu</dd></div>
            ) : null;
          })}
          <div className="clay-sm bg-white p-3"><dt className="text-sm font-bold">⏱ Thời gian</dt><dd className="text-2xl font-extrabold">{paper.time_limit_min} phút</dd></div>
        </dl>
        <p className="mt-4">Điểm đạt: <b>{paper.pass_score}/{paper.max_score}</b>. Mỗi câu nghe được phát tối đa 2 lần. Hết giờ bài sẽ tự nộp.</p>
        {(questions ?? []).some((q) => q.section === "listening") && <VoiceWarning className="mt-4" />}
        <form action={startExam} className="mt-6">
          <input type="hidden" name="paperId" value={paper.id} />
          <button className="clay-btn bg-grape text-white">{inProgress ? "Tiếp tục bài đang làm" : "Bắt đầu làm bài"}</button>
        </form>
      </div>

      <h2 className="mt-10 text-xl font-extrabold">Lịch sử làm bài</h2>
      {(attempts ?? []).filter((a) => a.submitted_at).length ? (
        <ul className="mt-4 grid gap-3">
          {(attempts ?? []).filter((a) => a.submitted_at).map((a) => (
            <li key={a.id}>
              <Link href={`/exam/result/${a.id}`} className="clay-sm flex flex-wrap items-center justify-between gap-2 bg-white p-4">
                <span className="font-semibold">{new Date(a.submitted_at!).toLocaleString("vi-VN")}</span>
                <span className="flex items-center gap-2">
                  {a.auto_submitted && <span className="text-xs text-ink-soft">tự nộp</span>}
                  <span className="font-extrabold">{a.score}/{paper.max_score}</span>
                  <span className={`clay-sm px-3 py-1 text-xs font-bold ${a.passed ? "bg-mint text-white" : "bg-coral-light text-coral"}`}>{a.passed ? "Đạt" : "Chưa đạt"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-ink-soft">Chưa có lần thi nào.</p>}
    </div>
  );
}
