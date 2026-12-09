"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/actions/auth";
import { Avatar } from "@/components/avatar";
import { cn } from "@/lib/utils/cn";

const navItems = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/posts", label: "Bài viết" },
  { href: "/admin/categories", label: "Danh mục" },
  { href: "/admin/comments", label: "Bình luận" },
];

export function AdminHeader({
  displayName,
  avatarUrl,
}: {
  displayName: string;
  avatarUrl: string | null;
}) {
  const pathname = usePathname();

  return (
    <header className="border-b border-border bg-card/60">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link
            href="/admin"
            className="font-mono text-sm font-semibold tracking-tight"
          >
            <span className="text-accent" aria-hidden>
              &gt;_
            </span>{" "}
            Quản trị
          </Link>

          <nav className="flex items-center gap-1" aria-label="Quản trị">
            {navItems.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-accent-soft hover:text-foreground",
                    active && "bg-accent-soft text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/vi"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted transition-colors hover:text-foreground"
          >
            Xem site ↗
          </Link>

          <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />

          <div className="flex items-center gap-2">
            <Avatar src={avatarUrl} name={displayName} className="size-7" />
            <span className="hidden max-w-32 truncate text-sm sm:inline">
              {displayName}
            </span>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              className="rounded-lg px-2 py-1 text-xs text-muted transition-colors hover:bg-accent-soft hover:text-foreground"
            >
              Đăng xuất
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
