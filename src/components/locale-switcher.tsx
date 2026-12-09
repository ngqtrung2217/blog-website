"use client";

import { useLocale } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils/cn";

export function LocaleSwitcher({ className }: { className?: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function switchTo(nextLocale: "vi" | "en") {
    if (nextLocale === locale) return;
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  }

  return (
    <div
      className={cn(
        "flex items-center gap-1 font-mono text-[11px] uppercase tracking-wide",
        isPending && "opacity-60",
        className,
      )}
      aria-label="Language"
    >
      {(["vi", "en"] as const).map((code, index) => (
        <span key={code} className="flex items-center gap-1">
          {index > 0 && <span className="text-border">/</span>}
          <button
            type="button"
            onClick={() => switchTo(code)}
            className={cn(
              "rounded px-0.5 transition-colors",
              locale === code
                ? "font-semibold text-foreground"
                : "text-muted hover:text-foreground",
            )}
            aria-current={locale === code ? "true" : undefined}
          >
            {code.toUpperCase()}
          </button>
        </span>
      ))}
    </div>
  );
}
