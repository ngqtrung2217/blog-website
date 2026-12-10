import "server-only";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { hasSupabaseAuthCookie } from "@/lib/supabase/auth-cookies";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export interface SessionInfo {
  user: User;
  profile: Profile | null;
  displayName: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

/**
 * Load the authenticated user + profile once per request.
 * Always uses auth.getUser() (validated by the Supabase Auth server) —
 * never trust getSession() on the server.
 */
export const getSession = cache(async (): Promise<SessionInfo | null> => {
  const cookieStore = await cookies();

  // Anonymous visitors: no session cookie → skip Supabase Auth round-trips.
  if (
    !hasSupabaseAuthCookie(
      cookieStore.getAll().map((cookie) => cookie.name),
    )
  ) {
    return null;
  }

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profileData } = await supabase
    .from("profiles")
    .select("id, username, avatar_url, role")
    .eq("id", user.id)
    .maybeSingle();

  const profile = (profileData as Profile | null) ?? null;
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;

  const metaName = [metadata.user_name, metadata.preferred_username, metadata.name]
    .find((value): value is string => typeof value === "string" && value.trim() !== "");

  const displayName =
    profile?.username?.trim() ||
    metaName ||
    user.email?.split("@")[0] ||
    "User";

  const avatarUrl =
    profile?.avatar_url ||
    (typeof metadata.avatar_url === "string" ? metadata.avatar_url : null);

  return {
    user,
    profile,
    displayName,
    avatarUrl,
    isAdmin: profile?.role === "admin",
  };
});

/** Guard for admin layouts/actions. Redirects non-admins to the login page. */
export async function requireAdmin(): Promise<SessionInfo> {
  const session = await getSession();
  if (!session || !session.isAdmin) {
    redirect("/admin/login");
  }
  return session;
}
