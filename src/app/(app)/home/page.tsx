import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

function startOfVnDay() {
  // Midnight in Asia/Ho_Chi_Minh (UTC+7, no DST) as an ISO timestamp
  const now = new Date(Date.now() + 7 * 3600_000);
  now.setUTCHours(0, 0, 0, 0);
  return new Date(now.getTime() - 7 * 3600_000).toISOString();
}

export default async function HomePage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  const uid = user!.id;
  const [{ data: profile }, { data: stats }, { count: dueCount }, { count: todayCount }, { data: levels }, { data: games }] =
    await Promise.all([
      supabase.from("profiles").select("display_name, daily_goal").eq("id", uid).maybeSingle(),
      supabase.from("user_stats").select("*").eq("user_id", uid).maybeSingle(),
      supabase.from("user_word_progress").select("word_id", { count: "exact", head: true })
        .eq("user_id", uid).lte("due_at", new Date().toISOString()),
      supabase.from("user_word_progress").select("word_id", { count: "exact", head: true })
        .eq("user_id", uid).gte("last_reviewed_at", startOfVnDay()),
      supabase.rpc("level_progress"),
      supabase.from("game_sessions").select("id, game, total, correct, xp_earned, finished_at")
        .eq("user_id", uid).order("started_at", { ascending: false }).limit(5),
    ]);

  const goal = profile?.daily_goal ?? 10;
  const today = todayCount ?? 0;
  const goalPct = Math.min(100, Math.round((today / goal) * 100));
  const mastered = (levels ?? []).reduce((s, l) => s + l.mastered, 0);
  const GAME_LABEL: Record<string, string> = {
    flashcard: "Thẻ từ", multiple_choice: "Trắc nghiệm", matching: "Nối từ", type_word: "Gõ từ", listen_type: "Nghe & gõ",
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Chào {profile?.display_name ?? "bạn"} 👋</h1>
        <form action="/auth/signout" method="post">
          <button className="clay-btn bg-white text-ink">Đăng xuất</button>
        </form>
      </div>

      <div className="clay mt-6 bg-grape p-7 text-white">
        <p className="font-bold text-white/90">Cần ôn hôm nay</p>
        <p className="mt-1 text-5xl font-extrabold">{dueCount ?? 0} từ</p>
        <Link href="/review" className="clay-btn mt-5 bg-sun text-ink">Bắt đầu ôn tập</Link>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-3">
        <div className="clay bg-coral-light p-6">
          <p className="font-bold text-coral">Chuỗi ngày</p>
          <p className="text-4xl font-extrabold">🔥 {stats?.streak ?? 0}</p>
          <p className="text-sm text-ink-soft">Dài nhất: {stats?.longest_streak ?? 0} · 🧊 {stats?.streak_freezes ?? 0}</p>
        </div>
        <div className="clay bg-mint-light p-6">
          <p className="font-bold text-mint">Mục tiêu hôm nay</p>
          <p className="text-4xl font-extrabold">{today}/{goal}</p>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100} aria-label="Mục tiêu hôm nay">
            <div className="h-full bg-mint" style={{ width: `${goalPct}%` }} />
          </div>
        </div>
        <div className="clay bg-sun-light p-6">
          <p className="font-bold">Từ đã thuộc</p>
          <p className="text-4xl font-extrabold">📚 {mastered}</p>
          <p className="text-sm text-ink-soft">⭐ {stats?.xp ?? 0} XP · 🪙 {stats?.coins ?? 0} xu</p>
        </div>
      </div>

      <h2 className="mt-10 text-xl font-extrabold">Lượt luyện tập gần đây</h2>
      {games?.length ? (
        <ul className="mt-4 grid gap-3">
          {games.map((g) => (
            <li key={g.id} className="clay-sm flex justify-between bg-white p-4">
              <span className="font-bold">{GAME_LABEL[g.game]}</span>
              <span className="text-ink-soft">{g.correct}/{g.total} đúng · +{g.xp_earned} XP</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-ink-soft">Chưa có. <Link href="/practice" className="font-bold text-grape">Chơi thử một trò →</Link></p>
      )}
    </div>
  );
}
