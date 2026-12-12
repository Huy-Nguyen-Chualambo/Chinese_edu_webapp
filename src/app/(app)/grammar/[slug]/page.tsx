import Link from "next/link";
import { notFound } from "next/navigation";
import { GrammarQuiz } from "@/components/GrammarQuiz";
import { MarkCompletedButton } from "@/components/MarkCompletedButton";
import { SpeakButton } from "@/components/SpeakButton";
import { Meaning, Pinyin } from "@/components/StudyPrefs";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export default async function GrammarLessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("grammar_lessons").select("*").eq("slug", slug).maybeSingle();
  if (!lesson) notFound();

  const user = await getCurrentUser();
  const [{ data: patterns }, { data: questions }, { data: progress }] = await Promise.all([
    supabase.from("grammar_patterns").select("*").eq("lesson_id", lesson.id).order("sort_order"),
    supabase.from("grammar_questions").select("*").eq("lesson_id", lesson.id).order("sort_order"),
    supabase.from("user_grammar_progress").select("*").eq("user_id", user!.id).eq("lesson_id", lesson.id).maybeSingle(),
  ]);
  const patternIds = (patterns ?? []).map((p) => p.id);
  const { data: examples } = patternIds.length
    ? await supabase.from("grammar_examples").select("*").in("pattern_id", patternIds).order("sort_order")
    : { data: [] };

  return (
    <article>
      <Link href={`/grammar?level=${lesson.hsk_level}`} className="font-bold text-grape">← Ngữ pháp HSK {lesson.hsk_level}</Link>

      <header className="clay mt-4 bg-grape-light p-7">
        <p className="text-sm font-extrabold uppercase text-grape">HSK {lesson.hsk_level}</p>
        <h1 className="han mt-1 text-4xl font-bold">{lesson.title_hanzi}</h1>
        <Pinyin className="block text-lg font-semibold text-grape">{lesson.title_pinyin}</Pinyin>
        <p className="mt-1 text-xl font-extrabold">{lesson.title_vi}</p>
        <p className="mt-4">{lesson.summary_vi}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <MarkCompletedButton lessonId={lesson.id} completed={!!progress?.completed_at} />
          {progress && <span className="text-sm font-semibold text-ink-soft">Điểm cao nhất: {progress.best_score}%</span>}
        </div>
      </header>

      <h2 className="mt-10 text-2xl font-extrabold">Cấu trúc</h2>
      <ol className="mt-4 grid gap-5">
        {(patterns ?? []).map((p, idx) => (
          <li key={p.id} className="clay bg-white p-6">
            <p className="text-sm font-bold text-ink-soft">Cấu trúc {idx + 1}</p>
            <p className="clay-sm han mt-2 inline-block bg-sun-light px-4 py-2 text-xl font-bold">{p.formula}</p>
            <p className="mt-3">{p.explanation_vi}</p>
            <ul className="mt-4 grid gap-3">
              {(examples ?? []).filter((e) => e.pattern_id === p.id).map((e) => (
                <li key={e.id} className="flex items-start gap-3 rounded-2xl bg-cream p-3">
                  <SpeakButton text={e.hanzi} />
                  <div>
                    <p className="han text-xl">{e.hanzi}</p>
                    <Pinyin className="block text-grape">{e.pinyin}</Pinyin>
                    <Meaning className="block">{e.vi}</Meaning>
                  </div>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>

      {lesson.common_mistakes.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-extrabold">Lỗi thường gặp</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {lesson.common_mistakes.map((m, k) => (
              <li key={k} className="clay bg-coral-light p-5">
                <p className="han text-lg"><span aria-label="Sai">❌</span> <s>{m.wrong}</s></p>
                <p className="han text-lg font-bold"><span aria-label="Đúng">✅</span> {m.right}</p>
                {m.note && <p className="mt-2 text-sm">{m.note}</p>}
              </li>
            ))}
          </ul>
        </>
      )}

      {lesson.confused_words.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-extrabold">Từ dễ nhầm lẫn</h2>
          <ul className="mt-4 grid gap-4">
            {lesson.confused_words.map((c, k) => (
              <li key={k} className="clay bg-sky-light p-5">
                <p className="han text-2xl font-bold">{c.a} <span className="text-base font-semibold text-ink-soft">vs</span> {c.b}</p>
                <p className="mt-2">{c.note}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="mt-10 text-2xl font-extrabold">Luyện tập</h2>
      <div className="mt-4">
        <GrammarQuiz lessonId={lesson.id} questions={questions ?? []} />
      </div>
    </article>
  );
}
