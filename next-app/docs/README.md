# French with Sylvie — Project Memory Index

> **Quick-load context for AI agents and returning developers.**
> Start here at the beginning of a session, then read only the topic doc(s) relevant to your task.

## What This Project Is

**French with Sylvie** (`frenchwithsylvie.online`) is a French language learning and homework management portal with two primary user roles (`teacher`, `student`; `admin` is also supported in auth/analytics checks). Teachers create and schedule multi-attachment assignments, grade submissions with rich-text feedback and private feedback PDFs, and track class/student analytics. Students view assigned work, submit PDFs/images/in-browser audio recordings, and receive realtime in-app and email notifications.

The entire application lives inside `next-app/`.

## Memory Documents

| Document | Read when working on… |
| --- | --- |
| [architecture.md](./architecture.md) | Auth, routing, `proxy.ts`, server actions, uploads, QStash, Resend emails, realtime notifications, Google OAuth, theming |
| [features.md](./features.md) | UI flows, teacher/student portals, onboarding, analytics, multi-attachment uploads, review editor, notifications |
| [database.md](./database.md) | Postgres tables, enums, views, triggers, RPCs, Supabase storage buckets, RLS & service-role access |
| [conventions.md](./conventions.md) | Env vars, local commands, Jest & Playwright tests, Next.js 16 rules, known legacy code & gotchas |
| [feedback-pdfs.md](./feedback-pdfs.md) | Private teacher feedback PDFs, signed URLs, atomic review saves, and cleanup queue details |

## Tech Stack Snapshot

- **Framework**: Next.js `16.2.6` (App Router, `proxy.ts` instead of `middleware.ts`), React `19.2.4`, TypeScript `5`
- **Styling & UI**: Tailwind CSS v4, shadcn/ui (`radix-ui`), `@phosphor-icons/react`, `motion` (`motion/react` with global `reducedMotion="user"`), `Fraunces` + `Plus Jakarta Sans` (`next/font/google`), `next-themes` (`ThemeToggle` + `d` hotkey), `react-hot-toast`
- **Rich Interactions**: `@tiptap/react` (feedback rich text), `recharts` (grade trends), `@dnd-kit/*` (drag-and-drop sorting), `pdf-lib` (image-to-PDF conversion & PDF validation), `react-joyride` (feature tours), `canvas-confetti` (onboarding)
- **Data & Auth**: Supabase (Postgres 17, Storage, Realtime Broadcast), custom HS256 JWT (`jose`) in `auth_token` cookie, `bcryptjs`, `zod` v4
- **Async & Integrations**: Upstash QStash (scheduled publish), Resend + `@react-email/components` (emails), Google OAuth (linking notification email), Vercel Cron (daily feedback cleanup)
- **Testing**: Jest `30` + React Testing Library (`__tests__/`), Playwright (`e2e/`)

## Top-Level Directory Map

```text
frenchwithsylvie/
├── AGENTS.md                        # Root pointer to next-app/AGENTS.md & memory docs
└── next-app/
    ├── AGENTS.md                    # Next.js 16 warning + memory loading instructions
    ├── proxy.ts                     # Route protection, onboarding gate, RBAC redirects
    ├── vercel.json                  # Daily cron -> GET /api/feedback/cleanup
    ├── app/                         # Next.js App Router pages & API route handlers
    │   ├── api/                     # QStash publish webhook, Google OAuth callback, feedback cleanup cron
    │   ├── assignment/[id]/         # Student assignment viewer & submission portal
    │   ├── dashboard/               # Teacher dashboard, assignment review, class & student analytics
    │   ├── login/                   # Credentials login page
    │   ├── onboarding/              # First-login tutorial for PENDING students
    │   └── student/                 # Student dashboard
    ├── components/                  # Shared UI, dashboard/, student/, and shadcn ui/ primitives
    ├── docs/                        # Project memory & feature docs (this folder)
    ├── emails/                      # React Email templates (NewAssignment, SubmissionReceived, AssignmentGraded)
    ├── lib/                         # Auth, typed DB schema, safe-action wrappers, domain helpers, services, queries & actions
    │   ├── actions/                 # Client-callable Server Actions ("use server")
    │   ├── queries/                 # Server-Component-only read loaders ("server-only")
    │   └── services/                # Shared server business services (notifications)
    ├── supabase/                    # Local config, 26 SQL migrations, seed.sql, CLI notes
    ├── __tests__/                   # Jest unit & component tests + test assets
    └── e2e/                         # Playwright E2E specs
```

## Route Map

| Path | Role / Access | Key Entry Files |
| --- | --- | --- |
| `/` | Public | `app/page.tsx` |
| `/login` | Public | `app/login/page.tsx` |
| `/onboarding` | Authenticated `student` (`state === 'PENDING'`) | `app/onboarding/page.tsx`, `components/OnboardingTutorial.tsx` |
| `/student` | `student` | `app/student/page.tsx`, `StudentDashboardClient.tsx` |
| `/assignment/[id]` | `student` (must be assigned & not hidden) | `app/assignment/[id]/page.tsx`, `StudentPortalClient.tsx` |
| `/dashboard` | `teacher` | `app/dashboard/page.tsx`, `DashboardClient.tsx` |
| `/dashboard/assignment/[id]` | `teacher` | `app/dashboard/assignment/[id]/page.tsx`, `TeacherReviewClient.tsx` |
| `/dashboard/analytics` | `teacher` / `admin` | `app/dashboard/analytics/page.tsx`, `AnalyticsData.tsx` |
| `/dashboard/analytics/[studentId]` | `teacher` / `admin` | `app/dashboard/analytics/[studentId]/page.tsx`, `StudentDetailedData.tsx` |
| `POST /api/assignments/publish` | Upstash QStash signed webhook | `app/api/assignments/publish/route.ts` |
| `GET /api/auth/google/callback` | Google OAuth callback (state JWT / cookie) | `app/api/auth/google/callback/route.ts` |
| `GET /api/feedback/cleanup` | Cron (`Authorization: Bearer $CRON_SECRET`) | `app/api/feedback/cleanup/route.ts` |

## Essential Commands (run inside `next-app/`)

```bash
npm run dev          # Start Next.js dev server (http://localhost:3000)
npm run typecheck    # TypeScript check (tsc --noEmit)
npm run lint         # ESLint
npm run db:types     # Regenerate lib/database.types.ts from local Supabase
npm test             # Jest unit & component tests
npm run test:smoke   # Verify server bundle (no jsdom) + live HTTP smoke checks on built app
npm run test:e2e     # Playwright E2E tests (requires local dev server + local Supabase)
npx supabase start   # Start local Supabase (API :54321, DB :54322, Studio :54323)
npx supabase db reset # Reset local DB, apply all migrations + seed.sql
```
