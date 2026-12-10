import { Eye, FileEdit, FileText, MessageSquare } from "lucide-react";
import Link from "next/link";
import type { DashboardStats } from "@/lib/queries/stats";
import { cn } from "@/lib/utils/cn";

const numberFormatter = new Intl.NumberFormat("vi-VN");

export function StatsCards({
  stats,
  viewsLabel = "30 ngày",
}: {
  stats: DashboardStats;
  viewsLabel?: string;
}) {
  const items = [
    {
      label: "Bài đã đăng",
      value: stats.published,
      icon: FileText,
      href: "/admin/posts",
      highlight: false,
    },
    {
      label: "Bản nháp",
      value: stats.drafts,
      icon: FileEdit,
      href: "/admin/posts",
      highlight: false,
    },
    {
      label: "Comment chờ duyệt",
      value: stats.pendingComments,
      icon: MessageSquare,
      href: "/admin/comments",
      highlight: stats.pendingComments > 0,
    },
    {
      label: `Lượt xem · ${viewsLabel}`,
      value: stats.viewsInRange,
      icon: Eye,
      href: undefined,
      highlight: false,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        const body = (
          <div
            className={cn(
              "h-full rounded-2xl border border-border bg-card p-4 transition-colors",
              item.href && "hover:border-accent/40",
              item.highlight && "border-accent/40",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted">{item.label}</span>
              <Icon
                className={cn(
                  "size-4 text-muted",
                  item.highlight && "text-accent",
                )}
                aria-hidden
              />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight">
              {numberFormatter.format(item.value)}
            </p>
          </div>
        );

        return item.href ? (
          <Link key={item.label} href={item.href} className="block">
            {body}
          </Link>
        ) : (
          <div key={item.label}>{body}</div>
        );
      })}
    </div>
  );
}
