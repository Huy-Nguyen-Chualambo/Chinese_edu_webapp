import { GameRunner } from "@/components/games/GameRunner";
import { createClient } from "@/lib/supabase/server";
import type { GameType } from "@/lib/supabase/database.types";

const GAMES: { value: GameType; label: string; reward: number }[] = [
  { value: "flashcard", label: "🃏 Thẻ từ", reward: 5 },
  { value: "multiple_choice", label: "✅ Trắc nghiệm", reward: 10 },
  { value: "matching", label: "🔗 Nối từ – nghĩa/pinyin", reward: 10 },
  { value: "type_word", label: "⌨️ Gõ từ", reward: 10 },
  { value: "listen_type", label: "🎧 Nghe & gõ", reward: 15 },
];
const COUNTS = [10, 20, 50, 100];

type Params = { game?: string; set?: string; filter?: string; order?: string; count?: string; start?: string };

export default async function PracticePage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const game = (GAMES.find((g) => g.value === sp.game)?.value ?? "multiple_choice") as GameType;
  const filter = ["all", "unknown", "known"].includes(sp.filter ?? "") ? sp.filter! : "all";
  const order = sp.order === "sequential" ? "sequential" : "random";
  const count = COUNTS.includes(Number(sp.count)) ? Number(sp.count) : 20;
  const set = sp.set ?? "level-1";

  const supabase = await createClient();
  const { data: sets } = await supabase.from("word_sets").select("id, hsk_level, set_number, title_vi")
    .order("hsk_level").order("set_number");

  const levelMatch = /^level-([1-6])$/.exec(set);
  const setId = levelMatch ? null : set;
  const level = levelMatch ? Number(levelMatch[1]) : sets?.find((s) => s.id === set)?.hsk_level ?? 1;

  if (sp.start === "1") {
    const [{ data: words }, { data: pool }] = await Promise.all([
      supabase.rpc("practice_words", { p_set_id: setId, p_level: setId ? null : level, p_filter: filter, p_random: order === "random", p_limit: count }),
      supabase.rpc("practice_words", { p_set_id: null, p_level: level, p_filter: "all", p_random: true, p_limit: 60 }),
    ]);
    const ids = (words ?? []).map((w) => w.id);
    const { data: examples } = game === "flashcard" && ids.length
      ? await supabase.from("example_sentences").select("*").in("word_id", ids).order("sort_order")
      : { data: [] };

    return (
      <GameRunner
        game={game}
        words={words ?? []}
        pool={pool ?? []}
        examples={examples ?? []}
        setId={setId}
        settings={{ set, filter, order, count }}
      />
    );
  }

  const field = "clay-sm min-h-12 w-full bg-white px-4 font-semibold";
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-extrabold">Luyện tập</h1>
      <p className="mt-2 text-ink-soft">Hoàn thành lượt chơi (tối thiểu 5 câu) để nhận XP và xu.</p>
      <form method="get" className="clay mt-6 grid gap-5 bg-white p-6">
        <input type="hidden" name="start" value="1" />
        <fieldset>
          <legend className="mb-2 font-bold">Trò chơi</legend>
          <div className="grid gap-2">
            {GAMES.map((g) => (
              <label key={g.value} className="clay-sm flex min-h-12 cursor-pointer items-center justify-between gap-3 bg-cream px-4 has-[:checked]:bg-grape has-[:checked]:text-white">
                <span className="flex items-center gap-3">
                  <input type="radio" name="game" value={g.value} defaultChecked={g.value === game} className="h-5 w-5 accent-grape" />
                  {g.label}
                </span>
                <span className="text-sm font-bold">+{g.reward} XP</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="grid gap-2 font-bold">Bộ từ
          <select name="set" defaultValue={set} className={field}>
            {[1, 2, 3, 4, 5, 6].map((l) => (
              <optgroup key={l} label={`HSK ${l}`}>
                <option value={`level-${l}`}>Toàn bộ HSK {l}</option>
                {(sets ?? []).filter((s) => s.hsk_level === l).map((s) => (
                  <option key={s.id} value={s.id}>{s.title_vi}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-2 font-bold">Lọc
            <select name="filter" defaultValue={filter} className={field}>
              <option value="all">Tất cả</option>
              <option value="unknown">Chưa thuộc</option>
              <option value="known">Đã thuộc</option>
            </select>
          </label>
          <label className="grid gap-2 font-bold">Thứ tự
            <select name="order" defaultValue={order} className={field}>
              <option value="random">Ngẫu nhiên</option>
              <option value="sequential">Tuần tự</option>
            </select>
          </label>
          <label className="grid gap-2 font-bold">Số câu
            <select name="count" defaultValue={count} className={field}>
              {COUNTS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <button type="submit" className="clay-btn bg-grape text-white">Bắt đầu</button>
      </form>
    </div>
  );
}
