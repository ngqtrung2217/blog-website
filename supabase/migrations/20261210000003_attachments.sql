-- =============================================================================
-- Private archive attachments backed by Cloudflare R2 (S3-compatible).
-- Metadata lives in Postgres; objects live in a PRIVATE R2 bucket and are
-- only downloadable by an admin session through /api/files/:id.
-- =============================================================================

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  storage_key text not null unique
    check (storage_key ~ '^archive/[0-9]{4}/[0-9]{2}/[0-9a-f-]{36}\.[a-z0-9]{1,8}$'),
  file_name text not null
    check (char_length(btrim(file_name)) between 1 and 200),
  mime_type text not null
    check (char_length(mime_type) between 3 and 150),
  size_bytes bigint not null
    check (size_bytes >= 0 and size_bytes <= 209715200),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists attachments_post_idx
  on public.attachments (post_id, created_at);

alter table public.attachments enable row level security;

revoke all on public.attachments from anon, authenticated;
grant select, insert, update, delete on public.attachments to authenticated;

drop policy if exists "attachments_admin_read" on public.attachments;
create policy "attachments_admin_read"
  on public.attachments for select
  to authenticated
  using (private.is_admin());

drop policy if exists "attachments_admin_insert" on public.attachments;
create policy "attachments_admin_insert"
  on public.attachments for insert
  to authenticated
  with check (private.is_admin());

drop policy if exists "attachments_admin_delete" on public.attachments;
create policy "attachments_admin_delete"
  on public.attachments for delete
  to authenticated
  using (private.is_admin());

-- No update policy: attachments are immutable metadata; delete + re-upload.
