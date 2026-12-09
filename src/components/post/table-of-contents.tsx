"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { TocItem } from "@/lib/utils/toc";
import { cn } from "@/lib/utils/cn";

export function TableOfContents({ items }: { items: TocItem[] }) {
  const t = useTranslations("post");
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => Boolean(element));

    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top,
          );

        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-96px 0px -70% 0px", threshold: [0, 1] },
    );

    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [items]);

  if (items.length < 2) return null;

  return (
    <nav aria-label={t("onThisPage")} className="text-sm">
      <p className="mb-3 font-mono text-[11px] uppercase tracking-wider text-muted">
        {t("onThisPage")}
      </p>
      <ul className="space-y-1.5 border-l border-border">
        {items.map((item) => (
          <li key={item.id} className={item.depth === 3 ? "pl-4" : ""}>
            <a
              href={`#${item.id}`}
              className={cn(
                "-ml-px block border-l-2 border-transparent py-0.5 pl-3 text-[13px] leading-snug text-muted transition-colors hover:text-foreground",
                activeId === item.id &&
                  "border-accent text-foreground",
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
