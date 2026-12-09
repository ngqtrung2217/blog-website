import { requireAdmin } from "@/lib/auth";
import { AdminHeader } from "@/components/admin/admin-header";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdmin();

  return (
    <div className="min-h-screen">
      <AdminHeader
        displayName={session.displayName}
        avatarUrl={session.avatarUrl}
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
