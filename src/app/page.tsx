import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

const LEVELS = [
  { level: 1, words: 300,  hanzi: "你好", theme: "Chào hỏi, số đếm, gia đình",      bg: "bg-coral-light", fg: "text-coral" },
  { level: 2, words: 500,  hanzi: "朋友", theme: "Mua sắm, thời gian, sở thích",     bg: "bg-sun-light",   fg: "text-ink" },
  { level: 3, words: 1000, hanzi: "旅行", theme: "Du lịch, công việc, sức khỏe",     bg: "bg-mint-light",  fg: "text-mint" },
  { level: 4, words: 2000, hanzi: "文化", theme: "Văn hóa, xã hội, cảm xúc",         bg: "bg-sky-light",   fg: "text-sky" },
  { level: 5, words: 3600, hanzi: "经济", theme: "Kinh tế, khoa học, tin tức",        bg: "bg-pink-light",  fg: "text-pink" },
  { level: 6, words: 5400, hanzi: "哲学", theme: "Văn chương, học thuật, tranh luận", bg: "bg-grape-light", fg: "text-grape" },
];

const DEMO_WEEK = [
  { d: "T2", xp: 40 }, { d: "T3", xp: 65 }, { d: "T4", xp: 30 }, { d: "T5", xp: 80 },
  { d: "T6", xp: 55 }, { d: "T7", xp: 95 }, { d: "CN", xp: 70 },
];

const TESTIMONIALS = [
  { who: "Học viên mẫu A", tag: "Mục tiêu HSK 2", text: "Phần Hán-Việt giúp mình nhớ chữ nhanh hơn hẳn. Mỗi ngày chỉ cần 15 phút ôn thẻ.", emoji: "🐼", bg: "bg-mint-light" },
  { who: "Học viên mẫu B", tag: "Mục tiêu HSK 4", text: "Chế độ nghe chép chính tả rất hợp để luyện tai. Chỉnh tốc độ 0.75x lúc mới bắt đầu.", emoji: "🦊", bg: "bg-sun-light" },
  { who: "Học viên mẫu C", tag: "Mục tiêu HSK 1", text: "Giữ chuỗi ngày học và đổi xu lấy avatar làm mình có động lực quay lại mỗi tối.", emoji: "🐯", bg: "bg-pink-light" },
];

