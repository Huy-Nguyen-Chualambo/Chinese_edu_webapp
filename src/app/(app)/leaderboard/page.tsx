import { Avatar } from "@/components/Avatar";
import { createClient } from "@/lib/supabase/server";

const MEDALS = ["🥇", "🥈", "🥉"];

function daysUntilReset() {
  // Weeks start Monday 00:00 Vietnam time (UTC+7)
  const vn = new Date(Date.now() + 7 * 3600_000);
  const dow = vn.getUTCDay(); // 0 = Sunday
  return dow === 0 ? 1 : 8 - dow;
}

export default async function LeaderboardPage() {
  const supabase = await createClient();
  const { data: rows } = await supabase.rpc("get_weekly_leaderboard", { p_limit: 50 });
  const list = rows ?? [];
  const me = list.find((r) => r.is_me);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-extrabold">Bảng xếp hạng tuần</h1>
      <p className="mt-1 text-ink-soft">Xếp theo XP kiếm được trong tuần. Làm mới sau {daysUntilReset()} ngày (thứ Hai, giờ Việt Nam).</p>

      <div className="clay mt-6 bg-grape p-6 text-white">
        {me ? (
          <p className="text-lg font-bold">Bạn đang hạng <span className="text-3xl font-extrabold">#{me.rank}</span> với {me.weekly_xp} XP tuần này</p>
        ) : (
          <p className="text-lg font-bold">Bạn chưa có XP tuần này. Ôn tập hoặc chơi một trò để lên bảng!</p>
        )}
      </div>

      {!list.length ? (
        <p className="clay mt-6 bg-white p-6 text-ink-soft">Tuần này chưa có ai trên bảng xếp hạng.</p>
      ) : (
        <ol className="mt-6 grid gap-3">
          {list.map((r) => (
            <li key={`${r.rank}-${r.display_name}-${r.is_me}`}
              className={`clay-sm flex items-center gap-4 p-4 ${r.is_me ? "bg-sun-light ring-4 ring-sun" : "bg-white"}`}>
              <span className="w-10 text-center text-xl font-extrabold">{MEDALS[r.rank - 1] ?? `#${r.rank}`}</span>
              <Avatar emoji={r.avatar_emoji} url={r.avatar_url} name={r.display_name} />
              <span className="min-w-0 flex-1 truncate font-bold">{r.display_name}{r.is_me && " (bạn)"}</span>
              <span className="font-extrabold text-grape">⭐ {r.weekly_xp}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
