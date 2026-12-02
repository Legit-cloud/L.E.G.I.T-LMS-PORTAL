import type { AttemptResult } from "@/lib/types";

/** All storage access is wrapped: private windows / blocked storage must not break the exam. */
const safe = <T,>(fn: () => T, fallback: T): T => { try { return fn(); } catch { return fallback; } };

export type Draft = { reg: string; answers: Record<string, number> };

export const draftKey = (quizId: string) => `quiz_draft_${quizId}`;
const resultKey = (quizId: string) => `legit_result_${quizId}`;

export const loadDraft = (quizId: string): Draft | null =>
  safe(() => JSON.parse(localStorage.getItem(draftKey(quizId)) || "null"), null);
export const saveDraft = (quizId: string, d: Draft) => safe(() => localStorage.setItem(draftKey(quizId), JSON.stringify(d)), undefined);
export const clearDraft = (quizId: string) => safe(() => localStorage.removeItem(draftKey(quizId)), undefined);

export const saveResult = (quizId: string, r: AttemptResult) => safe(() => sessionStorage.setItem(resultKey(quizId), JSON.stringify(r)), undefined);
export const loadResult = (quizId: string): AttemptResult | null => safe(() => JSON.parse(sessionStorage.getItem(resultKey(quizId)) || "null"), null);
