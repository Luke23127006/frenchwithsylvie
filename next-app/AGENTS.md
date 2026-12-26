<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project Memory

Before exploring or modifying the codebase, read [`docs/README.md`](./docs/README.md) first for fast context on the project structure, routes, stack, and commands. Then read only the deep-dive doc(s) relevant to your task:

- [`docs/architecture.md`](./docs/architecture.md) — Auth (custom JWT, not Supabase Auth), `proxy.ts`, server actions, uploads, QStash, Resend, Realtime notifications, Google OAuth
- [`docs/features.md`](./docs/features.md) — Teacher, student, onboarding, analytics, and notification flows with exact file paths
- [`docs/database.md`](./docs/database.md) — Supabase tables, enums, views, triggers, RPCs, storage buckets, RLS & service-role model
- [`docs/conventions.md`](./docs/conventions.md) — Env vars, CLI/test commands, coding conventions, and known legacy/gotcha items
- [`docs/feedback-pdfs.md`](./docs/feedback-pdfs.md) — Private teacher feedback PDFs, signed URLs, and cleanup queue

Keep these docs up to date whenever you change architecture, routes, database schema, environment variables, or major features.

