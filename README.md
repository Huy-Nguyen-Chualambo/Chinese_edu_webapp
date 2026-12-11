# HànNgữ Vui — Học tiếng Trung HSK 3.0 cho người Việt

Next.js (App Router) + TypeScript + Tailwind v4 + Supabase (Postgres, Auth, RLS).
Mục tiêu: chữ giản thể, **HSK 3.0 cấp 1–6** (từ vựng tích lũy 300 / 500 / 1000 / 2000 / 3600 / 5400).

## Trạng thái — Phase 1 ✅
- Landing page claymorphism (hero, lộ trình HSK 1–6, demo tiến độ, cảm nhận *mẫu*, CTA, footer)
- Đăng nhập Google (Supabase Auth, chỉ OAuth) + trigger tạo `profiles` / `user_stats`
- Toàn bộ schema + RLS (`supabase/migrations`)
- Script import từ vựng (JSON/CSV) + 30 từ HSK 1 mẫu, shop items mẫu

## Phase 2 ✅ — Từ vựng, SRS, trò chơi
- `/roadmap`: HSK 1–6, các bộ ~20 từ, thanh tiến độ (đã thuộc / đang học) mỗi bộ
- `/review`: hàng "Cần ôn hôm nay", nút **Quên / Thuộc** (SM-2 rút gọn, hàm `review_word`)
- `/practice`: 5 trò chơi — Thẻ từ (+5), Trắc nghiệm (+10), Nối từ–nghĩa/pinyin (+10), Gõ từ (+10), Nghe & gõ (+15).
  Cài đặt: bộ từ, lọc (tất cả/chưa thuộc/đã thuộc), thứ tự, số câu (10/20/50/100). Lịch sử lưu ở `game_sessions`.
- `/words`: tìm theo từ / pinyin / nghĩa / Hán-Việt hoặc theo bộ thủ; trang chi tiết có hoạt ảnh thứ tự nét (Hanzi Writer)
- Nút bật/tắt Pinyin và Nghĩa ở thanh trên (lưu trong trình duyệt); phát âm bằng SpeechSynthesis `zh-CN`

**SRS (SM-2 rút gọn):** Thuộc → khoảng 1 ngày, rồi 3 ngày, rồi `interval × ease` (ease +0.1, tối đa 3.0);
≥ 21 ngày = *đã thuộc*. Quên → ease −0.2 (tối thiểu 1.3), lapses +1, ôn lại sau 10 phút. Mỗi lượt ôn +1 XP.
Thẻ từ trong trò chơi cũng cập nhật SRS.

**Phần thưởng:** tính theo lượt chơi hoàn thành (≥ 5 câu): đúng ≥ 50% nhận đủ XP và xu như trên, dưới 50% nhận một nửa.
Tối đa 40 lượt có thưởng/ngày. Chuỗi ngày tính theo giờ Việt Nam; lỡ đúng 1 ngày sẽ tự dùng thẻ đóng băng nếu có.
`user_word_progress`, `game_sessions`, `user_stats` chỉ ghi được qua các hàm `security definer`; client chỉ đọc.

Lưu ý: điểm trò chơi vẫn do trình duyệt báo về, nên giới hạn/ngày là lớp chống gian lận chính.
Hanzi Writer tải dữ liệu nét chữ từ jsDelivr khi xem trang chi tiết.

## Phase 3 ✅ — Ngữ pháp
- `/grammar`: danh sách bài theo cấp HSK, tìm theo tên tiếng Việt, chữ Hán hoặc pinyin (có/không dấu), hiển thị bài đã hoàn thành và điểm cao nhất
- `/grammar/[slug]`: tiêu đề (Hán + pinyin + Việt), tóm tắt, 2–5 cấu trúc (công thức, giải thích, ví dụ có phát âm),
  lỗi thường gặp, từ dễ nhầm, bài luyện ~15 câu (chọn đáp án / điền chỗ trống / sắp xếp câu), nút "Đánh dấu đã học"
- Chấm điểm trên server (`submit_grammar_quiz`): bỏ qua khoảng trắng và dấu câu, `answer` có thể chứa nhiều đáp án cách nhau bằng `|`.
  Đạt ≥ 70% → hoàn thành; lần hoàn thành đầu tiên +20 XP, +20 xu. "Đánh dấu đã học" không có thưởng.
