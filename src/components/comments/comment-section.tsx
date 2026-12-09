import { getTranslations } from "next-intl/server";
import { getSession } from "@/lib/auth";
import {
  buildCommentThreads,
  getApprovedComments,
} from "@/lib/queries/comments";
import type { Locale } from "@/lib/types";
import { CommentForm } from "./comment-form";
import { CommentItem } from "./comment-item";

export async function CommentSection({
  postId,
  locale,
}: {
  postId: string;
  locale: Locale;
}) {
  const t = await getTranslations({ locale, namespace: "comments" });
  const comments = await getApprovedComments(postId);
  const session = await getSession();
  const threads = buildCommentThreads(comments);

  const currentUser = session
    ? { name: session.displayName, avatarUrl: session.avatarUrl }
    : null;

  return (
    <section id="comments" className="mt-16 border-t border-border pt-10">
      <h2 className="text-xl font-semibold tracking-tight">
        {t("count", { count: comments.length })}
      </h2>

      <div className="mt-5">
        <CommentForm postId={postId} currentUser={currentUser} />
      </div>

      <div className="mt-10 space-y-8">
        {threads.length === 0 ? (
          <p className="text-sm text-muted">{t("empty")}</p>
        ) : (
          threads.map((thread) => (
            <div key={thread.id}>
              <CommentItem
                comment={thread}
                locale={locale}
                postId={postId}
                currentUser={currentUser}
                canReply={Boolean(currentUser)}
              />
              {thread.replies.length > 0 && (
                <div className="mt-5 space-y-5 border-l border-border pl-5 sm:ml-4 sm:pl-8">
                  {thread.replies.map((reply) => (
                    <CommentItem
                      key={reply.id}
                      comment={reply}
                      locale={locale}
                      postId={postId}
                      currentUser={currentUser}
                      canReply={false}
                    />
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
