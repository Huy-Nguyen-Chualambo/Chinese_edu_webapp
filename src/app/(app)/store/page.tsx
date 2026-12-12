import { StoreGrid } from "@/components/StoreGrid";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export default async function StorePage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  const uid = user!.id;
  const [{ data: items }, { data: inventory }, { data: stats }, { data: profile }] = await Promise.all([
    supabase.from("shop_items").select("*").eq("is_active", true).order("category").order("price_coins"),
    supabase.from("user_inventory").select("item_id").eq("user_id", uid),
    supabase.from("user_stats").select("coins, streak_freezes").eq("user_id", uid).maybeSingle(),
    supabase.from("profiles").select("avatar_item_id, background_item_id").eq("id", uid).maybeSingle(),
  ]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Cửa hàng</h1>
          <p className="mt-1 text-ink-soft">Dùng xu kiếm được khi học để đổi avatar, hình nền và thẻ đóng băng chuỗi.</p>
        </div>
        <p className="clay-sm bg-sun-light px-5 py-3 text-xl font-extrabold">🪙 {stats?.coins ?? 0} xu</p>
      </div>
      <StoreGrid
        items={items ?? []}
        owned={(inventory ?? []).map((i) => i.item_id)}
        coins={stats?.coins ?? 0}
        freezes={stats?.streak_freezes ?? 0}
        equippedAvatar={profile?.avatar_item_id ?? null}
        equippedBackground={profile?.background_item_id ?? null}
      />
    </div>
  );
}
