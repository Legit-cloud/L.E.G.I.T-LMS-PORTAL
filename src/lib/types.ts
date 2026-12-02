export type Quiz = {
  id: string;
  title: string;
  description: string;
  time_limit_minutes: number;
  is_active: boolean;
  created_at: string;
};

export type Section = { id: string; quiz_id: string; title: string; order_index: number };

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

/** Student view of a question (no correct answer, ever). */
export type StudentQuestion = Omit<AdminQuestion, "correct_option"> & { quiz_id: string };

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
};
