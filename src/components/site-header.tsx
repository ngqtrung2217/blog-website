import { ChevronDown, LayoutDashboard, LogOut, Search } from "lucide-react";
import NextLink from "next/link";
import { getTranslations } from "next-intl/server";
import { signOutAction } from "@/actions/auth";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { getSession } from "@/lib/auth";
import { Avatar } from "./avatar";
import { GitHubSignInButton } from "./github-sign-in-button";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileMenu, type HeaderUser, type NavItem } from "./mobile-menu";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const t = await getTranslations("nav");
  const session = await getSession();

  const navItems: NavItem[] = [
    { href: "/posts", label: t("posts") },
    { href: "/tags", label: t("tags") },
    { href: "/about", label: t("about") },
  ];

  const user: HeaderUser | null = session
    ? {
        displayName: session.displayName,
        avatarUrl: session.avatarUrl,
        isAdmin: session.isAdmin,
      }
    : null;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 font-mono text-sm font-semibold tracking-tight"
        >
          <span className="text-accent" aria-hidden>
            &gt;_
          </span>
          <span>{siteConfig.name}</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-accent-soft hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link
            href="/search"
            aria-label={t("search")}
            className="inline-flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-accent-soft hover:text-foreground"
          >
            <Search className="size-4" aria-hidden />
          </Link>

          <LocaleSwitcher className="mr-1 hidden sm:flex" />
          <ThemeToggle />

          {session ? (
            <details className="group relative hidden md:block">
              <summary className="ml-1 flex cursor-pointer list-none items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-accent-soft [&::-webkit-details-marker]:hidden">
                <Avatar
                  src={session.avatarUrl}
                  name={session.displayName}
                  className="size-7"
                />
                <span className="max-w-24 truncate text-sm">
                  {session.displayName}
                </span>
                <ChevronDown
                  className="size-3.5 text-muted transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <div className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-border bg-card p-1 shadow-xl">
                {session.isAdmin && (
                  <NextLink
                    href="/admin"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-accent-soft"
                  >
                    <LayoutDashboard className="size-4" aria-hidden />
                    {t("dashboard")}
                  </NextLink>
                )}
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-accent-soft hover:text-foreground"
                  >
                    <LogOut className="size-4" aria-hidden />
                    {t("signOut")}
                  </button>
                </form>
              </div>
            </details>
          ) : (
            <GitHubSignInButton
              label={t("signIn")}
              className="ml-1 hidden md:inline-flex"
            />
          )}

          <MobileMenu
            navItems={navItems}
            user={user}
            labels={{
              open: t("menu"),
              close: t("closeMenu"),
              dashboard: t("dashboard"),
              signOut: t("signOut"),
              signIn: t("signIn"),
            }}
          />
        </div>
      </div>
    </header>
  );
}
