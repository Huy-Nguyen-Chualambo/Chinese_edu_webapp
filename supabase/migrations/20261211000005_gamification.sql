-- =====================================================================
-- Phase 5: shop, equipped cosmetics, streak freeze, weekly leaderboard.
-- =====================================================================

alter table public.profiles
  add column background_item_id uuid references public.shop_items(id) on delete set null;

-- Backgrounds carry a CSS value in data.css (Tailwind classes from the DB would not be compiled)
update public.shop_items set data = '{"css":"linear-gradient(135deg,#ffe1d2 0%,#fff3c4 100%)"}' where slug = 'bg-sunset';
update public.shop_items set data = '{"css":"linear-gradient(135deg,#dbe8ff 0%,#ccf5ec 100%)"}' where slug = 'bg-ocean';
insert into public.shop_items (slug, category, name_vi, price_coins, data) values
  ('bg-sakura', 'background', 'Hoa anh đào', 150, '{"css":"linear-gradient(135deg,#ffdcec 0%,#e9ddff 100%)"}'),
  ('avatar-cat', 'avatar', 'Mèo may mắn', 120, '{"emoji":"🐱"}'),
  ('avatar-rabbit', 'avatar', 'Thỏ ngọc', 150, '{"emoji":"🐰"}')
on conflict (slug) do nothing;

-- Only owned items can be equipped
create or replace function public.check_equipped_items()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.avatar_item_id is not null and new.avatar_item_id is distinct from old.avatar_item_id and not exists (
       select 1 from public.user_inventory i join public.shop_items s on s.id = i.item_id
        where i.user_id = new.id and i.item_id = new.avatar_item_id and s.category = 'avatar') then
    raise exception 'avatar not owned';
  end if;
  if new.background_item_id is not null and new.background_item_id is distinct from old.background_item_id and not exists (
       select 1 from public.user_inventory i join public.shop_items s on s.id = i.item_id
        where i.user_id = new.id and i.item_id = new.background_item_id and s.category = 'background') then
    raise exception 'background not owned';
  end if;
  return new;
end;
$$;
create trigger profiles_check_equipped before update on public.profiles
  for each row execute function public.check_equipped_items();

-- Buy an item with coins. Avatars/backgrounds are owned once;
-- streak freeze cards are consumable, at most 3 held at a time.
create or replace function public.buy_item(p_item_id uuid)
returns public.user_stats
language plpgsql security definer set search_path = public as $$
declare
  item public.shop_items;
  s public.user_stats;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into item from public.shop_items where id = p_item_id and is_active;
  if not found then raise exception 'item not found'; end if;

  insert into public.user_stats (user_id) values (auth.uid()) on conflict do nothing;
  select * into s from public.user_stats where user_id = auth.uid() for update;

  if s.coins < item.price_coins then raise exception 'not enough coins'; end if;

  if item.category = 'streak_freeze' then
    if s.streak_freezes >= 3 then raise exception 'max streak freezes'; end if;
    update public.user_stats set coins = coins - item.price_coins, streak_freezes = streak_freezes + 1
     where user_id = auth.uid() returning * into s;
  else
    if exists (select 1 from public.user_inventory where user_id = auth.uid() and item_id = item.id) then
      raise exception 'already owned';
    end if;
    insert into public.user_inventory (user_id, item_id) values (auth.uid(), item.id);
    update public.user_stats set coins = coins - item.price_coins
     where user_id = auth.uid() returning * into s;
  end if;
  return s;
end;
$$;
grant execute on function public.buy_item(uuid) to authenticated;

-- Weekly leaderboard (Monday-start week in Vietnam time). Exposes only
-- display name, avatar emoji and weekly XP.
drop view if exists public.weekly_leaderboard;
create or replace function public.get_weekly_leaderboard(p_limit int default 50)
returns table (rank bigint, display_name text, avatar_emoji text, avatar_url text, weekly_xp int, is_me boolean)
language sql stable security definer set search_path = public as $$
  with ranked as (
    select rank() over (order by s.weekly_xp desc) as rank,
           p.display_name, a.data->>'emoji' as avatar_emoji,
           -- Google photos are shown only to their owner
           case when p.id = auth.uid() then p.google_avatar_url end as avatar_url,
           s.weekly_xp, p.id = auth.uid() as is_me
    from public.user_stats s
    join public.profiles p on p.id = s.user_id
    left join public.shop_items a on a.id = p.avatar_item_id
    where s.week_start = date_trunc('week', public.vn_today())::date and s.weekly_xp > 0
  )
  select * from ranked
  where auth.uid() is not null and (rank <= least(greatest(p_limit, 1), 100) or is_me)
  order by rank, display_name;
$$;
grant execute on function public.get_weekly_leaderboard(int) to authenticated;

-- Keep display names reasonable (shown publicly on the leaderboard)
update public.profiles set display_name = coalesce(nullif(left(btrim(display_name), 40), ''), 'Học viên');
alter table public.profiles
  add constraint profiles_display_name_len check (char_length(btrim(display_name)) between 1 and 40);

-- New users: Google names longer than 40 chars are trimmed to fit the constraint
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, google_avatar_url)
  values (
    new.id,
    coalesce(nullif(left(btrim(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '')), 40), ''), 'Học viên'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  insert into public.user_stats (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
