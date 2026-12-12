export default function Loading() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="animate-pulse">
      <span className="sr-only">Đang tải…</span>
      <div className="h-9 w-2/3 max-w-sm rounded-2xl bg-ink/10" />
      <div className="mt-6 h-36 rounded-[2rem] bg-ink/10" />
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="h-28 rounded-[2rem] bg-ink/10" />
        <div className="h-28 rounded-[2rem] bg-ink/10" />
        <div className="h-28 rounded-[2rem] bg-ink/10" />
      </div>
    </div>
  );
}
