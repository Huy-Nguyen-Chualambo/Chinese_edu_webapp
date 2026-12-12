import Link from "next/link";

export const APP_NAME = "HànNgữ Vui";
export const REPO_ISSUES_URL = "https://github.com/Huy-Nguyen-Chualambo/Chinese_edu_webapp/issues";
/** Optional: set NEXT_PUBLIC_CONTACT_EMAIL in the hosting environment to show a contact email. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export function ContactLine() {
  return (
    <>
      {CONTACT_EMAIL ? (
        <>
          email <a className="font-semibold text-grape underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> hoặc{" "}
        </>
      ) : null}
      mở một yêu cầu tại{" "}
      <a className="font-semibold text-grape underline" href={REPO_ISSUES_URL} rel="noopener noreferrer" target="_blank">
        trang hỗ trợ của dự án
      </a>
    </>
  );
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-3 text-xl font-extrabold">
          <span className="clay-sm grid h-11 w-11 place-items-center bg-coral-light han text-2xl text-coral">汉</span>
          {APP_NAME}
        </Link>
        <Link href="/" className="font-semibold text-ink-soft hover:text-grape">← Trang chủ</Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-16">
        <article className="clay space-y-5 bg-white p-6 leading-relaxed sm:p-10 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-extrabold [&_ul]:ml-5 [&_ul]:list-disc [&_ul]:space-y-1">
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="text-sm text-ink-soft">Cập nhật lần cuối: {updated}</p>
          {children}
        </article>
      </main>
      <footer className="border-t border-ink/10 py-8 text-center text-sm text-ink-soft">
        <nav className="flex justify-center gap-6" aria-label="Liên kết pháp lý">
          <Link href="/privacy" className="hover:text-grape">Chính sách quyền riêng tư</Link>
          <Link href="/terms" className="hover:text-grape">Điều khoản sử dụng</Link>
        </nav>
      </footer>
    </div>
  );
}
