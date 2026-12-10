/**
 * Supabase SSR stores the session in `sb-<project-ref>-auth-token` cookies
 * (possibly chunked with `.0`, `.1`, ...). If none are present, there is no
 * session worth refreshing or validating — skip the network round-trips.
 */
export function hasSupabaseAuthCookie(names: string[]): boolean {
  return names.some(
    (name) => name.startsWith("sb-") && name.includes("-auth-token"),
  );
}
