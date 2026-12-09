"use client";

import { Link, usePathname } from "@/i18n/navigation";
import type { NavItem } from "@/components/mobile-menu";
import { cn } from "@/lib/utils/cn";

export function NavLinks({
  items,
  className,
  itemClassName,
  activeClassName = "bg-accent-soft text-foreground",
}: {
  items: NavItem[];
  className?: string;
  itemClassName?: string;
  activeClassName?: string;
}) {
  const pathname = usePathname();

  return (
    <nav className={className} aria-label="Main">
      {items.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(itemClassName, active && activeClassName)}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
