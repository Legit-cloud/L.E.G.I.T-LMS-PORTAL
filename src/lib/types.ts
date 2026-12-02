export type Quiz = {
  id: string;
  title: string;
  description: string;
  time_limit_minutes: number;
  is_active: boolean;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  max_violations: number;
  require_fullscreen: boolean;
  question_limit?: number | null;
  created_at: string;
};

/** draw_count: questions each student receives from this section's pool (null = all). */
export type Section = { id: string; quiz_id: string; title: string; order_index: number; draw_count: number | null };

/** Admin view of a question (includes the correct answer). */
export type AdminQuestion = {
  id: string;
  section_id: string;
  text: string;
  image_url: string | null;
  options: string[];
  correct_option: number;
  marks: number;
  order_index: number;
};

/**
 * Student view of a question (no correct answer, ever). Options arrive already shuffled for this student;
 * `i` is the option's original index, which is what gets sent back when answering.
 */
export type StudentQuestion = {
  id: string; section_id: string; text: string; image_url: string | null; marks: number;
  options: { i: number; t: string }[];
};

export type StudentPaper = {
  already_submitted?: boolean;
  seconds_left: number;
  violations: number;
  max_violations: number;
  require_fullscreen: boolean;
  sections: { id: string; title: string; questions: StudentQuestion[] }[];
};

export type SectionScore = { section_id: string; section_title: string; score: number; max_score: number };

export type ReviewQuestion = {
  question_id: string;
  text: string;
  image_url: string | null;
  options: string[];
  marks: number;
  correct: number;
  selected: number | null;
};

export type ReviewSection = { section_id: string; section_title: string; questions: ReviewQuestion[] };

export type AttemptResult = {
  attempt_id: string;
  student_name: string;
  reg_number: string;
  total_score: number;
  max_score: number;
  section_scores: SectionScore[];
  review: ReviewSection[];
};

export type Attempt = {
  id: string;
  quiz_id: string;
  student_name: string;
  reg_number: string;
  total_score: number;
  max_score: number;
  section_scores: SectionScore[];
  submitted_at: string;
  violations: number;
  violation_log: { kind: string; at: string }[];
  submit_reason: "manual" | "time" | "violations";
};
