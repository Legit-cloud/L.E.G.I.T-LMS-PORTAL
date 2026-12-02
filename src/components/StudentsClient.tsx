"use client";
import { useMemo, useState } from "react";
import { MagnifyingGlass, PencilSimple, Plus, Trash, UploadSimple, Users, Check, X, ArrowsClockwise, Warning } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/client";
import { audit } from "@/lib/auditClient";

export type Student = { reg_number: string; full_name: string; class_level: string; gender: string | null };

/** SS3 -> S3, JSS1 -> J1, otherwise the first 3 letters/digits. */
export function classCode(cls: string) {
  const c = cls.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (/^SS\d/.test(c)) return "S" + c.slice(2);
  if (/^JSS\d/.test(c)) return "J" + c.slice(3);
  return c.slice(0, 3) || "XX";
}
export function makeReg(cls: string, taken: Set<string>) {
  const code = classCode(cls);
  for (let i = 0; i < 2000; i++) {
    const reg = `LEGIT-${code}-${String(Math.floor(Math.random() * 1000)).padStart(3, "0")}`;
    if (!taken.has(reg)) return reg;
  }
  throw new Error("No free registration numbers left for this class.");
}
const normReg = (r: string) => r.trim().toUpperCase().replace(/\s+/g, "");
const REG_OK = /^[A-Z0-9]+(-[A-Z0-9]+)+$/;
const prettyError = (e: { code?: string; message: string }) =>
  e.code === "23505" ? "That registration number is already used by another student." : e.message;

const GENDERS = ["Female", "Male"];

