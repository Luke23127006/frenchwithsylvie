# System Architecture & Data Flows

## 1. Framework & Rendering Pattern (Next.js 16)

- **App Router with Streaming Shells**: Protected pages (`/dashboard`, `/dashboard/analytics`, `/dashboard/analytics/[studentId]`, `/dashboard/assignment/[id]`, `/student`, `/assignment/[id]`) export `dynamic = "force-dynamic"`, render a static shell immediately, and wrap an async `*Data.tsx` Server Component inside `<Suspense fallback={<*Skeleton />}>` which then passes fetched data to a `*Client.tsx` interactive component.
- **`proxy.ts` (Next.js 16 middleware replacement)**: Located at `next-app/proxy.ts`. Matches `/dashboard/:path*`, `/student/:path*`, and `/assignment/:path*`.
  1. Reads `auth_token` cookie; redirects to `/login?redirect=<pathname>` if absent or invalid (clearing invalid cookie).
  2. If `payload.state === "PENDING"`, redirects to `/onboarding`.
  3. Enforces role boundaries: `student` hitting `/dashboard*` redirects to `/student`; `teacher` hitting `/student*` or `/assignment*` redirects to `/dashboard`.
- **Root Layout (`app/layout.tsx`)**: Wraps children in `ThemeProvider` (light default, `class` strategy, `d` keyboard shortcut outside typing inputs), `HeaderWrapper` (hides `Header` on `/` and `/login`), and `react-hot-toast` `<Toaster position="bottom-right" />`. `Header` is an async Server Component that reads the JWT cookie, loads notification settings, and renders `NotificationFeed`, `ChangePasswordModal`, logout form, and `FeatureTourProvider`.

## 2. Authentication & Authorization Model

> **Critical architectural fact**: This app does **not** use Supabase Auth. All authentication is custom JWT + `public.users`.

- **Password & Login (`lib/actions/auth.ts`)**: Passwords are stored as bcrypt hashes (`bcryptjs`, 10 rounds) on `public.users`. `handleLogin` verifies credentials, signs a 1-day HS256 JWT (`lib/auth.ts`, `jose`, `JWT_SECRET`), sets the `httpOnly`, `sameSite: "lax"` cookie `auth_token`, and validates `redirectUrl` via `sanitizeRedirectUrl` (`lib/redirect.ts`) to prevent open redirects.
- **JWT Payload (`TokenPayload`)**: `{ id, username, full_name, role: "teacher" | "student" | "admin", state: "PENDING" | "COMPLETED" }`.
- **Server Action Wrapper (`lib/safe-action.ts`)**:
  - `createSafeAction(schema, roles, handler)`: Reads & verifies `auth_token`, enforces `roles` (empty array `[]` = any authenticated user), validates input with Zod, creates the server-only admin Supabase client (`lib/supabase-admin.ts`), and returns `{ data?, error?, authError? }`.
  - `createPublicAction(schema, handler)`: Validates input with Zod and provides `createAdminClient()` (used for `handleLogin`).
- **Centralized Server-Only Supabase Client & Authorization**:
  - `lib/supabase-admin.ts` (`createAdminClient()`, guarded with `import "server-only"`): The single lazy-initialized `SupabaseClient<Database>` (`lib/database.types.ts`) using `SUPABASE_SERVICE_ROLE_KEY`, shared across all `lib/actions/`, `lib/queries/`, `lib/services/`, and API routes.
  - `lib/queries/` (`analytics.ts`, `users.ts`): `server-only` read loaders called strictly from Server Components.
  - `lib/actions/`: `"use server"` client-callable Server Actions standardized via `createSafeAction`.
  - `lib/authz.ts` (`requireTeacherAssignmentAccess`, `requireStudentAssignmentAccess`) and `lib/feedback-server.ts` (`requireFeedbackAccess`): Enforce resource ownership (`assignments.created_by === user.id`, with `admin` override) and student assignment membership before reading or mutating data.
  - Browser clients (e.g., `NotificationFeed.tsx` Realtime Broadcast) only use `NEXT_PUBLIC_SUPABASE_ANON_KEY`, which has zero PostgREST table grants once RLS lockdown is applied.

## 3. File Upload & Storage Architecture

Because Next.js Server Actions have body size limits (`10mb` in `next.config.ts`) and upload progress is needed, large files bypass Next.js and upload **directly from the browser to Supabase Storage via XHR PUT**.

### A. Assignments & Submissions (Public Buckets: `assignments`, `submissions`)
1. Client stages files in `MultiAttachmentUploader` (supports drag-and-drop reorder, rename, in-browser audio recording, and client-side image-to-PDF merging via `lib/pdf.ts` + `pdf-lib`).
2. Client calls `uploadAttachmentsToBucket` (`lib/upload.ts`), which calls `getSignedUploadUrls` (`lib/actions/storage.ts`, wrapped in `createSafeAction`, restricting `bucketName` to `"assignments"` or `"submissions"`) and uploads each file via `uploadFileToSignedUrl` (`XMLHttpRequest` `PUT` with progress tracking).
3. Client calls `createAssignment` or `submitSolution` with the resulting attachment metadata.

