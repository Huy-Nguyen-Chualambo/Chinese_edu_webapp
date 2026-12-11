-- Loaded by `supabase db reset`. Vocabulary is loaded with scripts/import-content.ts.
-- Starter shop items (self-made, emoji/gradient based — no third-party art)
insert into public.shop_items (slug, category, name_vi, price_coins, data) values
  ('avatar-panda',  'avatar', 'Gấu trúc',   0,   '{"emoji":"🐼"}'),
  ('avatar-fox',    'avatar', 'Cáo nhỏ',    50,  '{"emoji":"🦊"}'),
  ('avatar-tiger',  'avatar', 'Hổ con',     80,  '{"emoji":"🐯"}'),
  ('avatar-dragon', 'avatar', 'Rồng',       200, '{"emoji":"🐲"}'),
  ('bg-sunset',     'background', 'Hoàng hôn', 100, '{"css":"linear-gradient(135deg,#ffe1d2 0%,#fff3c4 100%)"}'),
  ('bg-ocean',      'background', 'Đại dương', 100, '{"css":"linear-gradient(135deg,#dbe8ff 0%,#ccf5ec 100%)"}'),
  ('streak-freeze', 'streak_freeze', 'Thẻ đóng băng chuỗi', 60, '{"emoji":"🧊"}')
on conflict (slug) do nothing;
