import Link from "next/link";
import { notFound } from "next/navigation";
import { ListeningPlayer } from "@/components/ListeningPlayer";
import { createClient } from "@/lib/supabase/server";

export default async function ListeningLessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("listening_lessons").select("*").eq("slug", slug).maybeSingle();
  if (!lesson) notFound();
  const { data: lines } = await supabase.from("listening_lines").select("*").eq("lesson_id", lesson.id).order("sort_order");

  return (
    <div>
      <Link href="/listening" className="font-bold text-grape">← Luyện nghe</Link>
      <h1 className="mt-2 text-3xl font-extrabold">{lesson.title_vi}</h1>
      {lesson.title_hanzi && <p className="han text-xl text-ink-soft">{lesson.title_hanzi}</p>}
      <div className="mt-6"><ListeningPlayer lines={lines ?? []} /></div>
    </div>
  );
}
