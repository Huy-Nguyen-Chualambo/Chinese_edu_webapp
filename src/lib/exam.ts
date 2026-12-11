import type { ExamSection } from "@/lib/supabase/database.types";

export const SECTION_LABEL: Record<ExamSection, string> = { listening: "🎧 Nghe", reading: "📖 Đọc", writing: "✍️ Viết" };
export const SECTIONS: ExamSection[] = ["listening", "reading", "writing"];

export function formatDuration(totalSec: number) {
  const s = Math.max(0, Math.floor(totalSec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
