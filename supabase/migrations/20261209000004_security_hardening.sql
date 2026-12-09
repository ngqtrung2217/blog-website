-- =============================================================================
-- Security hardening (Supabase database advisors).
--
-- 1. Pin search_path on trigger functions.
-- 2. Supabase default privileges grant EXECUTE on new functions to anon/
--    authenticated. Revoke that from internal helpers that must never be
--    callable through /rest/v1/rpc.
-- 3. Move is_admin() out of the API-exposed public schema (RLS policies keep
--    working; PostgREST no longer exposes it as an RPC).
--
-- Intentional exceptions (still executable by anon):
--   * submit_comment(...)  — readers post comments through this validated RPC.
--   * increment_view(...)  — anonymous view counting.
-- =============================================================================

-- 1. Fixed search_path ---------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.posts_search_vector_update()
returns trigger
language plpgsql
set search_path = public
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

-- 2. Revoke unintended API access ---------------------------------------------
revoke all on function public.handle_new_user() from anon, authenticated;
revoke all on function public.rls_auto_enable() from anon, authenticated;
revoke all on function public.set_updated_at() from anon, authenticated;
revoke all on function public.posts_search_vector_update() from anon, authenticated;
revoke all on function public.immutable_unaccent(text) from anon, authenticated;

-- 3. Keep is_admin() out of the exposed schema --------------------------------
create schema if not exists private;

grant usage on schema private to anon, authenticated;

alter function public.is_admin() set schema private;

-- Policies call the function by OID, so they keep working. Remove the implicit
-- PUBLIC grant; anon/authenticated retain EXECUTE for RLS evaluation only.
revoke all on function private.is_admin() from public;
