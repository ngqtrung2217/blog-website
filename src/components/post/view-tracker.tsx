"use client";

import { useEffect } from "react";

export function ViewTracker({
  postId,
  locale,
}: {
  postId: string;
  locale: string;
}) {
  useEffect(() => {
    const key = `viewed:${postId}:${locale}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage may be unavailable — still count the view.
    }

    fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, locale }),
      keepalive: true,
    }).catch(() => {
      // View counting is best-effort.
    });
  }, [postId, locale]);

  return null;
}
