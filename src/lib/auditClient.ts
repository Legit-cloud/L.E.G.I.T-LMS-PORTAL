/** Fire-and-forget audit entry from the browser. The server adds who did it and checks the session. */
export function audit(entry: { action: string; summary: string; target_type?: string; target_id?: string; target_label?: string; details?: Record<string, unknown> }) {
  fetch("/api/admin/audit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry), keepalive: true }).catch(() => {});
}
