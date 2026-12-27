# Features & Codebase Map

## 1. Design System, Navigation & Account

- **Theme & Typography (`app/globals.css`, `app/layout.tsx`, `components/ThemeToggle.tsx`, `components/BrandLogo.tsx`)**:
  - Warm French Academy palette derived from `public/logo.jpg`: parchment cream background (`--background`), WCAG AA deep logo teal (`--primary`), calm semantic `--secondary`/`--accent` surfaces, and dedicated brand tokens (`--brand-coral`, `--brand-sun`, `--success`) with full Light and Dark mode parity.
  - Display headings use `Fraunces` (`--font-display`), body/UI uses `Plus Jakarta Sans` (`--font-sans`), and iconography uses `@phosphor-icons/react` (`regular` + `duotone`; `@phosphor-icons/react/ssr` in Server Components).
  - Theme switching via `ThemeToggle` in Header/Landing/Login or the `d` keyboard shortcut (`components/theme-provider.tsx`).
- **Header (`components/Header.tsx`, `components/HeaderNav.tsx`)**:
  - Role-aware home link and active nav links (`Assignments` / `Analytics` for teachers, `My Assignments` for students), `ThemeToggle`, `NotificationFeed`, `ChangePasswordModal` (`#change-password-btn`), and `Logout`.
- **Landing & Login (`app/page.tsx`, `app/login/page.tsx`, `lib/actions/auth.ts`)**:
  - Landing page routes authenticated users straight to `/student` or `/dashboard` based on role.
  - Login form supports `?redirect=...`, brand logo header, and show/hide password toggle.
- **Branded Error & 404 (`app/error.tsx`, `app/not-found.tsx`)**: Brand-consistent recovery screens with retry/home actions.
- **Change Password (`components/ChangePasswordModal.tsx`, `lib/actions/auth.ts`)**: Verifies current password via bcrypt, requires new password ≥ 6 chars, updates `users.password_hash`, and dispatches `password_status_changed` event (used by onboarding).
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
- **Table-First Workspace & Interactive KPI Strip (`DashboardClient.tsx`)**:
  - Displays clickable status KPI cards (`Needs Grading`, `Waiting`, `Scheduled`, `Completed`) and the `AssignmentsTable` immediately above the fold.
  - Prominent **`New Assignment`** button opens a unified modal combining `CreateAssignmentForm.tsx` and `AssigneePicker.tsx`.
- **Create Assignment (`CreateAssignmentForm.tsx` + shared `AssigneePicker.tsx`)**:
  - Title + multi-attachment staging via `MultiAttachmentUploader` (`allowRecord={false}`): upload PDFs/documents/audio, drag-and-drop reorder, rename, or stage images (which auto-convert into an A4 PDF on submit via `lib/pdf.ts`, with an optional visual page-sorting modal beforehand).
  - Student assignee picker (`AssigneePicker.tsx`) with search and Select All / Deselect All.
  - Optional **Schedule Assignment** toggle + controlled `DatePickerTime` -> stores `is_hidden: true, publish_at` and schedules Upstash QStash job.
  - Note: new assignments currently default `submissionFormat` to `"BOTH"`.
  - Warns via `beforeunload` if uploads are in progress.
- **Assignment List & Lifecycle (`AssignmentsTable.tsx`, `lib/actions/assignments.ts`)**:
  - **Active** vs **Trash** tabs with submission progress bars and semantic status pills.
  - Search by title, filter by derived state (`Scheduled`, `Needs Grading`, `Waiting`, `Completed`), sort by date or title.
  - Actions per assignment: Review/View (`/dashboard/assignment/[id]`), Copy Student Link (`/assignment/[id]`), Hide/Unhide (`toggleHideAssignment`), Move to Trash (`moveToTrash`), Restore (`restoreAssignment`), Permanent Delete (`permanentlyDeleteAssignment`), with shadcn `AlertDialog` confirmations.

### B. Assignment Review & Grading (`app/dashboard/assignment/[id]/page.tsx`, `TeacherReviewData.tsx`, `TeacherReviewClient.tsx`)
- **Breadcrumb & Inline Assignment Editing (`components/dashboard/AssignmentReviewHeader.tsx`)**:
  - Breadcrumb back to `/dashboard` guarded by `canLeaveReview()`.
  - Always-accessible inline title rename (`updateAssignmentTitle`, supports `Enter`/`Escape`).
  - Edit Assignees modal reusing `AssigneePicker.tsx` (`updateAssignees`) to add/remove assigned students.
  - Quick links to assignment attachments (documents & audio) + legacy `file_url`/`audio_urls` fallbacks.
