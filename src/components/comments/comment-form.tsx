"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import {
  submitCommentAction,
  type CommentActionResult,
} from "@/actions/comments";
import { Avatar } from "@/components/avatar";
import { GitHubSignInButton } from "@/components/github-sign-in-button";
import { cn } from "@/lib/utils/cn";

interface CurrentUser {
  name: string;
  avatarUrl: string | null;
}

export function CommentForm({
  postId,
  parentId = null,
  currentUser = null,
  compact = false,
}: {
  postId: string;
  parentId?: string | null;
  currentUser?: CurrentUser | null;
  compact?: boolean;
}) {
  const t = useTranslations("comments");
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const [state, formAction, pending] = useActionState(
    async (
      _previous: CommentActionResult | null,
      formData: FormData,
    ): Promise<CommentActionResult> => submitCommentAction(formData),
    null,
  );

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  const inputClass =
    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/70 focus:border-accent";

  let feedback = "";
  if (state?.ok) {
    feedback = state.pending ? t("pending") : t("posted");
  } else if (state && !state.ok) {
    feedback = state.error === "rate_limited" ? t("rateLimited") : t("error");
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      className={cn(
        "rounded-xl border border-border bg-card p-5",
        compact && "border-0 bg-transparent p-0",
      )}
    >
      <input type="hidden" name="postId" value={postId} />
      {parentId && <input type="hidden" name="parentId" value={parentId} />}

      {/* Honeypot: hidden from humans, tempting to bots. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
      >
        <label>
          Website
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
          />
        </label>
      </div>

      {currentUser ? (
        <div className="mb-3 flex items-center gap-2">
          <Avatar
            src={currentUser.avatarUrl}
            name={currentUser.name}
            className="size-6"
          />
          <span className="text-sm text-muted">
            {t("writeAs", { name: currentUser.name })}
          </span>
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">{t("signInPrompt")}</p>
            <GitHubSignInButton
              label={t("signIn")}
              className="shrink-0"
            />
          </div>
          <p className="mb-3 text-xs text-muted">{t("anonymousPrompt")}</p>
          <div className="mb-3 grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
              {t("name")}
              <input
                type="text"
                name="authorName"
                required
                maxLength={80}
                placeholder={t("namePlaceholder")}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
              {t("email")}
              <input
                type="email"
                name="authorEmail"
                required
                maxLength={320}
                placeholder={t("emailPlaceholder")}
                className={inputClass}
              />
            </label>
          </div>
          <p className="mb-3 text-[11px] text-muted">{t("emailNote")}</p>
        </>
      )}

      <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
        {compact ? t("reply") : t("body")}
        <textarea
          name="body"
          required
          minLength={1}
          maxLength={5000}
          rows={compact ? 3 : 4}
          placeholder={
            compact ? t("replyPlaceholder") : t("bodyPlaceholder")
          }
          className={cn(inputClass, "resize-y leading-relaxed")}
        />
      </label>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p
          className={cn(
            "text-xs text-muted",
            state?.ok && "text-emerald-600 dark:text-emerald-400",
          )}
          role="status"
          aria-live="polite"
        >
          {feedback}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {pending ? t("submitting") : t("submit")}
        </button>
      </div>
    </form>
  );
}
