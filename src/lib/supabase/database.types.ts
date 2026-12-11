// Hand-written subset of the schema. Regenerate the full file with:
//   npm run db:types   (requires the Supabase CLI and a local stack)
export type WordStatus = "new" | "learning" | "mastered";

type Table<Row, Insert = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Row>;
  Relationships: [];
};

export type Profile = {
  id: string;
  display_name: string;
  avatar_item_id: string | null;
  background_item_id: string | null;
  google_avatar_url: string | null;
  daily_goal: number;
  target_level: number;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
};

export type Word = {
  id: string;
  hanzi: string;
  pinyin: string;
  meaning_vi: string;
  han_viet: string | null;
  part_of_speech: string | null;
  radical: string | null;
  stroke_count: number | null;
  hsk_level: number;
  source: string | null;
  created_at: string;
};

export type UserStats = {
  user_id: string;
  xp: number;
  coins: number;
  streak: number;
  longest_streak: number;
  streak_freezes: number;
  last_active: string | null;
  weekly_xp: number;
  week_start: string;
};

export type UserWordProgress = {
  user_id: string;
  word_id: string;
  ease: number;
  interval_days: number;
  due_at: string;
  reps: number;
  lapses: number;
  status: WordStatus;
  last_reviewed_at: string | null;
};

export type ExampleSentence = {
  id: string; word_id: string; hanzi: string; pinyin: string; vi: string; sort_order: number; source: string | null;
};
export type WordSet = { id: string; hsk_level: number; set_number: number; title_vi: string };
export type WordSetItem = { set_id: string; word_id: string; sort_order: number };
export type GameType = "flashcard" | "multiple_choice" | "matching" | "type_word" | "listen_type";
export type GameSession = {
  id: string; user_id: string; game: GameType; set_id: string | null; settings: Record<string, unknown>;
  total: number; correct: number; xp_earned: number; coins_earned: number; started_at: string; finished_at: string | null;
};
export type SetProgress = { set_id: string; set_number: number; title_vi: string; total: number; learning: number; mastered: number };
export type LevelProgress = { hsk_level: number; total: number; learning: number; mastered: number };

export type GrammarLesson = {
  id: string; hsk_level: number; sort_order: number; slug: string;
  title_hanzi: string; title_pinyin: string; title_vi: string; summary_vi: string;
  common_mistakes: { wrong: string; right: string; note?: string }[];
  confused_words: { a: string; b: string; note: string }[];
  created_at: string;
};
export type GrammarPattern = { id: string; lesson_id: string; sort_order: number; formula: string; explanation_vi: string };
export type GrammarExample = { id: string; pattern_id: string; sort_order: number; hanzi: string; pinyin: string; vi: string };
export type GrammarQuestion = {
  id: string; lesson_id: string; sort_order: number; kind: "choice" | "fill" | "order";
  prompt: string; options: string[]; answer: string; explanation_vi: string | null;
};
export type UserGrammarProgress = { user_id: string; lesson_id: string; best_score: number; completed_at: string | null };
export type QuizResult = { score: number; correct: number; total: number; completed: boolean; xp_awarded: number; results: Record<string, boolean> };

export type ListeningLesson = {
  id: string; hsk_level: number; slug: string; title_vi: string; title_hanzi: string | null; audio_url: string | null; sort_order: number;
};
export type ListeningLine = {
  id: string; lesson_id: string; sort_order: number; speaker: string | null; hanzi: string; pinyin: string; vi: string;
  start_ms: number | null; end_ms: number | null;
};
export type ExamSection = "listening" | "reading" | "writing";
export type ExamPaper = {
  id: string; hsk_level: number; slug: string; title_vi: string; time_limit_min: number; pass_score: number; max_score: number; is_published: boolean;
};
export type ExamAttempt = {
  id: string; user_id: string; paper_id: string; started_at: string; submitted_at: string | null;
  auto_submitted: boolean; score: number | null; passed: boolean | null;
};
export type ExamQuestionPublic = {
  id: string; section: ExamSection; sort_order: number; prompt: string; tts_text: string | null; options: string[]; points: number;
};
export type ExamReviewRow = {
  question_id: string; section: ExamSection; sort_order: number; prompt: string; tts_text: string | null; options: string[];
  answer: string; points: number; explanation_vi: string | null; given: string | null; is_correct: boolean;
};

export type ShopCategory = "avatar" | "background" | "streak_freeze";
export type ShopItem = {
  id: string; slug: string; category: ShopCategory; name_vi: string; price_coins: number; image_url: string | null;
  data: { emoji?: string; css?: string }; is_active: boolean;
};
export type UserInventory = { user_id: string; item_id: string; acquired_at: string };
export type LeaderboardRow = {
  rank: number; display_name: string; avatar_emoji: string | null; avatar_url: string | null; weekly_xp: number; is_me: boolean;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, Partial<Profile> & { id: string }>;
      words: Table<Word>;
      user_stats: Table<UserStats>;
      user_word_progress: Table<UserWordProgress>;
      example_sentences: Table<ExampleSentence>;
      word_sets: Table<WordSet>;
      word_set_items: Table<WordSetItem>;
      game_sessions: Table<GameSession>;
      grammar_lessons: Table<GrammarLesson>;
      grammar_patterns: Table<GrammarPattern>;
      grammar_examples: Table<GrammarExample>;
      grammar_questions: Table<GrammarQuestion>;
      user_grammar_progress: Table<UserGrammarProgress>;
      listening_lessons: Table<ListeningLesson>;
      listening_lines: Table<ListeningLine>;
      exam_papers: Table<ExamPaper>;
      exam_attempts: Table<ExamAttempt>;
      shop_items: Table<ShopItem>;
      user_inventory: Table<UserInventory>;
    };
    Views: Record<string, never>;
    Functions: {
      review_word: { Args: { p_word_id: string; p_known: boolean }; Returns: UserWordProgress };
      finish_game: {
        Args: { p_game: GameType; p_set_id: string | null; p_settings: Record<string, unknown>; p_total: number; p_correct: number };
        Returns: GameSession;
      };
      practice_words: {
        Args: { p_set_id: string | null; p_level: number | null; p_filter: string; p_random: boolean; p_limit: number };
        Returns: Word[];
      };
      set_progress: { Args: { p_level: number }; Returns: SetProgress[] };
      level_progress: { Args: Record<string, never>; Returns: LevelProgress[] };
      submit_grammar_quiz: { Args: { p_lesson_id: string; p_answers: Record<string, string> }; Returns: QuizResult[] };
      mark_grammar_completed: { Args: { p_lesson_id: string }; Returns: undefined };
      get_exam_questions: { Args: { p_paper_id: string }; Returns: ExamQuestionPublic[] };
      start_exam: { Args: { p_paper_id: string }; Returns: ExamAttempt };
      submit_exam: { Args: { p_attempt_id: string; p_answers: Record<string, string>; p_auto: boolean }; Returns: ExamAttempt };
      get_exam_review: { Args: { p_attempt_id: string }; Returns: ExamReviewRow[] };
      record_listening_practice: { Args: Record<string, never>; Returns: undefined };
      buy_item: { Args: { p_item_id: string }; Returns: UserStats };
      get_weekly_leaderboard: { Args: { p_limit?: number }; Returns: LeaderboardRow[] };
    };
    Enums: { word_status: WordStatus; game_type: GameType; exam_section: ExamSection; shop_category: ShopCategory };
    CompositeTypes: Record<string, never>;
  };
};
