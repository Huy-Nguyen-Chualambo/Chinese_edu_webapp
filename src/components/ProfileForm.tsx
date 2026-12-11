"use client";

import { useActionState } from "react";
import { updateProfile } from "@/app/(app)/actions";

export function ProfileForm({ displayName, dailyGoal, targetLevel }: { displayName: string; dailyGoal: number; targetLevel: number }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  const field = "clay-sm min-h-12 w-full bg-cream px-4 font-semibold";
  return (
    <form action={action} className="clay grid gap-5 bg-white p-6">
      <label className="grid gap-2 font-bold">Tên hiển thị
        <input name="display_name" defaultValue={displayName} maxLength={40} required className={field} />
        <span className="text-sm font-normal text-ink-soft">Hiển thị trên bảng xếp hạng.</span>
      </label>
      <label className="grid gap-2 font-bold">Mục tiêu mỗi ngày (số lượt ôn từ)
        <select name="daily_goal" defaultValue={String(dailyGoal)} className={field}>
          {[5, 10, 20, 30, 50].concat([5, 10, 20, 30, 50].includes(dailyGoal) ? [] : [dailyGoal]).map((n) => (
            <option key={n} value={n}>{n} từ / ngày</option>
          ))}
        </select>
      </label>
      <label className="grid gap-2 font-bold">Cấp độ mục tiêu
        <select name="target_level" defaultValue={String(targetLevel)} className={field}>
          {[1, 2, 3, 4, 5, 6].map((l) => <option key={l} value={l}>HSK {l}</option>)}
        </select>
      </label>
      {state?.error && <p role="alert" className="clay-sm bg-coral-light p-3 font-semibold text-coral">{state.error}</p>}
      {state?.ok && <p role="status" className="clay-sm bg-mint-light p-3 font-semibold text-mint">Đã lưu!</p>}
      <button disabled={pending} className="clay-btn bg-grape text-white disabled:opacity-60">{pending ? "Đang lưu…" : "Lưu thay đổi"}</button>
    </form>
  );
}
