import { notFound, redirect } from "next/navigation";
import { ExamRunner } from "@/components/ExamRunner";
import { createClient } from "@/lib/supabase/server";

export default async function ExamAttemptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: attempt } = await supabase.from("exam_attempts").select("*").eq("id", id).maybeSingle();
  if (!attempt) notFound();
  if (attempt.submitted_at) redirect(`/exam/result/${id}`);

  const { data: paper } = await supabase.from("exam_papers").select("*").eq("id", attempt.paper_id).single();
  const { data: questions } = await supabase.rpc("get_exam_questions", { p_paper_id: attempt.paper_id });
  const deadline = new Date(attempt.started_at).getTime() + paper!.time_limit_min * 60_000;

  return <ExamRunner attemptId={id} title={paper!.title_vi} deadline={deadline} questions={questions ?? []} />;
}
