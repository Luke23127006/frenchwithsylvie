# Features & Codebase Map

## 1. Authentication, Account & Onboarding

- **Landing Page (`app/page.tsx`)**: Brand intro with logo; links to `/dashboard` if `auth_token` is valid, otherwise `/login`.
- **Login (`app/login/page.tsx`, `lib/actions/auth.ts`)**: Username + password form honoring `?redirect=...` query param. Defaults to `/student` for students and `/dashboard` for teachers.
- **Change Password (`components/ChangePasswordModal.tsx`, `lib/actions/auth.ts`)**: Verifies current password via bcrypt, requires new password ≥ 6 chars, updates `users.password_hash`, and dispatches `password_status_changed` event (used by onboarding).
- **Logout (`components/Header.tsx`, `lib/actions/auth.ts`)**: Deletes `auth_token` cookie and redirects to `/login`.
- **Student Onboarding (`app/onboarding/page.tsx`, `components/OnboardingTutorial.tsx`)**:
  - Mandatory for students whose `users.state === 'PENDING'` (enforced by `proxy.ts`).
  - Interactive 3-step checklist (`OnboardingChecklist.tsx`):
    1. Password spotlight (`OnboardingSpotlight.tsx`) highlighting `#change-password-btn` (can update or skip).
    2. Click `MockAssignmentCard.tsx` ("Mission 0: Getting Started").
    3. Mock file upload submission -> confetti + calls `updateOnboardingState` (sets DB `state = 'COMPLETED'` and reissues JWT cookie).
- **Feature Tours (`components/FeatureTourProvider.tsx`, `lib/actions/features.ts`)**:
  - Desktop-only (`window.innerWidth >= 768`) `react-joyride` coachmarks tracked per user in `user_features_seen`.
  - Currently defines `notif_center_v1` targeting `.joyride-notif-bell`.

## 2. Teacher Features

### A. Teacher Dashboard (`app/dashboard/page.tsx`, `TeacherDashboardData.tsx`, `DashboardClient.tsx`)
Composed from modular feature components in `components/dashboard/`:
- **Create Assignment (`CreateAssignmentForm.tsx` + shared `AssigneePicker.tsx`)**:
  - Title + multi-attachment staging via `MultiAttachmentUploader` (`allowRecord={false}`): upload PDFs/documents/audio, drag-and-drop reorder, rename, or select images and combine/convert them into a single A4 PDF (`lib/pdf.ts`) with a visual page-sorting modal.
  - Student assignee picker (`AssigneePicker.tsx`) with search and Select All / Deselect All.
  - Optional **Schedule Assignment** toggle + controlled `DatePickerTime` -> stores `is_hidden: true, publish_at` and schedules Upstash QStash job.
  - Note: new assignments currently default `submissionFormat` to `"BOTH"`.
  - Warns via `beforeunload` if uploads are in progress.
- **Assignment List & Lifecycle (`AssignmentsTable.tsx`, `lib/actions/assignments.ts`)**:
  - **Active** vs **Trash** tabs.
  - Search by title, filter by derived state (`Scheduled`, `Needs Grading`, `Waiting`, `Completed`), sort by date or title.
  - Actions per assignment: View (`/dashboard/assignment/[id]`), Copy Student Link (`/assignment/[id]`), Hide/Unhide (`toggleHideAssignment`), Move to Trash (`moveToTrash`, soft-deletes via `deleted_at`), Restore (`restoreAssignment`), Permanent Delete (`permanentlyDeleteAssignment`, cascades submissions & queues feedback PDF cleanup).

### B. Assignment Review & Grading (`app/dashboard/assignment/[id]/page.tsx`, `TeacherReviewData.tsx`, `TeacherReviewClient.tsx`)
- **Inline Assignment Editing (`components/dashboard/AssignmentReviewHeader.tsx`)**:
  - Inline title rename (`updateAssignmentTitle`).
  - Edit Assignees modal reusing `AssigneePicker.tsx` (`updateAssignees`) to add/remove assigned students.
  - Quick links to assignment attachments (documents & audio) + legacy `file_url`/`audio_urls` fallbacks.
- **Submission Review (`components/dashboard/SubmissionViewer.tsx`)**:
  - Left sticky sidebar listing all assigned students with status badges (`Pending`, `Needs Grading`, or `<grade>/100`).
  - Right panel displays student's audio playlist (`<audio controls>`), document list, and embedded PDF `<iframe>` preview.
  - Unsaved-change guard (`canLeaveReview` + `beforeunload`) prevents accidentally losing review edits when switching students or navigating back.
