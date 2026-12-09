"use client";

import { LayoutDashboard, LogOut, Menu } from "lucide-react";
import NextLink from "next/link";
import { Link } from "@/i18n/navigation";
import { signOutAction } from "@/actions/auth";
import { Avatar } from "./avatar";
import { GitHubSignInButton } from "./github-sign-in-button";
import { LocaleSwitcher } from "./locale-switcher";

export interface NavItem {
  href: string;
  label: string;
}

export interface HeaderUser {
  displayName: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

export function MobileMenu({
  navItems,
  user,
  labels,
}: {
  navItems: NavItem[];
  user: HeaderUser | null;
  labels: {
    open: string;
    close: string;
    dashboard: string;
    signOut: string;
    signIn: string;
  };
}) {
  return (
    <details className="group relative md:hidden">
      <summary
        aria-label={labels.open}
        className="inline-flex size-9 cursor-pointer list-none items-center justify-center rounded-lg text-muted transition-colors hover:bg-accent-soft hover:text-foreground [&::-webkit-details-marker]:hidden"
      >
        <Menu className="size-4 group-open:hidden" aria-hidden />
        <span className="hidden text-xs font-medium group-open:inline">
          {labels.close}
        </span>
      </summary>

      <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-border bg-card p-2 shadow-xl">
        <nav className="flex flex-col" aria-label="Mobile">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-accent-soft"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="my-2 h-px bg-border" />

        <LocaleSwitcher className="px-3 py-2" />

        <div className="my-2 h-px bg-border" />

        {user ? (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 px-3 py-2">
              <Avatar src={user.avatarUrl} name={user.displayName} className="size-6" />
              <span className="truncate text-sm font-medium">{user.displayName}</span>
            </div>
            {user.isAdmin && (
              <NextLink
                href="/admin"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-accent-soft"
              >
                <LayoutDashboard className="size-4" aria-hidden />
                {labels.dashboard}
              </NextLink>
            )}
            <form action={signOutAction}>
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-accent-soft hover:text-foreground"
              >
                <LogOut className="size-4" aria-hidden />
                {labels.signOut}
              </button>
            </form>
          </div>
        ) : (
          <div className="p-1">
            <GitHubSignInButton label={labels.signIn} className="w-full" />
          </div>
        )}
      </div>
    </details>
  );
}
