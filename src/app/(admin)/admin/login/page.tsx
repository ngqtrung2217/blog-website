import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { GitHubSignInButton } from "@/components/github-sign-in-button";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8">
        <p className="font-mono text-sm text-accent" aria-hidden>
          &gt;_
        </p>
        <h1 className="mt-3 text-xl font-semibold tracking-tight">Quản trị</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Đăng nhập bằng GitHub. Chỉ tài khoản được cấp quyền admin mới truy
          cập được khu vực này.
        </p>

        <div className="mt-6">
          <GitHubSignInButton
            label="Đăng nhập bằng GitHub"
            nextPath="/admin"
            className="w-full"
          />
        </div>

        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}
