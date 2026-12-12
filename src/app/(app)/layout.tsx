import Link from "next/link";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { Avatar } from "@/components/Avatar";
import { PrefsToggles, StudyPrefsProvider } from "@/components/StudyPrefs";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect("/?login=required");
  const [{ data: stats }, { data: profile }] = await Promise.all([
    supabase.from("user_stats").select("xp, coins, streak").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("display_name, google_avatar_url, avatar_item_id, background_item_id").eq("id", user.id).maybeSingle(),
  ]);
  const equippedIds = [profile?.avatar_item_id, profile?.background_item_id].filter((x): x is string => !!x);
  const { data: equipped } = equippedIds.length
    ? await supabase.from("shop_items").select("id, data").in("id", equippedIds)
    : { data: [] };
  const avatarEmoji = equipped?.find((e) => e.id === profile?.avatar_item_id)?.data.emoji;
  const backgroundCss = equipped?.find((e) => e.id === profile?.background_item_id)?.data.css;

  const chip = "clay-sm flex min-h-10 shrink-0 items-center px-2.5 sm:px-3";
  return (
    <StudyPrefsProvider>
      <div className="min-h-screen pb-28 md:pb-10" style={backgroundCss ? { background: backgroundCss } : undefined}>
        <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-3 pt-4 sm:px-5 sm:pt-5">
          <Link href="/home" className="hidden items-center gap-2 text-lg font-extrabold sm:flex">
            <span className="clay-sm han grid h-10 w-10 place-items-center bg-coral-light text-xl text-coral">汉</span>
            <span className="hidden sm:inline">HànNgữ Vui</span>
          </Link>
          <div className="flex w-full items-center justify-between gap-1.5 text-sm font-bold sm:w-auto sm:justify-end sm:gap-2">
            <span className={`${chip} bg-coral-light`} title="Chuỗi ngày">🔥 {stats?.streak ?? 0}</span>
            <span className={`${chip} hidden bg-grape-light sm:flex`} title="XP">⭐ {stats?.xp ?? 0}</span>
            <Link href="/store" className={`${chip} bg-sun-light`} title="Xu — mở cửa hàng">🪙 {stats?.coins ?? 0}</Link>
            <Link href="/leaderboard" className={`${chip} bg-mint-light`} aria-label="Bảng xếp hạng">🏆</Link>
            <PrefsToggles />
            <Link href="/profile" aria-label="Hồ sơ">
              <Avatar emoji={avatarEmoji} url={profile?.google_avatar_url} name={profile?.display_name ?? ""} size={40} />
            </Link>
          </div>
        </header>
        <div className="mt-4"><AppNav /></div>
        <main className="mx-auto max-w-5xl px-4 py-5 sm:px-5 sm:py-6">{children}</main>
      </div>
    </StudyPrefsProvider>
  );
}
