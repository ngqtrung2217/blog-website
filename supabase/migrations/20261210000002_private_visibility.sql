-- =============================================================================
-- Private posts + private folders (categories) with inheritance.
--
-- Quy tắc:
--   * category.visibility = 'private'  -> toàn bộ cây con bị ẩn khỏi public.
--   * post thuộc category private      -> bài bị ẩn khỏi public (kể cả post
--                                        đang visibility='public').
--   * post.visibility = 'private'      -> chỉ admin xem được (preview trực tiếp
--                                        bằng URL khi đã đăng nhập admin).
--   * Admin (RLS) luôn đọc được tất cả; public chỉ thấy dữ liệu thật sự public.
-- =============================================================================

alter table public.categories
  add column if not exists visibility text not null default 'public'
  check (visibility in ('public', 'private'));

alter table public.posts
  add column if not exists visibility text not null default 'public'
  check (visibility in ('public', 'private'));

create index if not exists posts_visibility_idx
  on public.posts (visibility, status);

-- Effective publicity of a category (itself + every ancestor must be public).
create or replace function private.is_category_public(p_category_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with recursive chain as (
    select id, parent_id, visibility
    from public.categories
    where id = p_category_id
    union all
    select c.id, c.parent_id, c.visibility
    from public.categories c
    join chain on c.id = chain.parent_id
  )
  select coalesce(bool_and(visibility = 'public'), false) from chain;
$$;

-- Effective publicity of a post.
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
      and (
        p.category_id is null
        or private.is_category_public(p.category_id)
      )
    from public.posts p
    where p.id = p_post_id
  ), false);
$$;

revoke all on function private.is_category_public(uuid) from public;
revoke all on function private.is_post_public(uuid) from public;
grant execute on function private.is_category_public(uuid) to anon, authenticated;
grant execute on function private.is_post_public(uuid) to anon, authenticated;

-- RLS: only truly public rows for non-admins ----------------------------------
drop policy if exists "posts_select_published_or_admin" on public.posts;
create policy "posts_select_public_or_admin"
  on public.posts for select
  to anon, authenticated
  using (private.is_admin() or private.is_post_public(id));

drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories for select
  to anon, authenticated
  using (private.is_admin() or private.is_category_public(id));

drop policy if exists "comments_select_approved_or_admin" on public.comments;
create policy "comments_select_approved_or_admin"
  on public.comments for select
  to anon, authenticated
  using (
    private.is_admin()
    or (status = 'approved' and private.is_post_public(post_id))
  );

-- Search: only public posts, even when an admin session is used ---------------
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

-- View counting: private/out-of-scope posts are ignored ----------------------
create or replace function public.increment_view(p_post_id uuid, p_locale text default 'vi')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_locale text := case when p_locale = 'en' then 'en' else 'vi' end;
begin
  if not private.is_post_public(p_post_id) then
    return;
  end if;

  insert into public.post_views (post_id, view_date, locale, count)
  values (p_post_id, current_date, v_locale, 1)
  on conflict (post_id, view_date, locale)
  do update set count = public.post_views.count + 1;
end;
$$;

-- Comments: cannot be created on a private post ------------------------------
create or replace function public.submit_comment(
  p_post_id uuid,
  p_parent_id uuid,
  p_author_name text,
  p_author_email text,
  p_body text,
  p_website text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_avatar text;
  v_status text;
  v_email text;
  v_recent integer;
  v_comment_id uuid;
  v_parent uuid := p_parent_id;
begin
  if coalesce(btrim(p_website), '') <> '' then
    return null;
  end if;

  if not private.is_post_public(p_post_id) then
    raise exception 'post_not_found';
  end if;

  if p_body is null
     or char_length(btrim(p_body)) < 1
     or char_length(p_body) > 5000 then
    raise exception 'invalid_body';
  end if;

  if v_parent is not null then
    if not exists (
      select 1 from public.comments
      where id = v_parent
        and post_id = p_post_id
        and status = 'approved'
        and parent_id is null
    ) then
      raise exception 'invalid_parent';
    end if;
  end if;

  if v_uid is not null then
    select username, avatar_url into v_name, v_avatar
    from public.profiles
    where id = v_uid;

    v_name := coalesce(nullif(btrim(p_author_name), ''), v_name, 'GitHub user');
    v_status := 'approved';
  else
    v_name := btrim(coalesce(p_author_name, ''));
    v_email := lower(btrim(coalesce(p_author_email, '')));

    if char_length(v_name) < 1 or char_length(v_name) > 80 then
      raise exception 'invalid_name';
    end if;

    if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
      raise exception 'invalid_email';
    end if;

    select count(*) into v_recent
    from public.comments c
    join public.comment_contacts cc on cc.comment_id = c.id
    where lower(cc.email) = v_email
      and c.created_at > now() - interval '1 hour';

    if v_recent >= 5 then
      raise exception 'rate_limited';
    end if;

    v_status := 'pending';
  end if;

  insert into public.comments
    (post_id, parent_id, user_id, author_name, author_avatar_url, body, status)
  values
    (p_post_id, v_parent, v_uid, v_name, v_avatar, btrim(p_body), v_status)
  returning id into v_comment_id;

  if v_uid is null then
    insert into public.comment_contacts (comment_id, email)
    values (v_comment_id, v_email);
  end if;

  return v_comment_id;
end;
$$;