export default function StudentsClient({ initial }: { initial: Student[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<Student[]>(initial);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const taken = useMemo(() => new Set(rows.map((r) => r.reg_number)), [rows]);

  // add form
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ full_name: "", class_level: "SS3", gender: "Female", reg_number: "" });
  const [busy, setBusy] = useState(false);

  // edit
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Student | null>(null);
  const [toDelete, setToDelete] = useState<Student | null>(null);

  // bulk
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [bulkClass, setBulkClass] = useState("SS3");

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = t ? rows.filter((r) => r.full_name.toLowerCase().includes(t) || r.reg_number.toLowerCase().includes(t) || r.class_level.toLowerCase().includes(t)) : rows;
    return [...list].sort((a, b) => a.reg_number.localeCompare(b.reg_number));
  }, [rows, q]);

  const ok = (text: string) => setMsg({ kind: "ok", text });
  const fail = (text: string) => setMsg({ kind: "error", text });

  async function addOne(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const reg = normReg(form.reg_number || makeReg(form.class_level, taken));
    if (!REG_OK.test(reg)) return fail("Registration number should look like LEGIT-S3-000 (letters and digits separated by dashes).");
    const row: Student = { reg_number: reg, full_name: form.full_name.trim().replace(/\s+/g, " "), class_level: form.class_level.trim().toUpperCase(), gender: form.gender };
    if (!row.full_name) return fail("Enter the student's full name.");
    setBusy(true);
    const { error } = await supabase.from("students").insert(row);
    setBusy(false);
    if (error) return fail(prettyError(error));
    setRows((r) => [...r, row]);
    audit({ action: "student.add", summary: `Added student ${row.full_name} (${row.reg_number})`, target_type: "student", target_id: row.reg_number, target_label: row.full_name });
    setForm({ ...form, full_name: "", reg_number: "" });
    ok(`Added ${row.full_name} (${row.reg_number}).`);
  }

  async function saveEdit() {
    if (!draft || !editing) return;
    setMsg(null);
    const reg = normReg(draft.reg_number);
    if (!REG_OK.test(reg)) return fail("Registration number should look like LEGIT-S3-000.");
    const next: Student = { ...draft, reg_number: reg, full_name: draft.full_name.trim().replace(/\s+/g, " "), class_level: draft.class_level.trim().toUpperCase() };
    if (!next.full_name) return fail("Full name cannot be empty.");
    setBusy(true);
    const { error } = await supabase.from("students").update(next).eq("reg_number", editing);
    setBusy(false);
    if (error) return fail(prettyError(error));
    setRows((r) => r.map((x) => (x.reg_number === editing ? next : x)));
    const was = rows.find((x) => x.reg_number === editing);
    audit({ action: "student.update", summary: `Edited student ${was?.full_name ?? next.full_name}${was && was.reg_number !== next.reg_number ? `: registration number ${was.reg_number} to ${next.reg_number}` : ""}${was && was.full_name !== next.full_name ? `: renamed to ${next.full_name}` : ""}`, target_type: "student", target_id: next.reg_number, target_label: next.full_name, details: { before: was, after: next } });
    setEditing(null); setDraft(null);
    ok(`Saved ${next.full_name}.`);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setBusy(true);
    const { error } = await supabase.from("students").delete().eq("reg_number", toDelete.reg_number);
    setBusy(false);
    if (error) { setToDelete(null); return fail(error.message); }
    setRows((r) => r.filter((x) => x.reg_number !== toDelete.reg_number));
    audit({ action: "student.delete", summary: `Removed student ${toDelete.full_name} (${toDelete.reg_number})`, target_type: "student", target_id: toDelete.reg_number, target_label: toDelete.full_name });
    ok(`Removed ${toDelete.full_name}.`);
    setToDelete(null);
  }

  /** Lines: Full Name, Class, Gender, Reg   (comma, tab or semicolon). Only the name is required. */
  function parseBulk(): { rows: Student[]; problems: string[] } {
    const used = new Set(taken);
    const out: Student[] = [], problems: string[] = [];
    bulkText.split("\n").map((l) => l.trim()).filter(Boolean).forEach((line, i) => {
      if (i === 0 && /^(full\s*name|name)\b/i.test(line)) return; // header row
      const [name, cls, gender, reg] = line.split(/[,\t;]/).map((x) => x.trim());
      if (!name) return;
      const cl = (cls || bulkClass).toUpperCase();
      const g = /^m/i.test(gender || "") ? "Male" : /^f/i.test(gender || "") ? "Female" : null;
      let r = reg ? normReg(reg) : "";
      if (r && !REG_OK.test(r)) { problems.push(`Line ${i + 1}: "${r}" is not a valid registration number.`); return; }
      if (r && used.has(r)) { problems.push(`Line ${i + 1}: ${r} is already used.`); return; }
      if (!r) r = makeReg(cl, used);
      used.add(r);
      out.push({ reg_number: r, full_name: name.replace(/\s+/g, " "), class_level: cl, gender: g });
    });
    return { rows: out, problems };
  }
  const bulk = bulkOpen ? parseBulk() : { rows: [], problems: [] };

  async function addBulk() {
    if (!bulk.rows.length) return;
    setBusy(true); setMsg(null);
    const { error } = await supabase.from("students").insert(bulk.rows);
    setBusy(false);
    if (error) return fail(prettyError(error));
    setRows((r) => [...r, ...bulk.rows]);
    audit({ action: "student.bulk_add", summary: `Added ${bulk.rows.length} students in bulk`, target_type: "student", details: { count: bulk.rows.length } });
    setBulkText(""); setBulkOpen(false);
    ok(`Added ${bulk.rows.length} students.`);
  }

  async function onCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (f) setBulkText(await f.text());
  }

  const input = "input py-1.5";

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search name, number or class" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" />
        </div>
        <button className="btn-secondary gap-2" onClick={() => { setBulkOpen((v) => !v); setAdding(false); }}><UploadSimple size={16} weight="bold" />Bulk add</button>
        <button className="btn-primary gap-2" onClick={() => { setAdding((v) => !v); setBulkOpen(false); }}><Plus size={16} weight="bold" />Add student</button>
      </div>

      {msg && (
        <p role={msg.kind === "error" ? "alert" : "status"} className={`mt-4 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm ${msg.kind === "ok" ? "bg-tint-teal text-teal" : "bg-tint-rose text-danger"}`}>
          {msg.kind === "ok" ? <Check size={18} weight="bold" className="mt-0.5 shrink-0" /> : <Warning size={18} weight="fill" className="mt-0.5 shrink-0" />}{msg.text}
        </p>
      )}

      {adding && (
        <form onSubmit={addOne} className="card mt-4 grid gap-4 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="sn">Full name</label><input id="sn" className="input" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
          <div><label className="label" htmlFor="sc">Class</label><input id="sc" className="input" required value={form.class_level} onChange={(e) => setForm({ ...form, class_level: e.target.value })} placeholder="SS3" /></div>
          <div><label className="label" htmlFor="sg">Gender</label>
            <select id="sg" className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select></div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="sr">Registration number</label>
            <div className="flex gap-2">
              <input id="sr" className="input font-mono uppercase" value={form.reg_number} onChange={(e) => setForm({ ...form, reg_number: e.target.value })} placeholder="Leave empty to generate, e.g. LEGIT-S3-000" />
              <button type="button" className="btn-secondary shrink-0 gap-2" onClick={() => setForm({ ...form, reg_number: makeReg(form.class_level, taken) })}><ArrowsClockwise size={16} weight="bold" />Generate</button>
            </div>
          </div>
          <div className="flex gap-2 sm:col-span-2"><button className="btn-primary" disabled={busy}>{busy ? "Saving" : "Save student"}</button><button type="button" className="btn-secondary" onClick={() => setAdding(false)}>Close</button></div>
        </form>
      )}

      {bulkOpen && (
        <div className="card mt-4 p-5">
          <h3 className="flex items-center gap-2"><Users size={20} weight="duotone" className="text-primary" />Add many students at once</h3>
          <p className="mt-1 text-sm">One student per line: <code className="font-mono text-[13px]">Full Name, Class, Gender, Registration Number</code>. Only the name is required. Missing registration numbers are generated for you.</p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div><label className="label" htmlFor="bc">Default class</label><input id="bc" className="input w-28 py-1.5" value={bulkClass} onChange={(e) => setBulkClass(e.target.value)} /></div>
            <label className="btn-secondary cursor-pointer gap-2"><UploadSimple size={16} weight="bold" />Load a .csv or .txt<input type="file" accept=".csv,.txt,.tsv" className="sr-only" onChange={onCsv} /></label>
          </div>
          <textarea className="input mt-3 font-mono text-[13px]" rows={7} value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder={"Ada Okafor, SS3, Female\nTunde Bello, SS3, Male, LEGIT-S3-555\nChidi Eze"} />
          {bulk.problems.length > 0 && <ul className="mt-3 space-y-1 rounded-xl bg-tint-amber p-3 text-[13px]">{bulk.problems.map((p) => <li key={p}>{p}</li>)}</ul>}
          {bulk.rows.length > 0 && (
            <div className="mt-3 max-h-48 overflow-auto rounded-xl border border-n300/60 text-sm">
              <table className="w-full"><tbody>{bulk.rows.map((r) => <tr key={r.reg_number} className="border-t border-n300/60 first:border-0"><td className="px-3 py-1.5 text-n900">{r.full_name}</td><td className="px-3 py-1.5">{r.class_level}</td><td className="px-3 py-1.5">{r.gender ?? "-"}</td><td className="px-3 py-1.5 font-mono text-[13px]">{r.reg_number}</td></tr>)}</tbody></table>
            </div>
          )}
          <div className="mt-4 flex gap-2"><button className="btn-primary" onClick={addBulk} disabled={busy || !bulk.rows.length}>{busy ? "Adding" : `Add ${bulk.rows.length} student${bulk.rows.length === 1 ? "" : "s"}`}</button><button className="btn-secondary" onClick={() => setBulkOpen(false)}>Close</button></div>
        </div>
      )}

      <p className="mt-5 text-sm">{shown.length} of {rows.length} students. Changing a registration number does not change results already submitted under the old number.</p>
      <ul className="mt-3 space-y-3 md:hidden">
        {shown.map((s) => {
          const isEdit = editing === s.reg_number && draft;
          return (
            <li key={s.reg_number} className="card p-4">
              {isEdit ? (
                <div className="space-y-3">
                  <div><label className="label">Registration number</label><input className={`${input} font-mono uppercase`} value={draft.reg_number} onChange={(e) => setDraft({ ...draft, reg_number: e.target.value })} aria-label="Registration number" /></div>
                  <div><label className="label">Full name</label><input className={input} value={draft.full_name} onChange={(e) => setDraft({ ...draft, full_name: e.target.value })} aria-label="Full name" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="label">Class</label><input className={input} value={draft.class_level} onChange={(e) => setDraft({ ...draft, class_level: e.target.value })} aria-label="Class" /></div>
                    <div><label className="label">Gender</label><select className={input} value={draft.gender ?? ""} onChange={(e) => setDraft({ ...draft, gender: e.target.value })} aria-label="Gender"><option value="">-</option>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select></div>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn-primary flex-1 gap-1 px-3 py-2" onClick={saveEdit} disabled={busy}><Check size={14} weight="bold" />Save</button>
                    <button className="btn-secondary flex-1 gap-1 px-3 py-2" onClick={() => { setEditing(null); setDraft(null); }}><X size={14} weight="bold" />Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-semibold text-n900">{s.full_name}</p>
                  <p className="mt-0.5 font-mono text-[13px]">{s.reg_number}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5"><span className="chip bg-tint-blue text-primary">{s.class_level}</span>{s.gender && <span className="chip bg-n100 text-n700">{s.gender}</span>}</div>
                  <div className="mt-3 flex gap-2 border-t border-n300/60 pt-3">
                    <button className="btn-secondary flex-1 gap-1.5 px-3 py-2" onClick={() => { setEditing(s.reg_number); setDraft({ ...s }); setMsg(null); }}><PencilSimple size={14} weight="bold" />Edit</button>
                    <button className="btn-secondary flex-1 gap-1.5 px-3 py-2 text-danger" onClick={() => setToDelete(s)}><Trash size={14} weight="bold" />Delete</button>
                  </div>
                </>
              )}
            </li>
          );
        })}
        {!shown.length && <li className="card p-6 text-center text-sm">{rows.length ? "No students match your search." : "No students yet. Add one above."}</li>}
      </ul>

      <div className="card mt-3 hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead className="bg-n100 text-n900">
            <tr>{["Registration Number", "Full Name", "Class", "Gender", ""].map((h, i) => <th key={i} className="px-4 py-3 text-left font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((s) => {
              const isEdit = editing === s.reg_number && draft;
              return (
                <tr key={s.reg_number} className="border-t border-n300/60">
                  {isEdit ? (
                    <>
                      <td className="px-4 py-2"><input className={`${input} font-mono uppercase`} value={draft.reg_number} onChange={(e) => setDraft({ ...draft, reg_number: e.target.value })} aria-label="Registration number" /></td>
                      <td className="px-4 py-2"><input className={input} value={draft.full_name} onChange={(e) => setDraft({ ...draft, full_name: e.target.value })} aria-label="Full name" /></td>
                      <td className="px-4 py-2"><input className={`${input} w-24`} value={draft.class_level} onChange={(e) => setDraft({ ...draft, class_level: e.target.value })} aria-label="Class" /></td>
                      <td className="px-4 py-2"><select className={input} value={draft.gender ?? ""} onChange={(e) => setDraft({ ...draft, gender: e.target.value })} aria-label="Gender"><option value="">-</option>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select></td>
                      <td className="whitespace-nowrap px-4 py-2 text-right">
                        <button className="btn-primary mr-2 gap-1 px-3 py-1.5" onClick={saveEdit} disabled={busy}><Check size={14} weight="bold" />Save</button>
                        <button className="btn-secondary gap-1 px-3 py-1.5" onClick={() => { setEditing(null); setDraft(null); }}><X size={14} weight="bold" />Cancel</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 font-mono text-[14px]">{s.reg_number}</td>
                      <td className="px-4 py-3 text-n900">{s.full_name}</td>
                      <td className="px-4 py-3">{s.class_level}</td>
                      <td className="px-4 py-3">{s.gender ?? "-"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button className="mr-4 inline-flex items-center gap-1 text-primary hover:underline" onClick={() => { setEditing(s.reg_number); setDraft({ ...s }); setMsg(null); }}><PencilSimple size={14} weight="bold" />Edit</button>
                        <button className="inline-flex items-center gap-1 text-danger hover:underline" onClick={() => setToDelete(s)}><Trash size={14} weight="bold" />Delete</button>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
            {!shown.length && <tr><td colSpan={5} className="px-4 py-8 text-center">{rows.length ? "No students match your search." : "No students yet. Add one above."}</td></tr>}
          </tbody>
        </table>
      </div>

      {toDelete && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-n900/50 p-5" role="dialog" aria-modal="true">
          <div className="card w-full max-w-md p-6">
            <h3>Remove this student?</h3>
            <p className="mt-2 text-sm">{toDelete.full_name} ({toDelete.reg_number}) will no longer be able to start an exam. Results they already submitted are kept.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => setToDelete(null)}>Cancel</button>
              <button className="btn-danger" onClick={confirmDelete} disabled={busy}>{busy ? "Removing" : "Remove student"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
