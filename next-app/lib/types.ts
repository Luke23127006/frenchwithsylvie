export type UserRole = "teacher" | "student" | "admin";
export type OnboardingState = "PENDING" | "COMPLETED";
export type SubmissionFormat = "DOCUMENT" | "AUDIO" | "BOTH";
export type AttachmentType = "document" | "audio";

export interface StudentSummary {
  id: string;
  full_name: string;
  username: string;
}

export interface AssignmentAttachment {
  id: string;
  assignment_id?: string;
  file_name: string;
  file_url: string;
  file_type: AttachmentType;
  order_index: number;
  created_at?: string | null;
}

export interface SubmissionAttachment {
  id: string;
  submission_id?: string;
  file_name: string;
  file_url: string;
  file_type: AttachmentType;
  order_index: number;
  created_at?: string | null;
}

export interface SubmissionWithAttachments {
  id: string;
  student_id: string | null;
  assignment_id: string;
  student_name?: string;
  grade: string | null;
  numeric_grade?: number | null;
  feedback: string | null;
  submitted_at: string;
  file_url?: string | null;
  audio_url?: string | null;
  submission_attachments?: SubmissionAttachment[];
}

export interface AssigneeWithSubmission extends StudentSummary {
  has_submitted: boolean;
  submission: SubmissionWithAttachments | null;
}

export interface AssignmentBase {
  id: string;
  title: string;
  file_url: string | null;
  audio_urls: string[] | null;
  submission_format: SubmissionFormat;
  created_by: string | null;
  created_at: string;
  is_hidden: boolean | null;
  publish_at: string | null;
  deleted_at: string | null;
}

export interface TeacherAssignmentSummary extends AssignmentBase {
  submissions_count: number;
  ungraded_submissions_count: number;
  assignees_count: number;
}

export interface TrashedAssignmentSummary extends AssignmentBase {
  submissions_count: number;
}

export interface StudentAssignmentSummary extends AssignmentBase {
  submissions_count: number;
  has_submitted: boolean;
  grade: string | null;
}

export interface TeacherAssignmentDetail extends AssignmentBase {
  assignment_attachments: AssignmentAttachment[];
  assignees: AssigneeWithSubmission[];
}

export interface StudentAssignmentDetail extends AssignmentBase {
  assignment_attachments: AssignmentAttachment[];
}

export interface InAppNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  action_url: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationSettingsData {
  email: string | null;
  notify_new_assignment: boolean;
  notify_assignment_graded: boolean;
  notify_deadline_reminder: boolean;
  notify_submission_received: boolean;
}
