-- 007 : audit trail. One row per admin action. Written by the server only; admins can read it, nobody can edit or delete it.
create table if not exists audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_name text not null,           -- the team member's name, entered at sign-in
  actor_email text not null,          -- the (possibly shared) account they signed in with
  action text not null,               -- e.g. quiz.create, student.update, attempt.delete
  summary text not null,              -- readable sentence shown on the Activity page
  target_type text,
  target_id text,
  target_label text,
  details jsonb not null default '{}'::jsonb
);
create index if not exists idx_audit_at on audit_log (at desc);
create index if not exists idx_audit_actor on audit_log (actor_name, at desc);

alter table audit_log enable row level security;
create policy audit_admin_read on audit_log for select to authenticated using (true);
revoke all on audit_log from anon, authenticated;
grant select on audit_log to authenticated;
grant select, insert on audit_log to service_role;
