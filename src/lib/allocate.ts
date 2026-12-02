/**
 * How many questions each student gets from each section. Mirrors start_exam() in migration 008, so the admin's
 * preview matches what students actually receive.
 *  - a section with its own count (draw) keeps it;
 *  - the exam-wide limit is shared over the other sections in proportion to their size (largest remainder);
 *  - no limit: everything.
 */
export type SectionSize = { pool: number; draw: number | null };

export function allocate(limit: number | null, sections: SectionSize[]): number[] {
  const quotas = sections.map((s) => (s.draw != null ? Math.min(s.draw, s.pool) : s.pool));
  if (limit == null) return quotas;
  const free = sections.map((s, i) => (s.draw == null ? i : -1)).filter((i) => i >= 0);
  const freePool = free.reduce((n, i) => n + sections[i].pool, 0);
  const remaining = Math.max(0, limit - sections.reduce((n, s, i) => n + (s.draw != null ? quotas[i] : 0), 0));
  if (freePool === 0 || remaining >= freePool) return quotas;

  const rems = new Map<number, number>();
  let leftover = remaining;
  for (const i of free) {
    quotas[i] = Math.floor((remaining * sections[i].pool) / freePool);
    rems.set(i, (remaining * sections[i].pool) % freePool);
    leftover -= quotas[i];
  }
  const order = [...free].sort((a, b) => (rems.get(b)! - rems.get(a)!) || a - b);
  for (const i of order) { if (leftover <= 0) break; if (quotas[i] < sections[i].pool) { quotas[i]++; leftover--; } }
  return quotas;
}