- **Submission Review (`TeacherReviewClient.tsx`, `components/dashboard/SubmissionViewer.tsx`)**:
  - Left sticky sidebar listing assigned students with status badges (`Pending`, `Needs Grading`, or `<grade>/100`) and `Prev` / `Next` queue controls; auto-selects the first student needing grading on load.
  - On wide screens (`xl`), renders `SubmissionViewer` (audio playlist, document switcher, PDF `<iframe>`) side-by-side with `ReviewEditor`.
  - Unsaved-change guard (`canLeaveReview` + `beforeunload`) prevents losing review edits when switching students or leaving.
- **Grading & Feedback Editor (`components/dashboard/ReviewEditor.tsx`)**:
  - Required whole-number grade `0–100` (`reviewGradeSchema`) with rating badge via `getRatingInfo`.
  - Rich-text feedback editor (`components/ui/rich-text-editor.tsx` powered by TipTap StarterKit).
  - Up to **3 private feedback PDFs** (5 MB max each) with drag-and-drop, progress bar, unsaved local blob preview, saved 5-minute signed URL preview/download (`FeedbackPdfActions`), and removal.
  - Atomic `Save Review` + `Save & Next` (`gradeSubmission` -> `saveFeedbackReview`) and full review removal (`removeSubmissionReview`).

### C. Class & Student Analytics
- **Class Analytics (`app/dashboard/analytics/page.tsx`, `AnalyticsData.tsx`, `lib/queries/analytics.ts`, `lib/analytics.ts`)**:
  - Breadcrumb navigation (`Assignments / Class Analytics`), KPI cards (`Total Students`, `Class Average`, `Completion Rate Avg`), and per-student table.
- **Student Detailed Report (`app/dashboard/analytics/[studentId]/page.tsx`, `StudentDetailedData.tsx`)**:
  - Breadcrumb (`Assignments / Class Analytics / Student Report`), student profile header + overall average.
  - **Grade Trend Chart (`components/dashboard/GradeTrendChart.tsx`)**: Theme-aware Recharts line chart (`0–100`) with time-range filter and range average readout.
  - **Submission History Table (`components/dashboard/StudentSubmissionsTable.tsx`)**: Merges submitted work and unsubmitted visible assignments; supports search, status filter (`Graded`, `Reviewed`, `Pending Review`, `Missing`), and sorting.

## 3. Student Features

### A. Student Dashboard (`app/student/page.tsx`, `StudentDashboardData.tsx`, `StudentDashboardClient.tsx`)
- Interactive progress strip (`To Do`, `Submitted`, `Average Score`) + search, status filter (`All Status`, `To Do`, `Submitted`, `Graded`), and sort (`Newest`, `Oldest`, `A-Z`, `Z-A`).
- Color-accented assignment cards showing status/score badges and contextual CTA (`Start Assignment` / `View Submission` / `View Feedback & Submission`).

### B. Student Assignment & Submission Portal (`app/assignment/[id]/page.tsx`, `StudentSubmissionData.tsx`, `StudentPortalClient.tsx`)
- **Responsive layout**: Segmented **Materials / Submit & Feedback** tabs on mobile (`< md`); side-by-side 60/40 split-screen on desktop (`md+`).
  - **Material & Preview Viewer (`components/student/MaterialViewer.tsx`)**: Switch between `Assignment` and `My Submission` once submitted; master audio player + horizontal playlist; multi-document tab selector, "View Full" external link, and embedded `<iframe>` preview.
  - **Submission & Feedback Panel**:
    - Before submitting: `MultiAttachmentUploader` (`allowRecord={true}`) supporting file upload, in-browser microphone recording, auto-conversion of staged images to PDF on submit (with optional page-ordering modal), drag-and-drop ordering, inline renaming, and per-file XHR upload progress.
    - After submitting: Confirmation card with attachment count and `AlertDialog`-confirmed `Remove Submission` (hidden once graded; also blocked server-side).
    - **Teacher's Feedback Card (`components/student/FeedbackCard.tsx`)**: Displays score + rating badge, sanitized HTML feedback (`lib/sanitize-html.ts`), and `FeedbackPdfList`.

## 4. Notifications & Settings

- **Notification Center (`components/NotificationFeed.tsx`, `lib/actions/in-app-notifications.ts`)**:
  - Bell button in `Header` with unread badge (or pulsing dot if no email is linked).
  - Fetches 20 latest notifications, receives live updates via Supabase Realtime Broadcast, supports optimistic mark-as-read (with navigation to `action_url`) and mark-all-as-read.
- **Notification Preferences (`components/NotificationSettings.tsx`, `lib/actions/notifications.ts`)**:
  - Link Google account for verified email delivery; `AlertDialog`-confirmed unlink email.
  - Optimistic switches (`useOptimistic`) for teacher (`notify_submission_received`) and student (`notify_new_assignment`, `notify_assignment_graded`).
