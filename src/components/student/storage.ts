import type { AttemptResult } from "@/lib/types";

/** All storage access is wrapped: private windows / blocked storage must not break the exam. */
const safe = <T,>(fn: () => T, fallback: T): T => { try { return fn(); } catch { return fallback; } };

export type Draft = { reg: string; answers: Record<string, number> };

export const draftKey = (quizId: string) => `quiz_draft_${quizId}`;
const deadlineKey = (quizId: string, reg: string) => `quiz_deadline_${quizId}_${reg}`;
const resultKey = (quizId: string) => `legit_result_${quizId}`;

export const loadDraft = (quizId: string): Draft | null =>
  safe(() => JSON.parse(localStorage.getItem(draftKey(quizId)) || "null"), null);
export const saveDraft = (quizId: string, d: Draft) => safe(() => localStorage.setItem(draftKey(quizId), JSON.stringify(d)), undefined);
export const clearDraft = (quizId: string) => safe(() => localStorage.removeItem(draftKey(quizId)), undefined);

/** Deadline is stored so a refresh cannot reset the clock. */
export function getDeadline(quizId: string, reg: string, minutes: number): number {
  const key = deadlineKey(quizId, reg);
  const existing = safe(() => Number(localStorage.getItem(key)), 0);
  if (existing > 0) return existing;
  const d = Date.now() + minutes * 60_000;
  safe(() => localStorage.setItem(key, String(d)), undefined);
  return d;
}
export const clearDeadline = (quizId: string, reg: string) => safe(() => localStorage.removeItem(deadlineKey(quizId, reg)), undefined);

export const saveResult = (quizId: string, r: AttemptResult) => safe(() => sessionStorage.setItem(resultKey(quizId), JSON.stringify(r)), undefined);
export const loadResult = (quizId: string): AttemptResult | null => safe(() => JSON.parse(sessionStorage.getItem(resultKey(quizId)) || "null"), null);
