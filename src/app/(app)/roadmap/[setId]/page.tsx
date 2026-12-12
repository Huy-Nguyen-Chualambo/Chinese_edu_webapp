import Link from "next/link";
import { notFound } from "next/navigation";
import { WordRow } from "@/components/WordRow";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

const GAMES = [
  { game: "flashcard", label: "Thẻ từ", icon: "🃏" },
  { game: "multiple_choice", label: "Trắc nghiệm", icon: "✅" },
  { game: "matching", label: "Nối từ", icon: "🔗" },
  { game: "type_word", label: "Gõ từ", icon: "⌨️" },
  { game: "listen_type", label: "Nghe & gõ", icon: "🎧" },
];

export default async function SetPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const supabase = await createClient();
  const { data: set } = await supabase.from("word_sets").select("*").eq("id", setId).maybeSingle();
  if (!set) notFound();

  const { data: items } = await supabase.from("word_set_items").select("word_id, sort_order").eq("set_id", setId).order("sort_order");
  const ids = (items ?? []).map((i) => i.word_id);
  const user = await getCurrentUser();
  const [{ data: words }, { data: progress }] = await Promise.all([
    supabase.from("words").select("*").in("id", ids),
    supabase.from("user_word_progress").select("word_id, status").eq("user_id", user!.id).in("word_id", ids),
  ]);
  const order = new Map(ids.map((id, i) => [id, i]));
  const sorted = (words ?? []).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  const statusOf = new Map((progress ?? []).map((p) => [p.word_id, p.status]));

  return (
    <div>
      <Link href={`/roadmap?level=${set.hsk_level}`} className="font-bold text-grape">← HSK {set.hsk_level}</Link>
      <h1 className="mt-2 text-3xl font-extrabold">{set.title_vi}</h1>
      <div className="mt-5 flex flex-wrap gap-3">
        {GAMES.map((g) => (
          <Link key={g.game} href={`/practice?game=${g.game}&set=${set.id}&count=20&order=sequential&filter=all&start=1`}
            className="clay-btn bg-white text-ink">
            <span aria-hidden>{g.icon}</span>{g.label}
          </Link>
        ))}
      </div>
      <ul className="mt-6 grid gap-3">
        {sorted.map((w) => <WordRow key={w.id} word={w} status={statusOf.get(w.id)} />)}
      </ul>
    </div>
  );
}
