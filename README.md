# Trung's Notes — Blog Tech & Security (VI/EN)

Blog cá nhân song ngữ Việt/Anh về kỹ thuật phần mềm và bảo mật. Giao diện editorial tối giản, có trang quản trị, comment hai hình thức (GitHub / ẩn danh chờ duyệt), tìm kiếm tiếng Việt không dấu, RSS và dashboard thống kê.

## Stack

- **Next.js 16** (App Router, Turbopack, React Compiler) + TypeScript
- **Tailwind CSS v4** + `@tailwindcss/typography`, next-themes (dark mode)
- **Supabase**: Postgres + Auth (GitHub OAuth) + Row Level Security
- **Cloudflare R2**: ảnh public (cover/inline) + file đính kèm private; upload qua presigned URL admin-only
- **next-intl** (vi / en), **react-markdown** + **Shiki** (syntax highlight), **feed** (RSS)
- Deploy: **Vercel**

## Yêu cầu

- Node.js 20+ (đã test với Node 26)
- npm
- Tài khoản Supabase + GitHub

## Cài đặt local

### 1. Cài dependencies

```bash
npm install
```

### 2. Tạo Supabase project

1. Vào [supabase.com](https://supabase.com) → **New project**.
2. Lấy `Project URL` và **publishable key** tại **Project Settings → API Keys**.
3. Tạo `.env.local` (copy từ `.env.example`):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> Chỉ dùng **publishable key**. Không bao giờ đặt `service_role` key trong biến `NEXT_PUBLIC_*` hay bất kỳ đâu phía client. Toàn bộ quyền hạn được kiểm soát bằng RLS.

### 3. Chạy migrations

**Cách A — Supabase CLI (khuyến nghị):**

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --remote --yes
```

`db push` áp dụng toàn bộ migration trong `supabase/migrations/`. Site bắt đầu **trống** — bạn tự viết bài thật trong admin (không có dữ liệu mẫu).

**Cách B — SQL Editor:** chạy lần lượt đúng thứ tự:

1. `supabase/migrations/20261209000001_schema.sql` — bảng, trigger, RPC
2. `supabase/migrations/20261209000002_rls.sql` — RLS + grants
3. `supabase/migrations/20261209000003_storage.sql` — bucket `post-images` (legacy)
4. Các migration tiếp theo: categories, private visibility, attachments

### 4. Cấu hình Cloudflare R2 (ảnh + file archive)

1. Cloudflare Dashboard → **R2** → tạo 2 bucket:
   - `blog-public` — chứa ảnh cover/inline. Bật public access qua **custom domain** (khuyến nghị) hoặc `r2.dev` (chỉ dev).
   - `blog-archive` — **private**, không bật public access (file đính kèm archive).
2. R2 → **Manage R2 API Tokens** → Create token:
   - Permissions: **Object Read & Write**
   - Buckets: `blog-public` + `blog-archive`
   - Lưu **Account ID**, **Access Key ID**, **Secret Access Key**.
3. CORS cho **cả hai bucket** (Settings → CORS Policy):

```json
[
  {
    "AllowedOrigins": [
      "http://localhost:3000",
      "http://localhost:3001",
      "https://your-domain.com"
    ],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

4. Thêm vào `.env.local` (server-only, **không** dùng `NEXT_PUBLIC_`):

```bash
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=blog-archive
R2_PUBLIC_BUCKET=blog-public
R2_PUBLIC_BASE_URL=https://cdn.example.com
```

Ảnh trong bài dùng URL public của bucket `blog-public`; file đính kèm nằm ở bucket private và chỉ tải được qua `/api/files/:id` khi đăng nhập admin.

### 5. Bật GitHub OAuth

1. GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `https://<project-ref>.supabase.co/auth/v1/callback`
2. Copy **Client ID** và **Client Secret**.
3. Supabase Dashboard → **Authentication → Providers → GitHub**: bật, dán Client ID/Secret.
4. Supabase Dashboard → **Authentication → URL Configuration**
   - Site URL: `http://localhost:3000`
   - Redirect URLs: thêm `http://localhost:3000/**` (sau này thêm domain Vercel/production).
5. Khuyến nghị bảo mật: tắt provider **Email** để chỉ đăng nhập qua GitHub (không có signup bằng mật khẩu).

### 6. Chạy dev

```bash
npm run dev
```

Mở `http://localhost:3000`. `/` tự chuyển về `/vi` (hoặc `/en` theo `Accept-Language`).

### 7. Cấp quyền admin

1. Vào `http://localhost:3000/admin/login`, đăng nhập bằng GitHub (lần đầu sẽ tạo profile).
2. Trong SQL Editor:

```sql
select id, username, role from public.profiles;
update public.profiles set role = 'admin' where username = '<github-username-cua-ban>';
```

3. Đăng nhập lại → vào được `/admin`.

## Tính năng

**Public**
- Song ngữ VI/EN, chuyển ngôn ngữ giữ nguyên trang; bài có bản dịch mới hiện nút chuyển.
- Trang chủ editorial: hero + profile terminal (dữ liệu thật), thống kê, bài nổi bật, category cards, grid bài mới, tag cloud.
- **Danh mục nhiều cấp (folder)**: URL `/{locale}/categories/security/malware-analysis`; trang danh mục hiển thị danh mục con + bài trong cả cây con.
- **Private post & private folder**: bài/folder riêng tư bị ẩn khỏi danh sách, search, RSS, sitemap, OG; folder private ẩn toàn bộ cây con và bài bên trong. URL private trả 404 với khách, admin vẫn preview được khi đăng nhập.
- Bài viết: header editorial, breadcrumb, Markdown + GFM, Shiki (light/dark), TOC sticky, reading progress, copy code, share, related posts, prev/next, author box.
- Tìm kiếm Postgres FTS có `unaccent` — gõ `bao mat` vẫn ra `bảo mật`.
- Comment: GitHub login → hiện ngay; ẩn danh (tên + email) → chờ duyệt; reply 1 cấp; admin reply có badge "Tác giả".
- RSS `/vi/rss.xml`, `/en/rss.xml`; sitemap, robots, hreflang, JSON-LD, OG image động (PNG) cho từng bài.
- Dark mode, responsive, favicon `>_`; empty state được thiết kế cho mọi section (không dùng mock data).

**Admin (`/admin`)**
- Dashboard: bài published/draft, comment chờ duyệt, lượt xem 30 ngày; biểu đồ 14 ngày (SVG) + table view; bài viết gần đây; duyệt comment nhanh.
- Bài viết: CRUD, tabs VI/EN, markdown editor có preview, upload/paste ảnh lên Storage, cover image, tags, category, **public/private**, draft/publish.
- **Danh mục**: cây folder, thêm/sửa/xóa/move, thứ tự, public/private; xóa folder sẽ đưa bài về "Chưa phân loại" (xóa cha sẽ xóa cả cây con).
- **File đính kèm**: upload nhiều file lên R2 private, chèn link/ảnh vào Markdown, tải/xóa; tìm kiếm + lọc bài (kể cả private/draft) và **export JSON backup**.
- **An toàn dữ liệu**: revision history mỗi lần lưu (xem/restore bản cũ); **thùng rác** (xóa mềm + restore/xóa vĩnh viễn); **Backup → R2** một click (JSON đầy đủ vào bucket private, kèm revisions).
- Comment: duyệt / spam / xóa, xem email ẩn danh (admin-only), reply tác giả.

## Bảo mật

- **RLS trên mọi bảng**; public chỉ đọc dữ liệu thật sự public.
- **Private inheritance do RLS đảm bảo**: helper `private.is_post_public` / `private.is_category_public` kiểm tra cả chuỗi cha; private folder ẩn bài con kể cả khi bài đặt `public`.
- Ghi bài viết, duyệt comment, upload ảnh: **chỉ admin** (kiểm tra lại ở RLS, không chỉ UI).
- Email người comment ẩn danh nằm ở bảng `comment_contacts` **admin-only**, không bao giờ lộ qua API public.
- Comment tạo qua RPC `security definer` duy nhất: validate + honeypot + **rate limit 5 comment/giờ/email**; ẩn danh luôn `pending`.
- Chỉ đăng nhập **GitHub OAuth**; email signups đã tắt (không có đăng ký bằng mật khẩu).
- Không dùng service role key trong app; chỉ publishable key.
- CSP nonce cho mọi response, HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy.
- Validate input bằng zod ở server actions; chống open redirect ở `/auth/callback`; comment render dạng plain text (không HTML).
- **R2**: credentials server-only; presigned upload chỉ cấp cho admin; bucket archive **private**; tải file qua route check admin (404 với khách); chặn MIME nguy hiểm (HTML/SVG/JS), ảnh public giới hạn 15MB, file archive 200MB.
- `profiles.role` không có policy update → user không thể tự nâng quyền.

> Lưu ý: `NEXT_PUBLIC_*` key là công khai theo thiết kế. Bảo mật thật nằm ở RLS + server-side checks.

## Deploy Vercel

1. Push repo lên GitHub.
2. Vercel → **Add New Project** → import repo.
3. Thêm Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` = domain thật (vd. `https://notes.example.com`)
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_BUCKET`, `R2_PUBLIC_BASE_URL`
4. Deploy.
5. Supabase → Authentication → URL Configuration:
   - Site URL = domain thật
   - Redirect URLs thêm `https://*.vercel.app/**` và `https://<domain>/**`
6. Nếu đổi domain, cập nhật Homepage URL của GitHub OAuth App.

## Scripts

```bash
npm run dev     # dev server
npm run build   # production build
npm run lint    # eslint
npm start       # chạy bản build
```

## Cấu trúc

```
src/
├── app/(site)/[locale]/...    # public site (vi/en)
├── app/(admin)/admin/...      # admin (login + panel được guard)
├── app/auth/callback/         # OAuth callback
├── app/api/views/             # beacon đếm lượt xem
├── actions/                   # server actions (posts, comments, auth)
├── components/                # UI + admin
├── lib/{supabase,queries,...} # data layer
├── proxy.ts                   # Next 16 Proxy: locale + Supabase session + CSP nonce
└── i18n/                      # next-intl routing/navigation/request
supabase/migrations/*.sql      # schema, RLS, storage, categories, private visibility, attachments
messages/{vi,en}.json          # UI strings
```

## Ghi chú

- Slug dùng chung cho cả VI/EN (một bài một URL slug, nội dung theo locale).
- Bài có thể chỉ publish một ngôn ngữ; locale thiếu nội dung sẽ ẩn bài đó.
- Ẩn/private: `draft` chưa đăng; `visibility=private` là bài đã đăng nhưng chỉ admin xem; folder private ẩn cả cây con.
- Site không có dữ liệu mẫu; mọi nội dung đều do bạn tạo trong admin. Empty state được thiết kế sẵn.
- Style tham khảo các blog OSS: tailwind-nextjs-starter-blog (home/latest list), overreacted.io (article typography), leerob.io (header/actions) — không copy code.
- Next.js 16 dùng `proxy.ts` thay cho `middleware.ts`.
