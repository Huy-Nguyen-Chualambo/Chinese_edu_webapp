import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SpeakButton } from "@/components/SpeakButton";
import { SECTION_LABEL, SECTIONS } from "@/lib/exam";
import { createClient } from "@/lib/supabase/server";

export default async function ExamResultPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ all?: string }>;
}) {
  const { id } = await params;
  const showAll = (await searchParams).all === "1";
  const supabase = await createClient();
  const { data: attempt } = await supabase.from("exam_attempts").select("*").eq("id", id).maybeSingle();
  if (!attempt) notFound();
  if (!attempt.submitted_at) redirect(`/exam/attempt/${id}`);
  const [{ data: paper }, { data: rows }] = await Promise.all([
    supabase.from("exam_papers").select("*").eq("id", attempt.paper_id).single(),
    supabase.rpc("get_exam_review", { p_attempt_id: id }),
  ]);
  const review = rows ?? [];
  const shown = showAll ? review : review.filter((r) => !r.is_correct);

  return (
    <div>
      <Link href={`/exam/${paper!.slug}`} className="font-bold text-grape">← {paper!.title_vi}</Link>
      <div className={`clay mt-4 p-8 text-center ${attempt.passed ? "bg-mint-light" : "bg-coral-light"}`}>
        <p className="text-5xl" aria-hidden>{attempt.passed ? "🏆" : "💪"}</p>
        <p className="mt-2 text-4xl font-extrabold">{attempt.score}/{paper!.max_score}</p>
        <p className="mt-1 text-lg font-bold">{attempt.passed ? "Đạt! Chúc mừng bạn." : `Chưa đạt (cần ${paper!.pass_score}). Cố lên!`}</p>
        {attempt.auto_submitted && <p className="mt-1 text-sm">Bài được tự động nộp khi hết giờ.</p>}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {SECTIONS.map((s) => {
            const qs = review.filter((r) => r.section === s);
            if (!qs.length) return null;
            const got = qs.filter((r) => r.is_correct).reduce((t, r) => t + r.points, 0);
            const max = qs.reduce((t, r) => t + r.points, 0);
            return <div key={s} className="clay-sm bg-white p-3"><p className="font-bold">{SECTION_LABEL[s]}</p><p className="text-2xl font-extrabold">{got}/{max}</p></div>;
          })}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold">{showAll ? "Tất cả câu hỏi" : "Câu sai"}</h2>
        <Link href={showAll ? `/exam/result/${id}` : `/exam/result/${id}?all=1`} className="clay-btn bg-white text-ink">{showAll ? "Chỉ xem câu sai" : "Xem tất cả"}</Link>
      </div>
      {!shown.length && <p className="clay mt-4 bg-white p-6">Không có câu sai nào. Tuyệt vời! 🎉</p>}
      <ol className="mt-4 grid gap-4">
        {shown.map((r) => (
          <li key={r.question_id} className={`clay p-6 ${r.is_correct ? "bg-white" : "bg-coral-light/60"}`}>
            <p className="text-sm font-bold text-ink-soft">Câu {review.indexOf(r) + 1} · {SECTION_LABEL[r.section]} · {r.points} điểm</p>
            <p className="han mt-1 text-xl font-semibold">{r.prompt}</p>
            {r.tts_text && (
              <div className="mt-2 flex items-center gap-3">
                <SpeakButton text={r.tts_text} />
                <p className="han text-lg">{r.tts_text}</p>
              </div>
            )}
            <p className="mt-3">Bạn chọn: <span className={`han font-bold ${r.is_correct ? "text-mint" : "text-coral"}`}>{r.given || "(bỏ trống)"}</span></p>
            {!r.is_correct && <p>Đáp án: <span className="han font-bold text-mint">{r.answer.split("|")[0]}</span></p>}
            {r.explanation_vi && <p className="mt-2 text-sm text-ink-soft">{r.explanation_vi}</p>}
          </li>
        ))}
      </ol>
      <div className="mt-8 flex justify-center">
        <Link href={`/exam/${paper!.slug}`} className="clay-btn bg-grape text-white">Thi lại</Link>
      </div>
    </div>
  );
}