- 18 bài ngữ pháp HSK 1 tự viết (phủ đủ 70 mục ngữ pháp HSK 3.0 cấp 1, 270 câu luyện tập)
- 18 bài ngữ pháp HSK 2 tự viết (`supabase/seed/grammar_hsk2.json`, phủ đủ 78 mục ngữ pháp HSK 3.0 cấp 2, 270 câu luyện tập; chỉ dùng từ HSK 1–2)
- 20 bài ngữ pháp HSK 3 tự viết (`supabase/seed/grammar_hsk3.json`, phủ 96 mục ngữ pháp HSK 3.0 cấp 3, 300 câu luyện tập; chỉ dùng từ HSK 1–3)
- 20 bài ngữ pháp HSK 4 tự viết (`supabase/seed/grammar_hsk4.json`, phủ 95 mục ngữ pháp HSK 3.0 cấp 4, 300 câu luyện tập; chỉ dùng từ HSK 1–4)
- 17 bài ngữ pháp HSK 5 tự viết (`supabase/seed/grammar_hsk5.json`, phủ 70 mục ngữ pháp HSK 3.0 cấp 5, 255 câu luyện tập; chỉ dùng từ HSK 1–5)
- 9 bài ngữ pháp HSK 6 tự viết (`supabase/seed/grammar_hsk6.json`, phủ 50 mục ngữ pháp HSK 3.0 cấp 6, 135 câu luyện tập; chỉ dùng từ HSK 1–6)

Nạp và kiểm tra bài ngữ pháp:

```bash
npm run validate -- --level 1
npm run import -- --type grammar --file supabase/seed/grammar_hsk1.json
```

## Phase 4 ✅ — Luyện nghe & thi thử
- `/listening`: bài nghe theo cấp. Trang bài: lời thoại từng câu (Hán / pinyin / Việt, theo nút bật-tắt),
  bấm câu để nghe, phát cả bài, tốc độ 0.5x–2x, lặp 1 câu hoặc cả bài.
  Chế độ **Nghe chép**: nghe → gõ chữ Hán (hoặc pinyin), gợi ý (pinyin rồi lộ dần từng chữ), kiểm tra với tô màu từng chữ.
  Âm thanh hiện dùng SpeechSynthesis; cột `audio_url`, `start_ms`, `end_ms` để sẵn cho file audio thật.
- `/exam`: đề thi theo cấp → trang giới thiệu (số câu mỗi phần, thời gian, điểm đạt, lịch sử) → làm bài
  (đồng hồ, chia phần Nghe/Đọc/Viết, mỗi câu nghe phát tối đa 2 lần, đáp án lưu tạm trong trình duyệt, tự nộp khi hết giờ)
  → trang kết quả (điểm từng phần, xem lại câu sai hoặc tất cả, đáp án và giải thích).
- Bảo mật: client **không** đọc được `exam_questions`; câu hỏi được trả qua `get_exam_questions` (không có đáp án),
  chấm điểm trên server (`submit_exam`), đáp án chỉ xem được sau khi nộp (`get_exam_review`).
  Nộp muộn hơn giới hạn + 2 phút vẫn được chấm nhưng đánh dấu "tự nộp". Lần đầu đạt một đề: +30 XP, +30 xu.
- Dữ liệu mẫu: 2 bài nghe HSK 1 (chào hỏi, gia đình) và 1 đề thi thử mini HSK 1 (12 câu, 15 phút, đạt 60/100) — tự viết.
- HSK 2: 2 bài nghe (hỏi đường, kể chuyện chủ nhật) và 1 đề thi thử mini (14 câu, 20 phút, đạt 60/100) — tự viết.
- HSK 3: 2 bài nghe (xin nghỉ ốm, chuyển nhà) và 1 đề thi thử mini (14 câu, 25 phút, đạt 60/100) — tự viết.
- HSK 4: 2 bài nghe (phỏng vấn xin việc, du lịch một mình) và 1 đề thi thử mini (14 câu, 30 phút, đạt 60/100) — tự viết.
- HSK 5: 2 bài nghe (đi xem nhà thuê, thói quen đọc sách) và 1 đề thi thử mini (14 câu, 35 phút, đạt 60/100) — tự viết.
- HSK 6: 2 bài nghe (làm việc từ xa, bảo tồn di sản) và 1 đề thi thử mini (14 câu, 40 phút, đạt 60/100) — tự viết.

