-- =============================================================================
-- Nested categories (folder-style) for posts, alongside flat tags.
-- Mỗi bài thuộc tối đa 1 danh mục; danh mục lồng nhau tùy ý (chống cycle).
-- =============================================================================

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name_vi text not null check (char_length(btrim(name_vi)) between 1 and 80),
  name_en text not null check (char_length(btrim(name_en)) between 1 and 80),
  description_vi text,
  description_en text,
  parent_id uuid references public.categories(id) on delete cascade,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists categories_parent_idx
  on public.categories (parent_id, position);

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

-- Prevent circular parent chains.
create or replace function public.categories_check_cycle()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_current uuid;
begin
  if new.parent_id is null then
    return new;
  end if;

  if new.parent_id = new.id then
    raise exception 'category_cycle';
  end if;

  v_current := new.parent_id;
  while v_current is not null loop
    if v_current = new.id then
      raise exception 'category_cycle';
    end if;
    select parent_id into v_current from public.categories where id = v_current;
  end loop;

  return new;
end;
$$;

drop trigger if exists categories_check_cycle on public.categories;
create trigger categories_check_cycle
before insert or update of parent_id on public.categories
for each row execute function public.categories_check_cycle();

-- Posts belong to at most one category (folder semantics).
alter table public.posts
  add column if not exists category_id uuid references public.categories(id) on delete set null;

create index if not exists posts_category_idx on public.posts (category_id);

-- RLS + least privilege -------------------------------------------------------
alter table public.categories enable row level security;

revoke all on public.categories from anon, authenticated;
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "categories_admin_insert" on public.categories;
create policy "categories_admin_insert"
  on public.categories for insert
  to authenticated
  with check (private.is_admin());

drop policy if exists "categories_admin_update" on public.categories;
create policy "categories_admin_update"
  on public.categories for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "categories_admin_delete" on public.categories;
create policy "categories_admin_delete"
  on public.categories for delete
  to authenticated
  using (private.is_admin());

revoke all on function public.categories_check_cycle() from public, anon, authenticated;
