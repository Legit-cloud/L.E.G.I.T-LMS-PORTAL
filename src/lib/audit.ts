import { waitUntil } from "@vercel/functions";
import { cookies } from "next/headers";
import { createServiceClient, getAdminUser } from "@/lib/supabase/server";

export const ACTOR_COOKIE = "legit_actor";

export type Actor = { email: string; name: string };
export type AuditEntry = {
  action: string;
  summary: string;
  target_type?: string;
  target_id?: string;
  target_label?: string;
  details?: Record<string, unknown>;
};

export const cleanName = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 40);
export const readActorName = (raw: string | undefined) => {
  try { return cleanName(decodeURIComponent(raw ?? "")); } catch { return ""; }
};

/** Who is acting: the verified account email plus the team member name chosen at sign-in. */
export async function getActor(): Promise<Actor | null> {
  const user = await getAdminUser();
  if (!user) return null;
  return { email: user.email, name: readActorName(cookies().get(ACTOR_COOKIE)?.value) || "Unknown" };
}

/**
 * Record an admin action. Runs after the response is sent, never blocks the admin, and never throws:
 * if the audit table has not been created yet, the failure is only logged.
 */
export function logAudit(actor: Actor, entry: AuditEntry) {
  const task = Promise.resolve(
    createServiceClient().from("audit_log").insert({ actor_name: actor.name, actor_email: actor.email, ...entry })
  ).then(
    ({ error }) => { if (error) console.error("audit log failed:", error.message); },
    (e) => console.error("audit log failed:", e)
  );
  waitUntil(task);
}
