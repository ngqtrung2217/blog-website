-- rls_auto_enable() is Supabase's event-trigger helper, but it was created with
-- the default PUBLIC EXECUTE grant. It must not be callable through the API.
revoke all on function public.rls_auto_enable() from public;
