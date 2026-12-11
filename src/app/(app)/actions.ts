"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { GameType } from "@/lib/supabase/database.types";

export async function reviewWord(wordId: string, known: boolean) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("review_word", { p_word_id: wordId, p_known: known });
  if (error) throw new Error(error.message);
  return data;
}

export async function finishGame(input: {
  game: GameType; setId: string | null; settings: Record<string, unknown>; total: number; correct: number;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finish_game", {
    p_game: input.game, p_set_id: input.setId, p_settings: input.settings,
    p_total: input.total, p_correct: input.correct,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
  return { xp: data.xp_earned, coins: data.coins_earned };
}

export async function submitGrammarQuiz(lessonId: string, answers: Record<string, string>) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_grammar_quiz", { p_lesson_id: lessonId, p_answers: answers });
  if (error) throw new Error(error.message);
  revalidatePath("/grammar");
  revalidatePath("/", "layout");
  return data[0];
}

export async function markGrammarCompleted(lessonId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_grammar_completed", { p_lesson_id: lessonId });
  if (error) throw new Error(error.message);
  revalidatePath("/grammar", "layout");
}

export async function recordListeningPractice() {
  const supabase = await createClient();
  await supabase.rpc("record_listening_practice");
  revalidatePath("/", "layout");
}

export async function submitExam(attemptId: string, answers: Record<string, string>, auto: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_exam", { p_attempt_id: attemptId, p_answers: answers, p_auto: auto });
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function startExam(formData: FormData) {
  const paperId = String(formData.get("paperId"));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_exam", { p_paper_id: paperId });
  if (error) throw new Error(error.message);
  redirect(`/exam/attempt/${data.id}`);
}

const SHOP_ERRORS: Record<string, string> = {
  "not enough coins": "Bạn chưa đủ xu.",
  "already owned": "Bạn đã có vật phẩm này.",
  "max streak freezes": "Bạn chỉ giữ được tối đa 3 thẻ đóng băng.",
  "item not found": "Vật phẩm không còn bán.",
};

export async function buyItem(itemId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("buy_item", { p_item_id: itemId });
  if (error) return { error: SHOP_ERRORS[error.message] ?? "Mua không thành công, vui lòng thử lại." };
  revalidatePath("/", "layout");
  return {};
}

export async function equipItem(kind: "avatar" | "background", itemId: string | null): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Bạn cần đăng nhập." };
  const patch = kind === "avatar" ? { avatar_item_id: itemId } : { background_item_id: itemId };
  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) return { error: "Không trang bị được vật phẩm này." };
  revalidatePath("/", "layout");
  return {};
}

export async function updateProfile(_prev: { ok?: boolean; error?: string } | null, formData: FormData) {
  const displayName = String(formData.get("display_name") ?? "").trim();
  const dailyGoal = Number(formData.get("daily_goal"));
  const targetLevel = Number(formData.get("target_level"));
  if (displayName.length < 1 || displayName.length > 40) return { error: "Tên hiển thị cần từ 1 đến 40 ký tự." };
  if (!Number.isInteger(dailyGoal) || dailyGoal < 1 || dailyGoal > 200) return { error: "Mục tiêu mỗi ngày từ 1 đến 200 từ." };
  if (!Number.isInteger(targetLevel) || targetLevel < 1 || targetLevel > 6) return { error: "Cấp độ mục tiêu từ HSK 1 đến HSK 6." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Bạn cần đăng nhập." };
  const { error } = await supabase.from("profiles")
    .update({ display_name: displayName, daily_goal: dailyGoal, target_level: targetLevel }).eq("id", user.id);
  if (error) return { error: "Không lưu được, vui lòng thử lại." };
  revalidatePath("/", "layout");
  return { ok: true };
}
