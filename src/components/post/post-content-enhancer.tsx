"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";

/**
 * Adds a copy button to every code block rendered server-side.
 * The article HTML comes from dangerouslySetInnerHTML, so it is not
 * reconciled by React — DOM augmentation is safe and intentional here.
 */
export function PostContentEnhancer() {
  const t = useTranslations("post");
  const copyLabel = t("copyCode");
  const copiedLabel = t("codeCopied");

  useEffect(() => {
    const blocks = Array.from(
      document.querySelectorAll<HTMLPreElement>(
        "article .prose pre, .prose pre",
      ),
    );

    const listeners: { button: HTMLButtonElement; handler: () => void }[] = [];

    for (const pre of blocks) {
      const parent = pre.parentElement;
      if (!parent || parent.dataset.copyEnhanced === "true") continue;
      parent.dataset.copyEnhanced = "true";

      const wrapper = document.createElement("div");
      wrapper.className = "group relative";
      parent.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);

      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", copyLabel);
      button.textContent = copyLabel;
      button.className =
        "absolute right-3 top-3 rounded-md border border-border bg-card/90 px-2 py-1 font-mono text-[10px] text-muted opacity-0 backdrop-blur transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100";

      const handler = async () => {
        try {
          await navigator.clipboard.writeText(pre.innerText.replace(/\n$/, ""));
          button.textContent = copiedLabel;
          window.setTimeout(() => {
            button.textContent = copyLabel;
          }, 2000);
        } catch {
          // Clipboard unavailable — ignore.
        }
      };

      button.addEventListener("click", handler);
      wrapper.appendChild(button);
      listeners.push({ button, handler });
    }

    return () => {
      for (const { button, handler } of listeners) {
        button.removeEventListener("click", handler);
      }
    };
  }, [copyLabel, copiedLabel]);

  return null;
}
