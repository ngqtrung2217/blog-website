import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/avatar";
import type { Comment, Locale } from "@/lib/types";
import { formatDate } from "@/lib/utils/date";
import { CommentForm } from "./comment-form";

interface CurrentUser {
  name: string;
  avatarUrl: string | null;
}

export async function CommentItem({
  comment,
  locale,
  postId,
  currentUser,
  canReply,
}: {
  comment: Comment;
  locale: Locale;
  postId: string;
  currentUser: CurrentUser | null;
  canReply: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "comments" });

  return (
    <article className="flex gap-3">
      <Avatar
        src={comment.author_avatar_url}
        name={comment.author_name}
        className="size-8"
      />
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">{comment.author_name}</span>
          {comment.is_author && (
            <span className="rounded-full border border-accent/40 bg-accent-soft px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-accent">
              {t("authorBadge")}
            </span>
          )}
          <time
            className="font-mono text-[11px] text-muted"
            dateTime={comment.created_at}
          >
            {formatDate(comment.created_at, locale)}
          </time>
        </header>

        <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">
          {comment.body}
        </p>

        {canReply && (
          <details className="mt-2">
            <summary className="cursor-pointer text-xs text-muted transition-colors hover:text-foreground">
              {t("reply")}
            </summary>
            <div className="mt-3">
              <CommentForm
                postId={postId}
                parentId={comment.id}
                currentUser={currentUser}
                compact
              />
            </div>
          </details>
        )}
      </div>
    </article>
  );
}
