import Link from "next/link";
import { notFound } from "next/navigation";
import { SpeakButton } from "@/components/SpeakButton";
import { StrokeOrder } from "@/components/StrokeOrder";
import { Meaning, Pinyin } from "@/components/StudyPrefs";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export default async function WordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: word } = await supabase.from("words").select("*").eq("id", id).maybeSingle();
  if (!word) notFound();
  const user = await getCurrentUser();
  const [{ data: examples }, { data: progress }] = await Promise.all([
    supabase.from("example_sentences").select("*").eq("word_id", id).order("sort_order"),
    supabase.from("user_word_progress").select("*").eq("user_id", user!.id).eq("word_id", id).maybeSingle(),
  ]);

  const facts = [
    ["Hán-Việt", word.han_viet], ["Từ loại", word.part_of_speech], ["Bộ thủ", word.radical],
    ["Số nét", word.stroke_count], ["Cấp độ", `HSK ${word.hsk_level}`],
  ].filter(([, v]) => v != null && v !== "");

  return (
    <div>
      <Link href="/words" className="font-bold text-grape">← Từ điển</Link>
      <div className="mt-4 grid gap-6 md:grid-cols-[1fr_auto]">
        <div className="clay bg-white p-8">
          <div className="flex items-center gap-4">
            <p className="han text-7xl font-bold">{word.hanzi}</p>
            <SpeakButton text={word.hanzi} />
          </div>
          <Pinyin className="mt-2 block text-2xl font-semibold text-grape">{word.pinyin}</Pinyin>
          <Meaning className="mt-1 block text-xl">{word.meaning_vi}</Meaning>
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {facts.map(([k, v]) => (
              <div key={k as string} className="clay-sm bg-cream p-3">
                <dt className="text-xs font-bold uppercase text-ink-soft">{k}</dt>
                <dd className={`font-bold ${k === "Bộ thủ" ? "han" : ""}`}>
                  {k === "Bộ thủ" ? <Link className="text-grape underline" href={`/words?by=radical&q=${encodeURIComponent(String(v))}`}>{v}</Link> : v}
                </dd>
              </div>
            ))}
          </dl>
          {progress && (
            <p className="mt-4 text-sm text-ink-soft">
              Ôn {progress.reps} lần liên tiếp · quên {progress.lapses} lần · ôn lại: {new Date(progress.due_at).toLocaleDateString("vi-VN")}
            </p>
          )}
        </div>
        <StrokeOrder text={word.hanzi} />
      </div>

      {!!examples?.length && (
        <>
          <h2 className="mt-8 text-xl font-extrabold">Ví dụ</h2>
          <ul className="mt-3 grid gap-3">
            {examples.map((e) => (
              <li key={e.id} className="clay-sm flex items-start gap-3 bg-white p-4">
                <SpeakButton text={e.hanzi} />
                <div>
                  <p className="han text-xl">{e.hanzi}</p>
                  <Pinyin className="block text-grape">{e.pinyin}</Pinyin>
                  <Meaning className="block">{e.vi}</Meaning>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
