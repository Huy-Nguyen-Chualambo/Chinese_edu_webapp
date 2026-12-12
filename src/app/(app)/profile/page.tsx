import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { ProfileForm } from "@/components/ProfileForm";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export default async function ProfilePage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  const uid = user!.id;
  const [{ data: profile }, { data: stats }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", uid).single(),
    supabase.from("user_stats").select("*").eq("user_id", uid).maybeSingle(),
  ]);
  const { data: avatar } = profile?.avatar_item_id
    ? await supabase.from("shop_items").select("data").eq("id", profile.avatar_item_id).maybeSingle()
    : { data: null };

  return (
    <div className="mx-auto max-w-xl">
      <div className="flex items-center gap-4">
        <Avatar emoji={avatar?.data.emoji} url={profile?.google_avatar_url} name={profile?.display_name ?? ""} size={72} />
        <div>
          <h1 className="text-3xl font-extrabold">{profile?.display_name}</h1>
          <p className="text-sm text-ink-soft">{user!.email}</p>
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["⭐ XP", stats?.xp ?? 0], ["🪙 Xu", stats?.coins ?? 0],
          ["🔥 Chuỗi dài nhất", stats?.longest_streak ?? 0], ["🧊 Thẻ đóng băng", stats?.streak_freezes ?? 0],
        ].map(([k, v]) => (
          <div key={k as string} className="clay-sm bg-white p-3 text-center">
            <dt className="text-xs font-bold text-ink-soft">{k}</dt><dd className="text-2xl font-extrabold">{v}</dd>
          </div>
        ))}
      </dl>
      <Link href="/store" className="clay-btn mt-5 bg-sun text-ink">🛍️ Đổi avatar & hình nền</Link>
      <h2 className="mt-8 mb-3 text-xl font-extrabold">Cài đặt</h2>
      <ProfileForm displayName={profile?.display_name ?? ""} dailyGoal={profile?.daily_goal ?? 10} targetLevel={profile?.target_level ?? 1} />
      <form action="/auth/signout" method="post" className="mt-6">
        <button className="clay-btn w-full bg-white text-ink">Đăng xuất</button>
      </form>
    </div>
  );
}
