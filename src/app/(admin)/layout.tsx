import type { Metadata } from "next";
import { fontVariables } from "@/lib/fonts";
import { cn } from "@/lib/utils/cn";
import "../globals.css";

export const metadata: Metadata = {
  title: {
    default: "Quản trị",
    template: "%s — Quản trị",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={cn(fontVariables, "h-full")} suppressHydrationWarning>
      <body className="min-h-full bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