```bash
npm run import -- --type listening --file supabase/seed/listening_hsk1.json
npm run import -- --type exam --file supabase/seed/exam_hsk1_mini.json
```

Lưu ý: import lại một đề sẽ thay toàn bộ câu hỏi và xóa câu trả lời của các lần thi cũ trên đề đó (điểm tổng vẫn giữ).

## Phase 5 ✅ — Gamification & cửa hàng
- `/store`: mua avatar, hình nền bằng xu; "Dùng" để trang bị, bấm lại để gỡ. Thẻ đóng băng chuỗi (giữ tối đa 3) tự dùng khi lỡ đúng 1 ngày.
- `/leaderboard`: bảng XP tuần (tuần bắt đầu thứ Hai 00:00 giờ Việt Nam), top 50 + hạng của bạn.
  Chỉ hiện tên hiển thị, avatar emoji và XP tuần; ảnh Google chỉ hiện cho chính chủ.
- `/profile`: đổi tên hiển thị (1–40 ký tự), mục tiêu mỗi ngày, cấp độ mục tiêu; xem thống kê; đăng xuất.
- Thanh trên: avatar (→ hồ sơ), xu (→ cửa hàng), 🏆 (→ bảng xếp hạng). Hình nền đã trang bị áp dụng cho toàn khu vực học.
- Bảo mật: mua hàng qua `buy_item` (kiểm tra đủ xu, chưa sở hữu); trigger chặn trang bị vật phẩm chưa mua;
  người dùng không tự sửa được xu/XP, quyền admin hay tên rỗng.

### Tổng hợp phần thưởng
| Hoạt động | XP | Xu |
|---|---|---|
| Ôn 1 thẻ SRS | +1 | 0 |
| Hoàn thành lượt chơi (≥ 5 câu, ≥ 50% đúng; dưới 50% nhận một nửa; tối đa 40 lượt/ngày) | 5 / 10 / 10 / 10 / 15 | bằng XP |
| Hoàn thành bài ngữ pháp lần đầu (≥ 70%) | +20 | +20 |
| Đạt đề thi thử lần đầu | +30 | +30 |
| Luyện nghe | 0 (tính chuỗi ngày) | 0 |

## Kiểm thử
Đã chạy thử toàn bộ luồng trên trình duyệt với Supabase local (trừ bước đăng nhập Google thật):
lộ trình, thẻ từ → SRS, trắc nghiệm, nối từ, gõ từ, ngữ pháp (15 câu), nghe chép, đề thi (lưu tạm, nộp, xem lại),
cửa hàng, bảng xếp hạng, hồ sơ, từ điển + thứ tự nét, giao diện mobile.

Các hàm SQL (SRS, phần thưởng, chuỗi ngày, chấm ngữ pháp/đề thi, cửa hàng, bảng xếp hạng) và RLS đã được chạy thử
trên Postgres 16 với schema `auth` giả lập. Chưa có bộ test tự động trong repo.

## Cài đặt

```bash
npm install
cp .env.example .env.local   # rồi điền giá trị
npm run dev
```

| Biến | Mô tả |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` khi dev, domain thật khi deploy |
| `SUPABASE_SERVICE_ROLE_KEY` | **chỉ** dùng cho script import, không bao giờ đưa ra client |

### Chạy với Supabase local (không cần dự án cloud)

Cần Docker. `supabase/config.jsonc` đã cấu hình sẵn `site_url` và redirect cho `localhost:3000`.

```bash
npx supabase start                 # chạy Postgres/Auth/REST local, áp dụng migrations + seed.sql
npx supabase status -o env         # lấy API URL, ANON_KEY, SERVICE_ROLE_KEY cho .env.local
```

Đăng nhập Google ở local cần thêm client ID/secret vào mục `auth.external.google` trong `supabase/config.jsonc`
(redirect URI trên Google: `http://127.0.0.1:54321/auth/v1/callback`).

**Lưu ý giọng đọc:** âm thanh dùng SpeechSynthesis của trình duyệt. Nếu máy không có giọng tiếng Trung
(thường gặp trên Linux), các trang nghe/đề thi sẽ hiện cảnh báo và không phát được âm.

