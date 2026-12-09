-- =============================================================================
-- Row Level Security + least-privilege grants.
-- Nguyên tắc: public chỉ đọc dữ liệu đã publish/approved; mọi thao tác ghi
-- dữ liệu bài viết/chỉnh sửa comment chỉ dành cho admin (kiểm tra qua RLS).
-- =============================================================================

alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.comment_contacts enable row level security;
alter table public.profiles enable row level security;
alter table public.post_views enable row level security;

-- -----------------------------------------------------------------------------
-- Table privileges (RLS vẫn là lớp kiểm soát chính)
-- -----------------------------------------------------------------------------
revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;

revoke all on public.comments from anon, authenticated;
-- Không grant select * : chỉ các cột an toàn cho public (email nằm bảng khác).
grant select (id, post_id, parent_id, author_name, author_avatar_url, body, is_author, status, created_at)
  on public.comments to anon, authenticated;
grant insert, update, delete on public.comments to authenticated;

revoke all on public.comment_contacts from anon, authenticated;
grant select on public.comment_contacts to authenticated;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

revoke all on public.post_views from anon, authenticated;
grant select on public.post_views to authenticated;

-- -----------------------------------------------------------------------------
-- posts
-- -----------------------------------------------------------------------------
drop policy if exists "posts_select_published_or_admin" on public.posts;
create policy "posts_select_published_or_admin"
  on public.posts for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "posts_admin_insert" on public.posts;
create policy "posts_admin_insert"
  on public.posts for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "posts_admin_update" on public.posts;
create policy "posts_admin_update"
  on public.posts for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "posts_admin_delete" on public.posts;
create policy "posts_admin_delete"
  on public.posts for delete
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- comments
-- -----------------------------------------------------------------------------
drop policy if exists "comments_select_approved_or_admin" on public.comments;
create policy "comments_select_approved_or_admin"
  on public.comments for select
  to anon, authenticated
  using (status = 'approved' or public.is_admin());

-- Public/authenticated comment creation goes through public.submit_comment()
-- (security definer, validation + rate limiting). Only admins may insert rows
-- directly (e.g. author replies).
drop policy if exists "comments_admin_insert" on public.comments;
create policy "comments_admin_insert"
  on public.comments for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "comments_admin_update" on public.comments;
create policy "comments_admin_update"
  on public.comments for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "comments_admin_delete" on public.comments;
create policy "comments_admin_delete"
  on public.comments for delete
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- comment_contacts (email ẩn danh — admin-only)
-- -----------------------------------------------------------------------------
drop policy if exists "comment_contacts_admin_read" on public.comment_contacts;
create policy "comment_contacts_admin_read"
  on public.comment_contacts for select
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
drop policy if exists "profiles_read_own_or_admin" on public.profiles;
create policy "profiles_read_own_or_admin"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

-- Không có policy update: user không thể tự đổi role.
-- Profile được tạo/cập nhật bởi trigger handle_new_user() (security definer).

-- -----------------------------------------------------------------------------
-- post_views (chỉ đọc cho admin; ghi qua increment_view)
-- -----------------------------------------------------------------------------
drop policy if exists "post_views_admin_read" on public.post_views;
create policy "post_views_admin_read"
  on public.post_views for select
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- Function grants
-- -----------------------------------------------------------------------------
grant execute on function public.is_admin() to anon, authenticated;

revoke all on function public.immutable_unaccent(text) from public;
revoke all on function public.set_updated_at() from public;
revoke all on function public.posts_search_vector_update() from public;
revoke all on function public.handle_new_user() from public;

revoke all on function public.search_posts(text, text) from public;
grant execute on function public.search_posts(text, text) to anon, authenticated;

revoke all on function public.increment_view(uuid, text) from public;
grant execute on function public.increment_view(uuid, text) to anon, authenticated;

revoke all on function public.submit_comment(uuid, uuid, text, text, text, text) from public;
grant execute on function public.submit_comment(uuid, uuid, text, text, text, text)
  to anon, authenticated;
