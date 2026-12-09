"use client";

import { Check, Link2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

export function ShareButtons({ title }: { title: string }) {
  const t = useTranslations("post");
  const [copied, setCopied] = useState(false);

  function openShare(baseUrl: string) {
    const url = window.location.href;
    window.open(
      baseUrl.replace("{url}", encodeURIComponent(url)),
      "_blank",
      "noopener,noreferrer",
    );
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors.
    }
  }

  const buttonClass =
    "inline-flex size-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:border-accent/40 hover:text-foreground";

  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-[11px] uppercase tracking-wide text-muted">
        {t("share")}
      </span>

      <button
        type="button"
        onClick={copyLink}
        aria-label={copied ? t("copied") : t("copyLink")}
        title={copied ? t("copied") : t("copyLink")}
        className={buttonClass}
      >
        {copied ? (
          <Check className="size-3.5" aria-hidden />
        ) : (
          <Link2 className="size-3.5" aria-hidden />
        )}
      </button>

      <button
        type="button"
        onClick={() =>
          openShare(
            `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url={url}`,
          )
        }
        aria-label="Share on X"
        title="Share on X"
        className={buttonClass}
      >
        <span
          className="font-mono text-[13px] font-semibold leading-none"
          aria-hidden
        >
          𝕏
        </span>
      </button>

      <button
        type="button"
        onClick={() =>
          openShare(
            "https://www.linkedin.com/sharing/share-offsite/?url={url}",
          )
        }
        aria-label="Share on LinkedIn"
        title="Share on LinkedIn"
        className={buttonClass}
      >
        <span
          className="font-mono text-[13px] font-semibold leading-none"
          aria-hidden
        >
          in
        </span>
      </button>
    </div>
  );
}
