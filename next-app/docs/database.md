# Database Schema, Storage & Security Model

Migrations live in `next-app/supabase/migrations/` (26 chronological files from `20260606000000` through `20260913000000`). Local Postgres version is **17** (`supabase/config.toml`).

## 1. Custom Enum Types

- `public.onboarding_state`: `'PENDING' | 'COMPLETED'`
- `public.submission_format_type`: `'DOCUMENT' | 'AUDIO' | 'BOTH'`

## 2. Tables

### `public.users`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | Default `uuid_generate_v4()` |
| `username` | `varchar(50)` UNIQUE NOT NULL | Login identifier |
| `password_hash` | `text` NOT NULL | bcrypt hash |
| `full_name` | `varchar(100)` NOT NULL | Display name |
| `role` | `varchar(20)` | Default `'student'` (`'teacher'`, `'student'`, `'admin'`); indexed (`idx_users_role`) |
| `state` | `onboarding_state` NOT NULL | Default `'PENDING'` |
| `created_at` | `timestamptz` | Default `CURRENT_TIMESTAMP` |

### `public.assignments`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | Default `uuid_generate_v4()` |
| `title` | `varchar(255)` NOT NULL | |
| `file_url` | `text` NULL | Legacy single document URL (nullable since `20260614`) |
| `audio_urls` | `text[]` | Legacy audio URL array, default `'{}'` |
| `submission_format` | `submission_format_type` NOT NULL | Default `'DOCUMENT'` (new assignments pass `'BOTH'`) |
| `created_by` | `uuid` FK -> `users(id)` `ON DELETE SET NULL` | Indexed (`idx_assignments_created_by`) |
| `is_hidden` | `boolean` | Default `false` (set `true` while scheduled) |
| `publish_at` | `timestamptz` NULL | Scheduled publish timestamp; cleared on publish |
| `deleted_at` | `timestamptz` NULL | Soft-delete timestamp (Trash) |
| `created_at` | `timestamptz` | Default `CURRENT_TIMESTAMP` |

### `public.assignment_assignees`
- Composite PK: `(assignment_id, student_id)`
- Both columns reference `assignments(id)` and `users(id)` with `ON DELETE CASCADE`.

### `public.assignment_attachments`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | Default `gen_random_uuid()` |
| `assignment_id` | `uuid` NOT NULL FK -> `assignments(id)` `ON DELETE CASCADE` | |
| `file_name` | `varchar` NOT NULL | |
| `file_url` | `text` NOT NULL | Public URL in `assignments` bucket |
| `file_type` | `varchar` NOT NULL | `CHECK (file_type IN ('document', 'audio'))` |
| `order_index` | `integer` NOT NULL | Default `0` |
| `created_at` | `timestamptz` | Default `CURRENT_TIMESTAMP` |

### `public.submissions`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | Default `uuid_generate_v4()` |
| `assignment_id` | `uuid` NOT NULL FK -> `assignments(id)` `ON DELETE CASCADE` | Indexed (`idx_submissions_assignment_id`) |
| `student_id` | `uuid` FK -> `users(id)` `ON DELETE CASCADE` | Primary student link |
| `student_name` | `varchar(100)` NOT NULL | Denormalized / legacy display name |
| `file_url` | `text` NULL | Legacy column; maintained in two-phase rollout |
| `audio_url` | `text` NULL | Legacy column; constraint `submissions_has_file_or_audio` requires `file_url IS NOT NULL OR audio_url IS NOT NULL` |
| `grade` | `varchar` NULL | Source of truth for saved score (`0`–`100`) |
| `numeric_grade` | `decimal(5,2)` NULL | Updated by `save_submission_review`; analytics parses `grade` directly as source of truth |
| `feedback` | `text` NULL | TipTap HTML (sanitized on render via DOMPurify) |
| `submitted_at` | `timestamptz` | Default `CURRENT_TIMESTAMP` |

### `public.submission_attachments`
- Same structure as `assignment_attachments` (`id`, `submission_id` FK `ON DELETE CASCADE`, `file_name`, `file_url`, `file_type`, `order_index`, `created_at`), without the `file_type` CHECK constraint.

