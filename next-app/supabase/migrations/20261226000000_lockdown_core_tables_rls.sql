-- Phase 1 RLS lockdown:
-- This app uses custom HS256 JWTs verified in Next.js server actions/routes
-- rather than Supabase Auth. Direct anon/authenticated PostgREST access to
-- application tables must be completely revoked so all DB operations run
-- exclusively via SUPABASE_SERVICE_ROLE_KEY after JWT + ownership checks.
--
-- DEPLOYMENT ORDER: Deploy the updated Next.js application (which uses
-- SUPABASE_SERVICE_ROLE_KEY in createSafeAction/createPublicAction) BEFORE
-- applying this migration to production.

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.users FROM anon, authenticated;
GRANT ALL ON public.users TO service_role;

ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.assignments FROM anon, authenticated;
GRANT ALL ON public.assignments TO service_role;

ALTER TABLE public.assignment_assignees ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.assignment_assignees FROM anon, authenticated;
GRANT ALL ON public.assignment_assignees TO service_role;

ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.submissions FROM anon, authenticated;
GRANT ALL ON public.submissions TO service_role;

REVOKE ALL ON public.assignment_attachments FROM anon, authenticated;
GRANT ALL ON public.assignment_attachments TO service_role;

REVOKE ALL ON public.submission_attachments FROM anon, authenticated;
GRANT ALL ON public.submission_attachments TO service_role;

REVOKE ALL ON public.user_notification_settings FROM anon, authenticated;
GRANT ALL ON public.user_notification_settings TO service_role;

REVOKE ALL ON public.student_analytics_view FROM anon, authenticated;
GRANT SELECT ON public.student_analytics_view TO service_role;
