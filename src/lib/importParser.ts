/**
 * Turns the plain text of an exam document into sections, questions, options and correct answers.
 * Pure and dependency-free so it can be tested in Node and used in the browser.
 *
 * Understands:
 *  - section headings:   "Section 1: Algebra", "PART B", "Section A - Reading"
 *  - numbered questions: "1.", "1)", "Q1.", "Question 1:"   (or an unnumbered line ending in "?")
 *  - options:            "A.", "A)", "(a)", "a:"  one per line, or all on one line
 *  - correct answer:     "Answer: B", "Ans: C", "Correct answer: Paris", a trailing * / (correct) / a tick,
 *                        a bold option (**text**, produced from Word), or an answer key at the end
 *                        ("Answers" heading, or a run of "1. B" lines)
 *  - marks:              "[2 marks]" or "(2 marks)" at the end of a question
 */

export type ParsedQuestion = { text: string; options: string[]; correct: number | null; marks: number; number: number | null };
export type ParsedSection = { title: string; questions: ParsedQuestion[] };
export type ParseResult = { sections: ParsedSection[]; warnings: string[] };

const LETTERS = "ABCDEF";
const letterIdx = (c: string) => LETTERS.indexOf(c.toUpperCase());

const RE_SECTION = /^(?:section|part|paper|module)\s+([A-Za-z0-9]{1,4})\b\s*(?:[:\-–—.]\s*(.*))?$/i;
const RE_QUESTION = /^(?:q(?:uestion)?\s*\.?\s*)?(\d{1,3})\s*[.):\-]\s*(\S.*)$/i;
const RE_OPTION = /^\(?([A-Fa-f])\s*[.):\-]\s*(\S.*)$/;
const RE_ANSWER = /^(?:the\s+)?(?:correct\s+|right\s+)?(?:answer|ans|key)\s*(?:is)?\s*[:\-=]?\s*(.+)$/i;
const RE_KEY_HEADER = /^(?:answers?|answer\s*key|marking\s*scheme|mark\s*scheme|solutions?|key)\s*[:\-]?\s*$/i;
const RE_KEY_LINE = /^\d{1,3}\s*[.):\-=]?\s*\(?[A-Fa-f]\)?\s*$/;
const RE_KEY_ITEM = /(\d{1,3})\s*[.):\-=]?\s*\(?([A-Fa-f])\)?(?![A-Za-z0-9])/g;
const RE_EXPLAIN = /^(?:explanation|solution|reason|note|rationale)\s*[:\-]/i;
const MARKERS = /(\s*\(\s*(?:correct|answer|ans)\s*\)\s*$|\s*[✓✔✅]\s*$|\s+\*\s*$)/i; // a star marks the answer only when it stands apart ("Paris *"), so an answer that IS "*" or "*.txt" survives

function stripBold(s: string) { return s.replace(/\*\*/g, "").trim(); }

function splitInlineOptions(line: string): string[] | null {
  if (!/^\(?A\s*[.):]\s/.test(line) || !/\s\(?B\s*[.):]\s/.test(line)) return null;
  const parts = line.split(/(?:^|\s+)\(?([A-F])\s*[.):]\s+/).filter((p) => p !== "");
  const out: string[] = [];
  for (let i = 0; i + 1 < parts.length; i += 2) out.push(`${parts[i]}. ${parts[i + 1]}`);
  return out.length >= 2 ? out : null;
}