## Google OAuth

1. Google Cloud Console → *APIs & Services* → *OAuth consent screen*: tạo màn hình đồng ý (External), thêm scope `email`, `profile`, `openid`.
2. *Credentials* → *Create credentials* → *OAuth client ID* → loại **Web application**.
   - **Authorized JavaScript origins**: `http://localhost:3000` và domain production.
   - **Authorized redirect URIs**: `https://<PROJECT-REF>.supabase.co/auth/v1/callback`
     (local Supabase CLI: `http://127.0.0.1:54321/auth/v1/callback`).
3. Supabase Dashboard → *Authentication* → *Providers* → **Google**: bật, dán Client ID + Client Secret.
4. Supabase → *Authentication* → *URL Configuration*:
   - **Site URL**: `http://localhost:3000` (hoặc domain production)
   - **Redirect URLs**: `http://localhost:3000/auth/callback`, `https://<domain>/auth/callback`
5. Tắt provider Email (*Providers → Email → disable*) vì app chỉ dùng Google.

Luồng: nút "Đăng nhập bằng Google" (server action) → Google → Supabase → `/auth/callback` đổi code lấy session → `/home`.

## Database: migration + seed

Dùng Supabase CLI:

```bash
npx supabase link --project-ref <PROJECT-REF>
npx supabase db push          # chạy supabase/migrations/*
```

Seed shop items: chạy nội dung `supabase/seed.sql` trong SQL Editor (hoặc `npx supabase db reset` khi dùng stack local).

Import từ vựng mẫu HSK 1 (tạo luôn các bộ ~20 từ):

```bash
npm run import -- --file supabase/seed/hsk1_words.json --level 1 --source "self-written sample"
```

CSV cũng được hỗ trợ — xem phần đầu `scripts/import-content.ts` để biết các cột.

Cấp quyền admin (ghi nội dung qua client): chạy trong SQL Editor
`update public.profiles set is_admin = true where id = '<user uuid>';`

### Mô hình bảo mật (RLS)
- Bảng nội dung (`words`, `grammar_*`, `listening_*`, `exam_papers`, `shop_items`…): ai cũng đọc, chỉ admin ghi.
- Bảng người dùng (`user_word_progress`, `game_sessions`, `exam_attempts`…): chỉ chủ sở hữu.
- `user_stats`, `user_inventory`: người dùng chỉ **đọc**; cộng XP/xu, mua đồ chỉ đi qua hàm `security definer` để không thể gian lận.
- `exam_questions`: không đọc trực tiếp; câu hỏi được phục vụ qua hàm không kèm đáp án.
- Bảng xếp hạng phục vụ qua hàm `get_weekly_leaderboard` (chỉ lộ tên hiển thị, avatar emoji, XP tuần).

## Nguồn nội dung & giấy phép

### Từ vựng HSK 1–6 (đầy đủ)

Danh sách từ theo **đề cương thi HSK 3.0 (11/2025)**, áp dụng cho kỳ thi từ 13/12/2026 — không phải chuẩn 2021
(GF0025-2021); hai bản xếp cấp khác nhau cho ~41% số từ chung. Kết quả build:

| Cấp | Từ | Tích lũy | Có câu ví dụ | Ngữ pháp | Bài nghe | Đề thi thử |
|---|---|---|---|---|---|---|
| HSK 1 | 300 | 300 | 300 | 18 bài (270 câu) | 2 bài | 1 đề mini (12 câu) |
| HSK 2 | 197 | 497 | 197 | 18 bài (270 câu) | 2 bài | 1 đề mini (14 câu) |
| HSK 3 | 492 | 989 | 492 | 20 bài (300 câu) | 2 bài | 1 đề mini (14 câu) |
| HSK 4 | 991 | 1 980 | 991 | 20 bài (300 câu) | 2 bài | 1 đề mini (14 câu) |
| HSK 5 | 1 584 | 3 564 | 1 584 | 17 bài (255 câu) | 2 bài | 1 đề mini (14 câu) |
| HSK 6 | 1 778 | 5 342 | 1 778 | 9 bài (135 câu) | 2 bài | 1 đề mini (14 câu) |

(5 483 mục trong danh sách gốc; các mục đánh số nghĩa như 面1/面2 cùng âm đọc được gộp thành một từ.)

