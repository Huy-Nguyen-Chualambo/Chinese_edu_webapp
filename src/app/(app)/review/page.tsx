import Link from "next/link";
import { ReviewQueue } from "@/components/ReviewQueue";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export default async function ReviewPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  const { data: due } = await supabase.from("user_word_progress").select("word_id")
    .eq("user_id", user!.id).lte("due_at", new Date().toISOString())
    .order("due_at").limit(50);
  const ids = (due ?? []).map((d) => d.word_id);

  if (!ids.length) {
    return (
      <div className="clay mx-auto max-w-md bg-white p-8 text-center">
        <p className="text-5xl" aria-hidden>✨</p>
        <h1 className="mt-3 text-2xl font-extrabold">Hôm nay không còn từ cần ôn</h1>
        <p className="mt-2 text-ink-soft">Học thêm từ mới bằng thẻ từ trong Lộ trình, từ sẽ tự vào hàng ôn tập.</p>
        <Link href="/roadmap" className="clay-btn mt-6 bg-grape text-white">Mở lộ trình</Link>
      </div>
    );
  }

  const [{ data: words }, { data: examples }] = await Promise.all([
    supabase.from("words").select("*").in("id", ids),
    supabase.from("example_sentences").select("*").in("word_id", ids).order("sort_order"),
  ]);
  const order = new Map(ids.map((id, i) => [id, i]));
  const sorted = (words ?? []).sort((a, b) => order.get(a.id)! - order.get(b.id)!);

  return (
    <div>
      <h1 className="mb-6 text-center text-3xl font-extrabold">Ôn tập hôm nay</h1>
      <ReviewQueue words={sorted} examples={examples ?? []} />
    </div>
  );
}
