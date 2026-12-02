#!/usr/bin/env node
/**
 * Simulates a class sitting an exam at the same moment and reports how the database copes.
 * Each simulated student does exactly what the real page does: start_exam, a few warnings, then submit_quiz_attempt.
 *
 *   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=... QUIZ_ID=<exam id> \
 *   REG_PREFIX=LEGIT-S3- REG_START=100 STUDENTS=100 node scripts/loadtest.mjs
 *
 * It uses registration numbers REG_PREFIX + (REG_START .. REG_START+STUDENTS-1), so those must exist on the
 * roster first (Students, then Bulk add). The exam must be active. Afterwards delete the test attempts from the
 * exam's Results page and remove the test students. Run it on a TEST exam, not on exam day.
 *
 * Optional: RAMP_SECONDS=5 (spread the starts over this long), THINK_MS=2000, WARNING_RATE=0.2
 */
const { SUPABASE_URL, SUPABASE_ANON_KEY, QUIZ_ID } = process.env;
const N = Number(process.env.STUDENTS ?? 50), START = Number(process.env.REG_START ?? 100);
const PREFIX = process.env.REG_PREFIX ?? "LEGIT-S3-", RAMP = Number(process.env.RAMP_SECONDS ?? 5) * 1000;
const THINK = Number(process.env.THINK_MS ?? 2000), WARN = Number(process.env.WARNING_RATE ?? 0.2);
if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !QUIZ_ID) { console.error("Set SUPABASE_URL, SUPABASE_ANON_KEY and QUIZ_ID."); process.exit(1); }

const timings = { start_exam: [], report_violation: [], submit_quiz_attempt: [] };
const errors = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rpc(name, args) {
  const t = performance.now();
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
    const body = await res.json().catch(() => null);
    timings[name].push(performance.now() - t);
    if (!res.ok) { const m = (body?.message ?? res.statusText).slice(0, 80); errors.set(`${name}: ${m}`, (errors.get(`${name}: ${m}`) ?? 0) + 1); return null; }
    return body;
  } catch (e) { timings[name].push(performance.now() - t); const m = `${name}: ${e.message}`; errors.set(m, (errors.get(m) ?? 0) + 1); return null; }
}

async function student(i) {
  const reg = `${PREFIX}${START + i}`;
  await sleep(Math.random() * RAMP);
  const paper = await rpc("start_exam", { p_quiz_id: QUIZ_ID, p_reg_number: reg });
  if (!paper || paper.already_submitted) return;
  await sleep(THINK * (0.5 + Math.random()));
  if (Math.random() < WARN) await rpc("report_violation", { p_quiz_id: QUIZ_ID, p_reg_number: reg, p_kind: "tab_hidden" });
  const answers = {};
  for (const s of paper.sections) for (const q of s.questions) answers[q.id] = q.options[Math.floor(Math.random() * q.options.length)].i;
  await rpc("submit_quiz_attempt", { p_quiz_id: QUIZ_ID, p_student_name: "Load Test", p_reg_number: reg, p_answers: answers, p_reason: "manual" });
}

const pct = (a, p) => (a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor((p / 100) * a.length))] : 0);
const t0 = performance.now();
console.log(`Starting ${N} students on ${new URL(SUPABASE_URL).host}, starts spread over ${RAMP / 1000}s ...`);
await Promise.all(Array.from({ length: N }, (_, i) => student(i)));
console.log(`\nFinished in ${((performance.now() - t0) / 1000).toFixed(1)}s\n`);
console.log("call".padEnd(22), "count".padStart(6), "p50 ms".padStart(8), "p95 ms".padStart(8), "max ms".padStart(8));
for (const [k, v] of Object.entries(timings)) console.log(k.padEnd(22), String(v.length).padStart(6), pct(v, 50).toFixed(0).padStart(8), pct(v, 95).toFixed(0).padStart(8), (v.length ? Math.max(...v) : 0).toFixed(0).padStart(8));
console.log(errors.size ? "\nErrors:" : "\nNo errors.");
for (const [m, c] of errors) console.log(`  ${c} x ${m}`);