| Nguồn | Dùng cho | Giấy phép |
|---|---|---|
| [krmanik/HSK-3.0](https://github.com/krmanik/HSK-3.0) — `New HSK (2025)/HSK Words` | Danh sách từ & cấp độ | CC BY-SA 4.0 |
| [krmanik/HSK-3.0](https://github.com/krmanik/HSK-3.0) — `New HSK (2025)/HSK Grammar` | Danh sách tên điểm ngữ pháp theo cấp | CC BY-SA 4.0 |
| [drkameleon/complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) | Âm đọc (pinyin), từ loại, bộ thủ | MIT |
| [CVDICT](https://github.com/ph0ngp/CVDICT) (dịch từ CC-CEDICT) | Nghĩa tiếng Việt | CC BY-SA 4.0 |
| [Unicode Unihan](https://www.unicode.org/charts/unihan.html) | Số nét | Unicode License v3 |
| [Tatoeba](https://tatoeba.org) (cặp câu Trung–Việt) | Câu ví dụ (phần chưa có ví dụ tự viết) | CC BY 2.0 FR — ghi `Tatoeba #id` ở cột `source` |
| [pinyin-pro](https://github.com/zh-lx/pinyin-pro) | Pinyin cho câu ví dụ Tatoeba | MIT |
| [Hanzi Writer](https://hanziwriter.org) / Make Me a Hanzi | Thứ tự nét | MIT / Arphic Public License |
| `data/hanviet_src_*.txt` → `data/hanviet.csv` | Âm Hán-Việt của 1 906 chữ (theo âm đọc với chữ đa âm) | Tự viết |
| `data/examples_src/hsk*.json` | Câu ví dụ tự viết cho từ vựng (HSK 1: 103 từ / 206 câu; HSK 2: 105 từ / 210 câu; HSK 3: 349 từ / 349 câu; HSK 4: 822 từ / 822 câu; HSK 5: 1 470 từ / 1 471 câu; HSK 6: 1 717 từ / 1 717 câu) | Tự viết (`source: "self-written"`) |
| `supabase/seed/*`, `data/overrides.json` | Từ mẫu, ngữ pháp, bài nghe, đề thi, nghĩa và âm đọc bổ sung | Tự viết |

**Không** sao chép từ giáo trình thương mại (Giáo trình chuẩn HSK, Boya, Hán ngữ…) hay website khác.
Cột `source` trên `words` / `example_sentences` ghi nguồn từng dòng. Dữ liệu dẫn xuất từ nguồn CC BY-SA
(`data/hsk/*.json`) cũng thuộc CC BY-SA 4.0: khi phân phối lại phải ghi nguồn và giữ giấy phép.

### Build và nạp từ vựng

```bash
# 1. Tải dữ liệu nguồn vào data/raw/ (không commit; ~23 MB)
mkdir -p data/raw && cd data/raw
B="https://raw.githubusercontent.com/krmanik/HSK-3.0/main/New%20HSK%20(2025)/HSK%20Words"
for l in 1 2 3 4 5 6; do curl -sSfL -o hsk2025_level_$l.txt "$B/HSK_Level_${l}_words.txt"; done
curl -sSfLO https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.min.json
curl -sSfLO https://raw.githubusercontent.com/ph0ngp/CVDICT/main/CVDICT.u8
curl -sSfLO https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip && unzip -qo Unihan.zip -d unihan
for f in cmn/cmn_sentences cmn/cmn-vie_links vie/vie_sentences; do curl -sSfLO "https://downloads.tatoeba.org/exports/per_language/$f.tsv.bz2"; done
bunzip2 -kf *.bz2 && cd ../..

# 2. Build → data/hsk/hsk1..6.json và data/review/*.csv
python3 scripts/build-hanviet.py   # data/hanviet_src_*.txt → data/hanviet.csv
npm run build:hsk

# 3. Nạp vào Supabase (--prune xóa từ không còn trong danh sách của cấp đó, kèm tiến độ học của từ đó)
npm run import:hsk
```

Cách chọn dữ liệu tự động:
- **Âm đọc:** ưu tiên âm có nghĩa trong CVDICT, chữ thường (không phải tên riêng), với từ nhiều âm tiết ưu tiên
  biến thể thanh nhẹ (东西 dōngxi "đồ vật"), rồi âm phổ biến theo pinyin-pro. Áp dụng biến điệu 一/不 (一起 yìqǐ, 不客气 búkèqi).
  Hư từ quan trọng được chốt tay trong `data/overrides.json` (了 le, 得 de, 地 de).
- **Nghĩa:** tối đa 3 nghĩa đầu của CVDICT theo đúng âm đọc, bỏ ghi chú lượng từ và ký hiệu từ điển.
- **Câu ví dụ:** ưu tiên câu tự viết trong `data/examples_src/hsk{1..6}.json` (`source: "self-written"`) và `supabase/seed/hsk1_words.json`; phần còn lại lấy câu Tatoeba ngắn nhất (≤ 30 chữ, chỉ chữ giản thể) chứa từ đó như một từ độc lập, pinyin tạo tự động (tách từ theo CVDICT).
- **Kiểm tra tự động (`npm run validate -- --level <N>`):** kiểm tra từ vựng không vượt cấp, phân bố vị trí đáp án trắc nghiệm, ghép mảnh câu sắp xếp (`order`), dấu thanh và biến điệu 一/不 (chỉ khi câu có chữ 不 — 部/步/布 cũng đọc bù). Chấp nhận dạng lặp AABB của từ trong cấp (高高兴兴).

### Âm Hán-Việt

Mọi từ đều có âm Hán-Việt, ghép từ âm của từng chữ trong `data/hanviet_src_*.txt` (tự viết, 1 906 chữ).
Cú pháp: `字:âm`; chữ đa âm ghi thêm âm theo pinyin để từ ghép ra đúng: `行:hành,hàng@hang2`
(银行 ngân hàng, 行人 hành nhân), `长:trường,trưởng@zhang3`, `乐:lạc,nhạc@yue4`. Từ có cùng pinyin nhưng khác
âm Hán-Việt ghi nguyên từ: `容易:dung_dị`, `贸易:mậu_dịch`. Âm cuốn lưỡi 儿 không có âm riêng (一点儿 nhất điểm),
còn 儿 là âm tiết thật thì giữ (儿子 nhi tử, 女儿 nữ nhi). Sửa file nguồn rồi chạy lại hai lệnh build ở trên.

Không lấy tự động từ Unihan: trường `kVietnamese` chỉ đúng 24/38 chữ khi đối chiếu (trộn âm Nôm, thiếu nhiều chữ giản thể).
Đối chiếu với Unihan: 845 chữ khớp, 204 khác — hầu hết là âm Nôm (冷 lạnh, 园 vườn) hoặc khác chính tả (hòa/hoà),
liệt kê trong `data/review/hanviet_vs_unihan.csv` để người rà soát tham khảo.

### Cần người biết tiếng Trung rà soát (`data/review/`)

| File | Nội dung |
|---|---|
| `hanviet_vs_unihan.csv` | Chữ có âm Hán-Việt khác Unihan (đa số do Unihan dùng âm Nôm) |
| `polyphonic.csv` | 247 từ đa âm — âm đọc được chọn tự động |
| `numbered_senses.csv` | 133 mục đánh số nghĩa (tách theo âm hoặc gộp) |
| `example_pinyin.csv` | Pinyin câu ví dụ tạo tự động |

Âm Hán-Việt và toàn bộ nội dung tự viết (bài ngữ pháp trong `supabase/seed/grammar_hsk*.json`, câu ví dụ trong `data/examples_src/hsk*.json`, bài nghe và đề thi mẫu) đều do AI biên soạn và **chưa được người biết tiếng Trung rà soát**.
CVDICT được dịch bằng AI rồi sửa tay (theo tác giả), nên có thể còn nghĩa chưa chuẩn; câu dịch Tatoeba do cộng đồng đóng góp.

## Cấu trúc
```
src/app            landing (/), /home, /auth/*
src/lib/supabase   client (browser), server, middleware, database.types.ts
src/components     UI dùng chung
supabase/migrations  schema + RLS
supabase/seed        dữ liệu mẫu (JSON)
data/hsk             từ vựng HSK 1–6 đã build (JSON)
data/examples_src    câu ví dụ tự viết theo cấp (JSON)
data/review          danh sách cần rà soát (CSV)
scripts/             build-hsk.ts, import-content.ts, validate-content.ts
```