### `public.feedback_attachments`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | Default `gen_random_uuid()` |
| `submission_id` | `uuid` NOT NULL FK -> `submissions(id)` `ON DELETE CASCADE` | Indexed |
| `uploaded_by` | `uuid` NOT NULL FK -> `users(id)` | Teacher who uploaded |
| `storage_path` | `text` NOT NULL UNIQUE | `<submissionId>/<attachmentId>.pdf` in private `feedback` bucket |
| `file_name` | `text` NOT NULL | Length 1–255 |
| `file_size` | `integer` NOT NULL | 1 – 5,242,880 bytes (5 MB) |
| `created_at` | `timestamptz` NOT NULL | Partial index where `published_at IS NULL` |
| `verified_at` | `timestamptz` NULL | Set after server-side `pdf-lib` validation |
| `published_at` | `timestamptz` NULL | Set atomically by `save_submission_review` |

### `public.feedback_storage_cleanup`
- `storage_path text PRIMARY KEY`, `delete_after timestamptz NOT NULL`.
- Populated automatically by `AFTER DELETE` trigger `feedback_attachment_deleted` -> `queue_feedback_file_cleanup()`, setting `delete_after = greatest(now(), OLD.created_at + interval '125 minutes')`.

### `public.user_notification_settings`
- `user_id uuid PRIMARY KEY` FK -> `users(id)` `ON DELETE CASCADE`
- `email varchar UNIQUE NOT NULL`
- Booleans (all `DEFAULT true NOT NULL`): `notify_new_assignment`, `notify_assignment_graded`, `notify_deadline_reminder`, `notify_submission_received`
- `created_at`, `updated_at` (auto-updated via `update_updated_at_column()` trigger)

### `public.in_app_notifications`
- `id uuid PK`, `user_id uuid NOT NULL` FK -> `users(id)` `ON DELETE CASCADE`, `type text`, `title text`, `message text`, `action_url text`, `is_read boolean DEFAULT false`, `created_at timestamptz DEFAULT now()`.

### `public.user_features_seen`
- Composite PK: `(user_id, feature_key)`, `user_id` FK -> `users(id)` `ON DELETE CASCADE`, `seen_at timestamptz DEFAULT now()`.

## 3. Views & Database Functions (RPCs)

- **`public.student_analytics_view`** (`20260705000002`): Aggregates assigned/submitted/completion/avg `numeric_grade` per student. **Legacy/unused by current app code** — `lib/actions/analytics.ts` queries `users` + `assignment_assignees` + `submissions` directly and computes averages in TypeScript (`lib/analytics.ts`) so `grade` is always authoritative.
- **`public.save_submission_review(p_submission_id, p_teacher_id, p_grade, p_feedback, p_attachment_ids)`** (`20260913000000`, `service_role` execute only):
  - Locks the submission (`FOR UPDATE`) and verifies teacher ownership (`assignments.created_by = p_teacher_id` and `users.role = 'teacher'`).
  - Validates max 3 attachments, grade required (`0`–`100` integer) whenever feedback or attachments exist (or all three cleared together to remove a review).
  - Locks candidate `feedback_attachments`, verifies `verified_at IS NOT NULL` and either already published or uploaded by the teacher within 24h.
  - Updates `submissions` (`grade`, `numeric_grade`, `feedback`), deletes unselected published attachments (triggering cleanup queue), publishes selected attachments, and returns the updated submission + assignment title + published `feedback_attachments` as `jsonb`.

## 4. Storage Buckets

| Bucket | Public | Restrictions | Access Pattern |
| --- | --- | --- | --- |
| `assignments` | `true` | None at bucket level | Direct XHR upload via `getSignedUploadUrls`, served via public URL |
| `submissions` | `true` | None at bucket level | Direct XHR upload via `getSignedUploadUrls`, served via public URL |
| `feedback` | `false` (Private) | 5 MB limit, `application/pdf` only | Signed upload via `prepareFeedbackUpload`, server-side PDF validation, 5-min signed URLs via `getFeedbackFileUrl` |

## 5. RLS & Access Security Pattern

Because auth uses custom JWTs (not Supabase Auth), **`auth.uid()` is always `NULL`** in PostgREST requests:
- **Locked-down tables (RLS enabled, no policies, `service_role` only)**: `user_notification_settings`, `in_app_notifications`, `user_features_seen`, `feedback_attachments`, `feedback_storage_cleanup`. Server code MUST verify `auth_token` + ownership first, then use `SUPABASE_SERVICE_ROLE_KEY`.
- **Attachment tables (`assignment_attachments`, `submission_attachments`)**: Have RLS enabled with `auth.uid()` policies, so server actions bypass RLS with `SUPABASE_SERVICE_ROLE_KEY` after verifying the custom JWT.
- **Core tables (`users`, `assignments`, `assignment_assignees`, `submissions`)**: RLS is not enabled and `anon` has table grants so `lib/supabase.ts` works inside `createSafeAction`. **Always gate access via `createSafeAction` / role & ownership checks in server code.**
