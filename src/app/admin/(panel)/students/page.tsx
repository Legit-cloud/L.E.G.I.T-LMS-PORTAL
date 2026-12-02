import type { Metadata } from "next";
import { createServerSupabase } from "@/lib/supabase/server";
import StudentsClient, { type Student } from "@/components/StudentsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage() {
  const { data } = await createServerSupabase().from("students").select("*").order("reg_number");
  return (
    <div>
      <p className="eyebrow">Roster</p>
      <h1 className="mt-1 text-3xl">Students</h1>
      <p className="mt-1">Only students on this list can start an exam. Changes are saved to the database straight away.</p>
      <StudentsClient initial={(data ?? []) as Student[]} />
    </div>
  );
}