- **Grading & Feedback Editor (`components/dashboard/ReviewEditor.tsx`)**:
  - Required whole-number grade `0–100` (`reviewGradeSchema`) with rating badge via `getRatingInfo` (`>=90` Excellent, `>=80` Good, `>=70` Average, `>=60` Poor, `<60` Fail).
  - Rich-text feedback editor (`components/ui/rich-text-editor.tsx` powered by TipTap StarterKit: bold, italic, strike, bullet list, ordered list).
  - Up to **3 private feedback PDFs** (5 MB max each) with drag-and-drop, progress bar, unsaved local blob preview, saved 5-minute signed URL preview/download (`FeedbackPdfActions`), and removal.
  - Atomic save (`gradeSubmission` -> `saveFeedbackReview`) and full review removal (`removeSubmissionReview`).

### C. Class & Student Analytics
- **Class Analytics (`app/dashboard/analytics/page.tsx`, `AnalyticsData.tsx`, `lib/actions/analytics.ts`, `lib/analytics.ts`)**:
  - Summary cards: Total Students, Class Average, Average Completion Rate.
  - Per-student table: Assigned count, Submitted count, Completion Rate %, Average Grade, link to individual report.
- **Student Detailed Report (`app/dashboard/analytics/[studentId]/page.tsx`, `StudentDetailedData.tsx`)**:
  - Student profile header + overall average.
  - **Grade Trend Chart (`components/dashboard/GradeTrendChart.tsx`)**: Recharts line chart (`0–100`) with time-range filter (`All Time`, `Last 7 Days`, `Last 30 Days`, `This Year`, `Custom Range` with start/end `DatePicker`) and range average readout.
  - **Submission History Table (`components/dashboard/StudentSubmissionsTable.tsx`)**: Merges submitted work and unsubmitted visible assignments; supports search, status filter (`Graded`, `Reviewed`, `Pending Review`, `Missing`), and sorting (date or grade).
  - Print styles (`print:*`) are implemented, though `<PrintButton />` (`components/dashboard/PrintButton.tsx`) is currently commented out in `page.tsx`.

## 3. Student Features

### A. Student Dashboard (`app/student/page.tsx`, `StudentDashboardData.tsx`, `StudentDashboardClient.tsx`)
- Lists all non-deleted, non-hidden assignments assigned to the logged-in student.
- Search by title, filter (`All Status`, `Submitted`, `Not Submitted`), sort (`Newest`, `Oldest`, `A-Z`, `Z-A`).
- Cards show submission badge, score (`Score: X/100` or `Not graded yet`), and CTA (`Start Assignment` / `View Submission`).

### B. Student Assignment & Submission Portal (`app/assignment/[id]/page.tsx`, `StudentSubmissionData.tsx`, `StudentPortalClient.tsx`)
- **Split-screen layout**:
  - **Left (60%) — Material & Preview Viewer (`components/student/MaterialViewer.tsx`)**: Switch between `Assignment` and `My Submission` once submitted; master audio player + horizontal playlist for listening/speaking clips; multi-document tab selector, "View Full" external link, and embedded `<iframe>` preview.
  - **Right (40%) — Submission & Feedback Panel**:
    - Before submitting: `MultiAttachmentUploader` (`allowRecord={true}`) supporting file upload, in-browser microphone recording (`MediaRecorder` with Safari/iOS `audio/webm` -> `audio/mp4` -> `audio/mpeg` fallback), image-to-PDF conversion, drag-and-drop ordering, inline renaming, and per-file XHR upload progress.
    - After submitting: Confirmation card with attachment count and `Remove Submission` (hidden once graded; `removeSubmission` also rejects removing graded work server-side).
    - **Teacher's Feedback Card (`components/student/FeedbackCard.tsx`)**: Shown when `submission.grade` or `submission.feedback` is present; displays score + rating badge, sanitized HTML feedback (`isomorphic-dompurify`), and `FeedbackPdfList` for previewing/downloading private feedback PDFs.

## 4. Notifications & Settings

- **Notification Center (`components/NotificationFeed.tsx`, `lib/actions/in-app-notifications.ts`)**:
  - Bell button in `Header` with unread badge (or pulsing dot if no email is linked).
  - Fetches 20 latest notifications, receives live updates via Supabase Realtime Broadcast, supports optimistic mark-as-read (with navigation to `action_url`) and mark-all-as-read.
- **Notification Preferences (`components/NotificationSettings.tsx`, `lib/actions/notifications.ts`)**:
  - Link Google account for verified email delivery; unlink email.
  - Optimistic switches (`useOptimistic`):
    - Teacher: `Student Submissions` (`notify_submission_received`).
    - Student: `New Assignments` (`notify_new_assignment`), `Grades & Feedback` (`notify_assignment_graded`), plus disabled `Deadline Reminders` (`notify_deadline_reminder` — "Coming soon").
