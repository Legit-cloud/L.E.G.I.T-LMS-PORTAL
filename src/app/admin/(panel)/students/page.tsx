import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const { data } = await createServerSupabase().from("students").select("*").order("reg_number");
  const rows = data ?? [];
  return (
    <div className="mx-auto max-w-4xl">
      <p className="eyebrow">Roster</p>
      <h1 className="mt-1 text-3xl">Approved students</h1>
      <p className="mt-1">Only these registration numbers can sit an exam. Add rows to the <code className="font-mono text-[13px]">students</code> table in Supabase to approve more.</p>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-n100 text-n900">
            <tr>{["#", "Full Name", "Class", "Gender", "Registration Number"].map((h) => <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((s, i) => (
              <tr key={s.reg_number} className="border-t border-n300/60">
                <td className="px-4 py-3">{i + 1}</td>
                <td className="px-4 py-3 text-n900">{s.full_name}</td>
                <td className="px-4 py-3">{s.class_level}</td>
                <td className="px-4 py-3">{s.gender}</td>
                <td className="px-4 py-3 font-mono text-[14px]">{s.reg_number}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
