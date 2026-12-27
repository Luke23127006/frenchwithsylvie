# Development Conventions, Testing & Known Gotchas

## 1. Environment Variables (`next-app/.env.local`)

| Variable | Required for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Core | Local (`http://127.0.0.1:54321`) or hosted Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Core | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Core | Server-only; required for uploads, notifications, attachments, feedback PDFs, OAuth callback |
| `JWT_SECRET` | Core | Secret for HS256 `auth_token` signing (`lib/auth.ts`) |
| `CRON_SECRET` | Production / Cron | Bearer token authenticating `GET /api/feedback/cleanup` |
| `NEXT_PUBLIC_APP_URL` | Notifications / QStash | Canonical app URL (defaults to `https://frenchwithsylvie.online` in several routes) |
| `NEXT_PUBLIC_VERCEL_URL` | Fallback URL | Used as fallback in `submissions.ts` |
| `RESEND_API_KEY` | Emails & In-App Notifs* | Resend API key (*see gotcha below) |
| `RESEND_FROM_EMAIL` | Emails | Sender address (defaults to `onboarding@resend.dev`) |
| `GOOGLE_CLIENT_ID` | Google OAuth (server) | Token exchange in `/api/auth/google/callback` |
| `GOOGLE_CLIENT_SECRET` | Google OAuth (server) | Token exchange in `/api/auth/google/callback` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth (client) | Builds OAuth redirect URL in `NotificationSettings.tsx` |
| `QSTASH_TOKEN` | Scheduled Publish | Schedules delayed publish jobs in `createAssignment` |
| `QSTASH_CURRENT_SIGNING_KEY` | Scheduled Publish | Verifies QStash webhook signatures |
| `QSTASH_NEXT_SIGNING_KEY` | Scheduled Publish | Key rotation for QStash webhook verification |

## 2. Local Development & Database Commands

Run all commands from `next-app/`:

```bash
# Local Supabase (Docker required)
npx supabase start
npx supabase status
npx supabase db reset            # Drops local DB, reapplies migrations + supabase/seed.sql
npx supabase migration new <name>
npx supabase migration up
npx supabase db push             # Push migrations to linked remote Supabase

# App development & checks
npm run dev                      # http://localhost:3000
npm run typecheck                # tsc --noEmit
npm run lint                     # eslint
npm run format                   # prettier --write "**/*.{ts,tsx}"
npm run build                    # Next.js production build
npm run test:email <email>       # Send sample Resend emails (scripts/test-email.ts)
```

## 3. Testing Setup

- **Jest (`npm test`)**: Configured in `jest.config.ts` (`ts-jest`, `jest-environment-jsdom`, `dotenv/config`, `@/*` alias, ignores `e2e/`).
  - Unit & component tests in `__tests__/`: `analytics.test.ts`, `auth.test.ts`, `authz.test.ts`, `feedback.test.ts`, `feedback-actions.test.ts`, `notifications-service.test.ts`, `submission-review.test.ts`, `proxy.test.ts`, `layout.test.tsx`, `theme-provider.test.tsx`, `ui-components.test.tsx`, `OnboardingTutorial.test.tsx`, `OnboardingSpotlight.test.tsx`.
  - Fixtures in `__tests__/assets/{audio,pdf}/`.
- **Playwright E2E (`npm run test:e2e`, `npm run test:e2e:ui`)**: Configured in `playwright.config.ts` (Chromium, `baseURL: http://localhost:3000`).
  - Curated CI specs (`.github/workflows/e2e.yml`): `auth.spec.ts`, `actions.spec.ts`, `theme.spec.ts`, `feedback.spec.ts`.
  - Legacy specs needing selector updates for `MultiAttachmentUploader`: `teacher.spec.ts`, `student.spec.ts`, `submission_flow.spec.ts`, `google_link.spec.ts`.
  - Requires local dev server + local Supabase running. Most E2E tests intentionally leave test data in local DB (use `npx supabase db reset` to clean); `e2e/feedback.spec.ts` creates and cleans up its own disposable fixtures.