### B. Teacher Feedback PDFs (Private Bucket: `feedback`)
See [feedback-pdfs.md](./feedback-pdfs.md) for the full specification. Key security flow:
1. `prepareFeedbackUpload` (`lib/actions/feedback.ts`) verifies teacher ownership of the assignment, inserts an unpublished row in `feedback_attachments`, schedules background `cleanupFeedbackFiles()` via `next/server` `after()`, and returns a signed upload URL.
2. Client uploads the PDF via XHR PUT.
3. On "Save Review", `gradeSubmission` -> `saveFeedbackReview` (`lib/feedback-server.ts`) downloads each newly uploaded PDF server-side, validates exact byte length, `%PDF-` magic header, and parseable non-empty pages via `pdf-lib`, sets `verified_at`, and calls the Postgres RPC `save_submission_review` to atomically save grade, rich-text feedback, and published attachment set.
4. Viewing/downloading uses `getFeedbackFileUrl`, which checks teacher ownership or student ownership and issues a **5-minute signed URL** on demand.
5. Deleted rows trigger `queue_feedback_file_cleanup()` into `feedback_storage_cleanup` (delayed at least 125 minutes after creation so upload tokens expire), drained via `after()` and daily Vercel Cron `GET /api/feedback/cleanup`.

## 4. Scheduled Publishing (Upstash QStash)

1. When a teacher creates an assignment with `publishAt`, `createAssignment` inserts it with `is_hidden: true, publish_at: <ISO>` and publishes a delayed JSON message via `@upstash/qstash` (`notBefore: unixSeconds`) targeting `${NEXT_PUBLIC_APP_URL}/api/assignments/publish`.
2. `POST /api/assignments/publish` (`app/api/assignments/publish/route.ts`) verifies the QStash signature via `verifySignatureAppRouter`.
3. **Zombie-event guard**: Skips silently if the assignment was hard-deleted, soft-deleted (`deleted_at !== null`), or already manually unhidden (`is_hidden === false`).
4. Otherwise sets `is_hidden: false, publish_at: null`, inserts `in_app_notifications`, emits Supabase Realtime Broadcast events, and sends Resend emails to opted-in students.

## 5. Notifications, Email & Google OAuth

- **Unified Notification & Email Service (`lib/services/notifications.ts`)**:
  - Exports `notifyNewAssignment`, `notifySubmissionReceived`, and `notifyAssignmentGraded`.
  - Always writes to `public.in_app_notifications` and emits Supabase Realtime Broadcast on `user_notifications_${userId}` (`new_notification`) **regardless of whether `RESEND_API_KEY` is configured**.
  - Sends React Email templates (`emails/NewAssignmentEmail.tsx`, `SubmissionReceivedEmail.tsx`, `AssignmentGradedEmail.tsx`) via Resend only when `RESEND_API_KEY` is set and the recipient has an opted-in linked email.
  - Invoked via Next.js 16 `after()` from Server Actions (`createAssignment`, `submitSolution`, `gradeSubmission`) so serverless lambdas complete background delivery reliably, and awaited directly in `POST /api/assignments/publish`.
  - Base URLs in both services and email templates are normalized via `getAppBaseUrl()` (`lib/app-url.ts`).
- **Manual Google OAuth Email Linking**:
  - `NotificationSettings.tsx` calls `generateOAuthState()` (signs a JWT carrying the user's `id`, `role`, `state`) and redirects the browser to `accounts.google.com/o/oauth2/v2/auth` with `scope=email profile`.
  - `GET /api/auth/google/callback` verifies `state` (falling back to `auth_token` cookie), exchanges the code for a Google token, fetches `/oauth2/v2/userinfo` for the verified email, upserts `user_notification_settings`, and redirects to `/dashboard?success=email_linked` (students are then bounced to `/student` by `proxy.ts`).

## 6. Analytics Calculation Architecture

- **Single source of truth for review status & numeric score**: `lib/submission-review.ts` (`getSubmissionReview`) parses `submissions.grade` (text) and `submissions.feedback` rather than relying on the legacy `numeric_grade` column.
  - Status rules: `missing` (no submission), `graded` (non-empty `grade`), `reviewed` (no grade, non-empty `feedback`), `pending` (submitted, neither grade nor feedback).
  - Numeric grade: valid number `0–100` parsed from `grade`.
- **Overview vs Detailed Report**: Both `getClassOverviewData` (`lib/actions/analytics.ts` + `lib/analytics.ts`) and `StudentDetailedData` compute `average_grade` across the student's full submission history using `getAverageGrade` so class overview and individual reports stay consistent.
