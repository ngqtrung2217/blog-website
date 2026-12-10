-- =============================================================================
-- Phase A: data safety.
--   * post_revisions: snapshot mỗi lần lưu, admin-only.
--   * posts.deleted_at: xoá mềm (thùng rác), public bị ẩn hoàn toàn.
-- =============================================================================

alter table public.posts
  add column if not exists deleted_at timestamptz;

create index if not exists posts_deleted_idx
  on public.posts (deleted_at);

create table if not exists public.post_revisions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  slug text not null,
  title_vi text,
  title_en text,
  excerpt_vi text,
  excerpt_en text,
  content_vi text,
  content_en text,
  cover_image_url text,
  tags text[] not null default '{}',
  category_id uuid references public.categories(id) on delete set null,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  status text not null check (status in ('draft', 'published')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists post_revisions_post_idx
  on public.post_revisions (post_id, created_at desc);

alter table public.post_revisions enable row level security;

revoke all on public.post_revisions from anon, authenticated;
grant select, insert, delete on public.post_revisions to authenticated;

drop policy if exists "revisions_admin_read" on public.post_revisions;
create policy "revisions_admin_read"
  on public.post_revisions for select
  to authenticated
  using (private.is_admin());

drop policy if exists "revisions_admin_insert" on public.post_revisions;
create policy "revisions_admin_insert"
  on public.post_revisions for insert
  to authenticated
  with check (private.is_admin());

drop policy if exists "revisions_admin_delete" on public.post_revisions;
create policy "revisions_admin_delete"
  on public.post_revisions for delete
  to authenticated
  using (private.is_admin());

-- Deleted posts are never public.
create or replace function private.is_post_public(p_post_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select
      p.status = 'published'
      and p.visibility = 'public'
      and p.deleted_at is null
      and (
        p.category_id is null
        or private.is_category_public(p.category_id)
      )
    from public.posts p
    where p.id = p_post_id
  ), false);
$$;

-- Search must also ignore deleted posts (and category inheritance).
create or replace function public.search_posts(p_query text, p_locale text default 'vi')
returns setof public.posts
language sql
stable
set search_path = public
as $$
  select p.*
  from public.posts p
  where p.status = 'published'
    and p.visibility = 'public'
    and p.deleted_at is null
    and (
      p.category_id is null
      or private.is_category_public(p.category_id)
    )
    and p.search_vector @@ websearch_to_tsquery(
      'simple', public.immutable_unaccent(coalesce(p_query, ''))
    )
    and (
      (p_locale = 'en'
        and coalesce(btrim(p.title_en), '') <> ''
        and coalesce(btrim(p.content_en), '') <> '')
      or (p_locale <> 'en'
        and coalesce(btrim(p.title_vi), '') <> ''
        and coalesce(btrim(p.content_vi), '') <> '')
    )
  order by
    ts_rank(
      p.search_vector,
      websearch_to_tsquery('simple', public.immutable_unaccent(coalesce(p_query, '')))
    ) desc,
    p.published_at desc nulls last
  limit 20;
$$;
