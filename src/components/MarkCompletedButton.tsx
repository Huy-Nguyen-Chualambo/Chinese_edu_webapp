"use client";

import { useTransition } from "react";
import { markGrammarCompleted } from "@/app/(app)/actions";

export function MarkCompletedButton({ lessonId, completed }: { lessonId: string; completed: boolean }) {
  const [pending, start] = useTransition();
  if (completed) return <span className="clay-sm inline-flex min-h-11 items-center bg-mint px-4 font-bold text-white">✓ Đã hoàn thành</span>;
  return (
    <button type="button" disabled={pending} onClick={() => start(() => markGrammarCompleted(lessonId))}
      className="clay-btn bg-white text-ink disabled:opacity-60">
      {pending ? "Đang lưu…" : "Đánh dấu đã học"}
    </button>
  );
}