- **GitHub Actions CI/CD (`.github/workflows/`)**:
  - `ci.yml`: Runs on PRs and pushes to `main` (Node 22) — `typecheck`, `lint`, `jest`, `next build`, and `npm run test:smoke` (`scripts/smoke-check.ts`: blocks `jsdom`/`isomorphic-dompurify` in `.nft.json` server traces + boots built app and checks routes return non-500).
  - `e2e.yml`: Boots local Supabase in Docker (validating all migrations + `seed.sql`), verifies `anon` REST queries to core tables return `401/403` (RLS check), builds the app, and runs the curated Playwright E2E suite.

## 4. Coding Conventions

- **Next.js 16 Rules**: Heed `next-app/AGENTS.md` — Next.js 16 uses `proxy.ts` (not `middleware.ts`), async `cookies()` / `params`, and `after()` from `next/server`. Consult `node_modules/next/dist/docs/` if unsure about Next.js 16 APIs.
- **Server Actions**: Always wrap authenticated mutations/queries in `createSafeAction` (`lib/safe-action.ts`) with Zod schemas and explicit role arrays. Always call `revalidatePath(...)` for affected teacher, student, and analytics routes.
- **Service-Role Safety**: Always obtain the Supabase client via `createAdminClient()` (`lib/supabase-admin.ts`, injected into `createSafeAction`) and verify resource ownership with `lib/authz.ts` or `requireFeedbackAccess` before reading or mutating.
- **HTML Safety**: Rich-text feedback from TipTap is stored as HTML and must be sanitized with `sanitizeFeedbackHtml` (`lib/sanitize-html.ts`, zero-dependency server-safe allowlist sanitizer — do NOT import `isomorphic-dompurify`/`jsdom` in Server Components or Server Actions as `jsdom` crashes Vercel Serverless functions).
- **Adding UI Components & Styling**: Use shadcn/ui (`npx shadcn@latest add <component>`) and semantic OKLCH CSS variables from `app/globals.css` (`bg-background`, `bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `bg-brand-coral-soft`, `bg-brand-sun-soft`, `bg-success-soft`) — avoid hardcoded `bg-white`, `slate-*`, `blue-*`, or `indigo-*` classes so both Light and Dark mode stay consistent. For icons, use `@phosphor-icons/react` in Client Components and `@phosphor-icons/react/ssr` in Server Components (`weight="regular"` for controls, `weight="duotone"` for highlights). For motion and glass surfaces, use `motion/react` (wrapped globally by `MotionProvider` with `reducedMotion="user"`), shared `SlidingPills` (`components/ui/sliding-pills.tsx`), and `.glass-header` / `.glass-surface` / `.glass-popover` strictly on floating chrome (never on scrolling table rows). In CSS, always write `-webkit-backdrop-filter` **before** standard `backdrop-filter` (otherwise Tailwind v4's LightningCSS drops `backdrop-filter`).

## 5. Known Gotchas & Legacy Items

Keep these in mind when modifying existing code:

1. **Legacy Two-Phase Columns (DB schema intentionally kept until prod backfill verified)**:
   - `submissions.file_url` and `submissions.audio_url` are kept populated because of `CHECK (file_url IS NOT NULL OR audio_url IS NOT NULL)` (`submissions_has_file_or_audio`), even though `submission_attachments` is the current multi-file table.
   - `assignments.file_url` and `assignments.audio_urls` remain as fallbacks in `AssignmentReviewHeader.tsx` / `TeacherReviewClient.tsx`, while `assignment_attachments` is the current multi-file table.
   - `submissions.numeric_grade` can be stale for older rows; analytics intentionally parses `submissions.grade` via `lib/submission-review.ts`. `public.student_analytics_view` is unused.
2. **Temporarily Disabled / Coming Soon UI**:
   - `<PrintButton />` (`components/dashboard/PrintButton.tsx`) in `app/dashboard/analytics/[studentId]/page.tsx` is commented out.
   - `Deadline Reminders` (`notify_deadline_reminder`) in `NotificationSettings.tsx` is disabled ("Coming soon").
   - Student creation / user management has no self-signup or admin UI; accounts are managed directly in `public.users`.
3. **Student Feedback Card Visibility**: `FeedbackCard.tsx` renders the Teacher's Feedback card only when `submission.grade || submission.feedback` is truthy (which holds for all new reviews since a numeric grade is now required by `save_submission_review`).
