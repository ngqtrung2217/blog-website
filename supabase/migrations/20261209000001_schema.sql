-- =============================================================================
-- Blog schema: posts, profiles, comments, views + security-hardened RPCs
-- Chạy trong Supabase SQL Editor (theo thứ tự 0001 -> 0002 -> 0003).
-- =============================================================================

create extension if not exists unaccent with schema extensions;

-- Immutable wrapper để dùng unaccent trong trigger (giữ index / generated value ổn định)
create or replace function public.immutable_unaccent(input text)
returns text
language sql
immutable
parallel safe
strict
set search_path = extensions, public
as $$ select unaccent(input) $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- posts
-- -----------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title_vi text,
  title_en text,
  excerpt_vi text,
  excerpt_en text,
  content_vi text,
  content_en text,
  cover_image_url text,
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_vector tsvector,
  constraint posts_published_has_content check (
    status = 'draft'
    or (coalesce(btrim(title_vi), '') <> '' and coalesce(btrim(content_vi), '') <> '')
    or (coalesce(btrim(title_en), '') <> '' and coalesce(btrim(content_en), '') <> '')
  ),
  constraint posts_tags_limit check (cardinality(tags) <= 12)
);

create index if not exists posts_status_published_idx
  on public.posts (status, published_at desc nulls last);
create index if not exists posts_tags_idx on public.posts using gin (tags);
create index if not exists posts_search_idx on public.posts using gin (search_vector);

create or replace function public.posts_search_vector_update()
returns trigger
language plpgsql
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('simple', public.immutable_unaccent(
      coalesce(new.title_vi, '') || ' ' || coalesce(new.title_en, '')
    )), 'A') ||
    setweight(to_tsvector('simple', public.immutable_unaccent(
      coalesce(new.excerpt_vi, '') || ' ' || coalesce(new.excerpt_en, '')
    )), 'B') ||
    setweight(to_tsvector('simple', public.immutable_unaccent(
      coalesce(new.content_vi, '') || ' ' || coalesce(new.content_en, '')
    )), 'C');
  return new;
end;
$$;

drop trigger if exists posts_search_vector on public.posts;
create trigger posts_search_vector
before insert or update of title_vi, title_en, excerpt_vi, excerpt_en, content_vi, content_en
on public.posts
for each row execute function public.posts_search_vector_update();

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- profiles (1 dòng / user GitHub; role quyết định quyền admin)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data->>'user_name', ''),
      nullif(new.raw_user_meta_data->>'preferred_username', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), '')
    ),
    nullif(new.raw_user_meta_data->>'avatar_url', '')
  )
  on conflict (id) do update
    set username = coalesce(excluded.username, public.profiles.username),
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert or update of raw_user_meta_data on auth.users
for each row execute function public.handle_new_user();

-- Helper cho RLS: security definer để tránh đệ quy policy trên profiles
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- -----------------------------------------------------------------------------
-- comments (email được tách sang bảng riêng, không bao giờ lộ public)
-- -----------------------------------------------------------------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null check (char_length(btrim(author_name)) between 1 and 80),
  author_avatar_url text,
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  is_author boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'spam')),
  created_at timestamptz not null default now()
);

create index if not exists comments_post_status_idx
  on public.comments (post_id, status, created_at);
create index if not exists comments_parent_idx on public.comments (parent_id);

create table if not exists public.comment_contacts (
  comment_id uuid primary key references public.comments(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

create index if not exists comment_contacts_email_idx
  on public.comment_contacts (lower(email), created_at desc);

-- -----------------------------------------------------------------------------
-- post_views (đếm lượt xem theo ngày/locale, chỉ ghi qua RPC)
-- -----------------------------------------------------------------------------
create table if not exists public.post_views (
  post_id uuid not null references public.posts(id) on delete cascade,
  view_date date not null default current_date,
  locale text not null default 'vi' check (locale in ('vi', 'en')),
  count integer not null default 0 check (count >= 0),
  primary key (post_id, view_date, locale)
);

-- -----------------------------------------------------------------------------
-- RPC: search_posts (tôn trọng RLS vì chạy với quyền invoker)
-- -----------------------------------------------------------------------------
create or replace function public.search_posts(p_query text, p_locale text default 'vi')
returns setof public.posts
language sql
stable
set search_path = public
as $$
  select *
  from public.posts
  where status = 'published'
    and search_vector @@ websearch_to_tsquery('simple', public.immutable_unaccent(coalesce(p_query, '')))
    and (
      (p_locale = 'en'
        and coalesce(btrim(title_en), '') <> ''
        and coalesce(btrim(content_en), '') <> '')
      or (p_locale <> 'en'
        and coalesce(btrim(title_vi), '') <> ''
        and coalesce(btrim(content_vi), '') <> '')
    )
  order by
    ts_rank(search_vector, websearch_to_tsquery('simple', public.immutable_unaccent(coalesce(p_query, '')))) desc,
    published_at desc nulls last
  limit 20;
$$;

-- -----------------------------------------------------------------------------
-- RPC: increment_view
-- -----------------------------------------------------------------------------
create or replace function public.increment_view(p_post_id uuid, p_locale text default 'vi')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_locale text := case when p_locale = 'en' then 'en' else 'vi' end;
begin
  if not exists (
    select 1 from public.posts where id = p_post_id and status = 'published'
  ) then
    return;
  end if;

  insert into public.post_views (post_id, view_date, locale, count)
  values (p_post_id, current_date, v_locale, 1)
  on conflict (post_id, view_date, locale)
  do update set count = public.post_views.count + 1;
end;
$$;

-- -----------------------------------------------------------------------------
-- RPC: submit_comment — cửa duy nhất để tạo comment
--   * GitHub user: auto-approve, lấy tên/avatar từ profile
--   * Ẩn danh: bắt buộc email hợp lệ, status pending, rate-limit 5 comment/giờ/email
--   * Honeypot p_website: bot điền vào thì bỏ qua âm thầm
-- -----------------------------------------------------------------------------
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

  if not exists (
    select 1 from public.posts where id = p_post_id and status = 'published'
  ) then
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