export default async function LandingPage({ searchParams }: { searchParams: Promise<{ login?: string }> }) {
  const { login } = await searchParams;
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (user) redirect("/home");

  const maxXp = Math.max(...DEMO_WEEK.map((d) => d.xp));

  return (
    <div className="overflow-x-hidden">
      {/* Nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-3 text-xl font-extrabold">
          <span className="clay-sm grid h-11 w-11 place-items-center bg-coral-light han text-2xl text-coral">汉</span>
          HànNgữ Vui
        </Link>
        <nav className="hidden gap-7 font-semibold text-ink-soft md:flex" aria-label="Điều hướng chính">
          <a href="#khoa-hoc" className="hover:text-grape">Khóa học</a>
          <a href="#tien-do" className="hover:text-grape">Tiến độ</a>
          <a href="#cam-nhan" className="hover:text-grape">Cảm nhận</a>
        </nav>
      </header>

      {login && (
        <div role="alert" className="mx-auto max-w-6xl px-5">
          <p className="clay-sm bg-sun-light px-5 py-3 font-semibold">
            {login === "required" ? "Bạn cần đăng nhập để vào khu vực học." : "Đăng nhập không thành công, vui lòng thử lại."}
          </p>
        </div>
      )}

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:grid-cols-2">
          <div>
            <p className="clay-sm mb-6 inline-block bg-mint-light px-4 py-2 text-sm font-bold text-mint">
              Theo giáo trình HSK 3.0 · Cấp 1–6 · Chữ giản thể
            </p>
            <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl md:text-6xl">
              Học tiếng Trung <span className="text-grape">vui như chơi game</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-ink-soft">
              Từ vựng có âm Hán-Việt, ôn tập lặp lại ngắt quãng, trò chơi luyện từ, ngữ pháp,
              luyện nghe và đề thi thử — tất cả bằng tiếng Việt.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <GoogleSignInButton />
              <a href="#khoa-hoc" className="clay-btn bg-white text-ink">Xem lộ trình</a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm" aria-hidden>
            <div className="clay float bg-white p-8 text-center">
              <p className="text-sm font-bold uppercase tracking-wide text-ink-soft">Thẻ từ HSK 1</p>
              <p className="han mt-4 text-8xl font-bold">学习</p>
              <p className="mt-3 text-2xl font-semibold text-grape">xuéxí</p>
              <p className="mt-1 text-lg">học, học tập</p>
              <p className="mt-1 text-sm font-semibold text-ink-soft">Hán-Việt: HỌC TẬP</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <span className="clay-sm bg-coral-light py-3 font-bold text-coral">Quên</span>
                <span className="clay-sm bg-mint-light py-3 font-bold text-mint">Thuộc</span>
              </div>
            </div>
            <div className="clay-sm absolute -left-6 -top-6 bg-sun px-4 py-2 font-extrabold">🔥 7 ngày</div>
            <div className="clay-sm absolute -bottom-5 -right-4 bg-grape px-4 py-2 font-extrabold text-white">+10 XP</div>
          </div>
        </section>

        {/* Course catalog */}
        <section id="khoa-hoc" className="bg-white/60 py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-3xl font-extrabold sm:text-4xl">Lộ trình 6 cấp HSK 3.0</h2>
            <p className="mt-3 text-ink-soft">Số từ là tổng tích lũy đến hết cấp đó. Mỗi cấp chia thành các bộ ~20 từ.</p>
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {LEVELS.map((l) => (
                <li key={l.level} className={`clay ${l.bg} p-7`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className={`text-sm font-extrabold uppercase ${l.fg}`}>HSK {l.level}</p>
                      <p className="mt-1 text-3xl font-extrabold">{l.words.toLocaleString("vi-VN")} từ</p>
                    </div>
                    <span className="clay-sm han grid h-16 w-16 place-items-center bg-white text-2xl font-bold">{l.hanzi}</span>
                  </div>
                  <p className="mt-4 text-ink-soft">{l.theme}</p>
                  <p className="mt-4 text-sm font-semibold">≈ {Math.ceil(l.words / 20)} bộ từ · ngữ pháp · nghe · đề thi thử</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Progress demo */}
        <section id="tien-do" className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Theo dõi tiến độ mỗi ngày</h2>
          <p className="mt-3 text-ink-soft">
            <span className="clay-sm mr-2 inline-block bg-sun-light px-3 py-1 text-xs font-bold">Dữ liệu minh họa</span>
            Đây là giao diện mẫu, không phải số liệu thật.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="clay bg-coral-light p-7">
              <p className="font-bold text-coral">Chuỗi ngày học</p>
              <p className="mt-2 text-5xl font-extrabold">🔥 12</p>
              <p className="mt-2 text-sm text-ink-soft">Còn 1 thẻ đóng băng chuỗi</p>
            </div>
            <div className="clay bg-grape-light p-7">
              <p className="font-bold text-grape">Tổng XP</p>
              <p className="mt-2 text-5xl font-extrabold">⭐ 1.240</p>
              <p className="mt-2 text-sm text-ink-soft">🪙 320 xu để mua avatar</p>
            </div>
            <div className="clay bg-mint-light p-7">
              <p className="font-bold text-mint">Từ đã thuộc</p>
              <p className="mt-2 text-5xl font-extrabold">📚 186</p>
              <div className="mt-3 h-4 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={62} aria-valuemin={0} aria-valuemax={100} aria-label="Tiến độ HSK 1">
                <div className="h-full rounded-full bg-mint" style={{ width: "62%" }} />
              </div>
              <p className="mt-2 text-sm text-ink-soft">62% từ vựng HSK 1</p>
            </div>
          </div>
          <div className="clay mt-6 bg-white p-7">
            <p className="font-bold">XP trong tuần (minh họa)</p>
            <div className="mt-6 flex h-44 items-end gap-3">
              {DEMO_WEEK.map((d) => (
                <div key={d.d} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-bold text-ink-soft">{d.xp}</span>
                  <div className="clay-sm w-full bg-grape" style={{ height: `${(d.xp / maxXp) * 100}%` }} />
                  <span className="text-sm font-semibold">{d.d}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials (placeholders) */}
        <section id="cam-nhan" className="bg-white/60 py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-3xl font-extrabold sm:text-4xl">Cảm nhận học viên</h2>
            <p className="mt-3 text-ink-soft">
              <span className="clay-sm mr-2 inline-block bg-sun-light px-3 py-1 text-xs font-bold">Nội dung mẫu</span>
              Các nhận xét dưới đây là ví dụ minh họa, sẽ được thay bằng cảm nhận thật khi có.
            </p>
            <ul className="mt-10 grid gap-6 md:grid-cols-3">
              {TESTIMONIALS.map((t) => (
                <li key={t.who} className={`clay ${t.bg} p-7`}>
                  <p className="text-lg">“{t.text}”</p>
                  <div className="mt-6 flex items-center gap-3">
                    <span className="clay-sm grid h-12 w-12 place-items-center bg-white text-2xl" aria-hidden>{t.emoji}</span>
                    <div>
                      <p className="font-bold">{t.who}</p>
                      <p className="text-sm text-ink-soft">{t.tag}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Enrollment CTA */}
        <section className="mx-auto max-w-6xl px-5 py-20">
          <div className="clay bg-grape p-10 text-center text-white sm:p-14">
            <p className="han text-5xl font-bold" aria-hidden>加油!</p>
            <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">Bắt đầu học HSK 1 ngay hôm nay</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/90">Miễn phí. Chỉ cần tài khoản Google, không cần mật khẩu.</p>
            <div className="mt-8 flex justify-center">
              <GoogleSignInButton className="!bg-sun !text-ink" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink/10 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 text-sm text-ink-soft md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} HànNgữ Vui · Học tiếng Trung giản thể theo HSK 3.0</p>
          <p>Dữ liệu từ điển: CC-CEDICT (CC BY-SA 4.0) · Câu ví dụ: Tatoeba (CC BY 2.0 FR)</p>
        </div>
        <nav className="mx-auto mt-3 flex max-w-6xl gap-6 px-5 text-sm font-semibold text-ink-soft" aria-label="Liên kết pháp lý">
          <Link href="/privacy" className="hover:text-grape">Chính sách quyền riêng tư</Link>
          <Link href="/terms" className="hover:text-grape">Điều khoản sử dụng</Link>
        </nav>
      </footer>
    </div>
  );
}