export function parseQuestions(raw: string, defaultTitle = "Imported questions"): ParseResult {
  const warnings: string[] = [];
  let lines = raw.replace(/\r/g, "").split("\n").map((l) => l.replace(/ /g, " ").replace(/^[\s•▪◦\-–—]*(?=\*\*|\(?[A-Za-z0-9])/, (m) => (/^[\s]*$/.test(m) ? m : "")).trim());

  // ---- trailing run of bare "1. B" lines at the very end (no "Answers" heading)
  let trailingKey = "";
  {
    let j = lines.length - 1, count = 0, top = -1;
    while (j >= 0) {
      const l = stripBold(lines[j]);
      if (l === "") { j--; continue; }
      const items = l.match(RE_KEY_ITEM)?.length ?? 0;
      const keyish = RE_KEY_LINE.test(l) || (items >= 2 && !/[a-z]{3,}/.test(l.replace(/\b[A-F]\b/g, "")));
      if (keyish) { count += Math.max(items, 1); top = j; j--; } else break;
    }
    if (count >= 3) { trailingKey = lines.slice(top).map(stripBold).join("\n"); lines = lines.slice(0, top); }
  }

  type Draft = { text: string; options: string[]; flagged: number[]; correct: number | null; marks: number; number: number | null; sawBlank: boolean };
  const sections: ParsedSection[] = [];
  let section: ParsedSection | null = null;
  let cur: Draft | null = null;
  let seq = 0;
  const order: ParsedQuestion[] = [];
  let keyBuf: string[] | null = null;

  /**
   * Apply an answer key. A key applies to the section it follows (numbering often restarts per section);
   * if it has more entries than that section has questions, it is a key for the whole exam.
   */
  const applyKey = (text: string) => {
    const items = new Map<number, number>();
    for (const m of text.matchAll(RE_KEY_ITEM)) items.set(Number(m[1]), letterIdx(m[2]));
    if (!items.size) return;
    const secQs = section ? (section as ParsedSection).questions : [];
    const target = items.size > secQs.length ? order : secQs;
    const nums = target.map((q) => q.number);
    const useNumbers = nums.every((n) => n !== null) && new Set(nums).size === nums.length;
    target.forEach((q, idx) => {
      const k = items.get(useNumbers ? (q.number as number) : idx + 1);
      if (k !== undefined && k >= 0 && k < q.options.length) q.correct = k;
    });
  };

  const ensureSection = () => { if (!section) { section = { title: defaultTitle, questions: [] }; sections.push(section); } return section; };
  const finish = () => {
    if (!cur) return;
    const q = cur; cur = null;
    seq++;
    const label = `Question ${q.number ?? seq}`;
    if (q.options.length < 2) { warnings.push(`${label} skipped: fewer than 2 options found ("${q.text.slice(0, 50)}").`); return; }
    if (q.options.length > 6) { warnings.push(`${label}: more than 6 options, extras dropped.`); q.options = q.options.slice(0, 6); }
    let correct = q.correct;
    if (q.flagged.length > 1) { warnings.push(`${label}: more than one option looked correct, please choose.`); correct = null; }
    else if (q.flagged.length === 1) correct = q.flagged[0];
    let text = q.text.trim(), marks = q.marks;
    const m = text.match(/[\[(]\s*(\d{1,2})\s*marks?\s*[\])]\s*$/i);
    if (m) { marks = Math.max(1, Number(m[1])); text = text.replace(m[0], "").trim(); }
    const pq: ParsedQuestion = { text, options: q.options, correct, marks, number: q.number };
    ensureSection().questions.push(pq);
    order.push(pq);
  };

  const addOption = (d: Draft, body: string) => {
    let t = body.trim();
    let correct = /\*\*/.test(t);
    t = stripBold(t);
    const mk = t.match(MARKERS);
    if (mk) { correct = true; t = t.replace(MARKERS, "").trim(); }
    t = t.replace(/^\*\s+(?=\S)/, () => { correct = true; return ""; });
    if (correct) d.flagged.push(d.options.length);
    d.options.push(t);
  };

  let blank = false;
  for (const rawLine of lines) {
    if (rawLine === "") { blank = true; if (cur) (cur as Draft).sawBlank = true; continue; }
    const wasBlank = blank; blank = false;
    const line = rawLine;
    const plain = stripBold(line);

    // answer-key block: collect lines until the next section heading (or the end)
    if (keyBuf) {
      if (RE_SECTION.test(plain) && !RE_QUESTION.test(plain)) { applyKey(keyBuf.join("\n")); keyBuf = null; }
      else { keyBuf.push(plain); continue; }
    }
    if (RE_KEY_HEADER.test(plain) && (cur || order.length)) { finish(); keyBuf = []; continue; }

    // section heading
    const sm = plain.match(RE_SECTION);
    if (sm && !RE_QUESTION.test(plain)) {
      finish();
      const title = (sm[2] && sm[2].trim() ? sm[2].trim() : plain).replace(/[:\-–—]\s*$/, "").trim();
      section = { title, questions: [] };
      sections.push(section);
      continue;
    }

    // inline options "A. x B. y C. z"
    const inline = cur ? splitInlineOptions(plain) : null;
    if (cur && inline) {
      const d: Draft = cur;
      const boldWhole = /\*\*/.test(line);
      for (const o of inline) { const om = o.match(RE_OPTION)!; addOption(d, boldWhole ? om[2] : om[2]); }
      continue;
    }

    // explicit answer line
    const am = cur ? plain.match(RE_ANSWER) : null;
    if (cur && am) {
      const d: Draft = cur;
      const val = am[1].trim().replace(/[.\s]+$/, "");
      const single = val.match(/^\(?([A-Fa-f])\)?(?:[.):\s]|$)/);
      if (single && letterIdx(single[1]) < d.options.length) d.correct = letterIdx(single[1]);
      else {
        const hit = d.options.findIndex((o) => o.toLowerCase() === val.toLowerCase());
        if (hit >= 0) d.correct = hit;
      }
      continue;
    }
    if (cur && RE_EXPLAIN.test(plain)) continue;

    // option line (must be the next letter in sequence)
    const om = plain.match(RE_OPTION) || (/^\*\s*\(?[A-Fa-f]\s*[.):\-]/.test(plain) ? plain.replace(/^\*\s*/, "").match(RE_OPTION) : null);
    if (cur && om) {
      const d: Draft = cur;
      if (letterIdx(om[1]) === d.options.length) {
        const star = /^\*\s*\(?[A-Fa-f]/.test(plain);
        const body = /\*\*/.test(line) ? `**${om[2]}**` : star ? `* ${om[2]}`.replace(/^\* /, "") + " *" : om[2];
        addOption(d, body);
        d.sawBlank = false;
        continue;
      }
    }

    // numbered question
    const qm = plain.match(RE_QUESTION);
    const looksOptionText = cur && (cur as Draft).options.length > 0 && !wasBlank && !qm;
    if (qm && !(cur && (cur as Draft).options.length === 0 && /^\d+$/.test(qm[2]))) {
      finish();
      cur = { text: qm[2], options: [], flagged: [], correct: null, marks: 1, number: Number(qm[1]), sawBlank: false };
      continue;
    }

    // unnumbered question: a line ending in "?" after a finished question (or at the start)
    if (/\?\s*$/.test(plain) && (!cur || (cur as Draft).options.length >= 2)) {
      finish();
      cur = { text: plain, options: [], flagged: [], correct: null, marks: 1, number: null, sawBlank: false };
      continue;
    }

    // continuation lines
    if (cur) {
      const d: Draft = cur;
      if (d.options.length === 0) d.text += "\n" + plain;
      else if (looksOptionText && !d.sawBlank) {
        d.options[d.options.length - 1] += " " + stripBold(plain);
      }
    }
    // otherwise: preamble / instructions, ignored
  }
  finish();

  if (keyBuf) applyKey((keyBuf as string[]).join("\n"));
  if (trailingKey) applyKey(trailingKey);

  const out = sections.filter((s) => s.questions.length);
  const missing = out.flatMap((s) => s.questions).filter((q) => q.correct === null).length;
  if (missing) warnings.push(`${missing} question${missing === 1 ? " has" : "s have"} no detected correct answer. Choose one before importing.`);
  return { sections: out, warnings };
}
