export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      assignment_assignees: {
        Row: {
          assignment_id: string;
          student_id: string;
        };
        Insert: {
          assignment_id: string;
          student_id: string;
        };
        Update: {
          assignment_id?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_assignees_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_assignees_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      assignment_attachments: {
        Row: {
          assignment_id: string;
          created_at: string | null;
          file_name: string;
          file_type: string;
          file_url: string;
          id: string;
          order_index: number;
        };
        Insert: {
          assignment_id: string;
          created_at?: string | null;
          file_name: string;
          file_type: string;
          file_url: string;
          id?: string;
          order_index?: number;
        };
        Update: {
          assignment_id?: string;
          created_at?: string | null;
          file_name?: string;
          file_type?: string;
          file_url?: string;
          id?: string;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_attachments_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
        ];
      };
      assignments: {
        Row: {
          audio_urls: string[] | null;
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          file_url: string | null;
          id: string;
          is_hidden: boolean | null;
          publish_at: string | null;
          submission_format: Database["public"]["Enums"]["submission_format_type"];
          title: string;
        };
        Insert: {
          audio_urls?: string[] | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          file_url?: string | null;
          id?: string;
          is_hidden?: boolean | null;
          publish_at?: string | null;
          submission_format?: Database["public"]["Enums"]["submission_format_type"];
          title: string;
        };
        Update: {
          audio_urls?: string[] | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          file_url?: string | null;
          id?: string;
          is_hidden?: boolean | null;
          publish_at?: string | null;
          submission_format?: Database["public"]["Enums"]["submission_format_type"];
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      feedback_attachments: {
        Row: {
          created_at: string;
          file_name: string;
          file_size: number;
          id: string;
          published_at: string | null;
          storage_path: string;
          submission_id: string;
          uploaded_by: string;
          verified_at: string | null;
        };
        Insert: {
          created_at?: string;
          file_name: string;
          file_size: number;
          id?: string;
          published_at?: string | null;
          storage_path: string;
          submission_id: string;
          uploaded_by: string;
          verified_at?: string | null;
        };
        Update: {
          created_at?: string;
          file_name?: string;
          file_size?: number;
          id?: string;
          published_at?: string | null;
          storage_path?: string;
          submission_id?: string;
          uploaded_by?: string;
          verified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_attachments_submission_id_fkey";
            columns: ["submission_id"];
            isOneToOne: false;
            referencedRelation: "submissions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_attachments_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      feedback_storage_cleanup: {
        Row: {
          delete_after: string;
          storage_path: string;
        };
        Insert: {
          delete_after: string;
          storage_path: string;
        };
        Update: {
          delete_after?: string;
          storage_path?: string;
        };
        Relationships: [];
      };
      in_app_notifications: {
        Row: {
          action_url: string | null;
          created_at: string;
          id: string;
          is_read: boolean;
          message: string;
          title: string;
          type: string;
          user_id: string;
        };
        Insert: {
          action_url?: string | null;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          message: string;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          action_url?: string | null;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          message?: string;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "in_app_notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      submission_attachments: {
        Row: {
          created_at: string | null;
          file_name: string;
          file_type: string;
          file_url: string;
          id: string;
          order_index: number;
          submission_id: string;
        };
        Insert: {
          created_at?: string | null;
          file_name: string;
          file_type: string;
          file_url: string;
          id?: string;
          order_index?: number;
          submission_id: string;
        };
        Update: {
          created_at?: string | null;
          file_name?: string;
          file_type?: string;
          file_url?: string;
          id?: string;
          order_index?: number;
          submission_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submission_attachments_submission_id_fkey";
            columns: ["submission_id"];
            isOneToOne: false;
            referencedRelation: "submissions";
            referencedColumns: ["id"];
          },
        ];
      };
      submissions: {
        Row: {
          assignment_id: string;
          audio_url: string | null;
          feedback: string | null;
          file_url: string | null;
          grade: string | null;
          id: string;
          numeric_grade: number | null;
          student_id: string | null;
          student_name: string;
          submitted_at: string;
        };
        Insert: {
          assignment_id: string;
          audio_url?: string | null;
          feedback?: string | null;
          file_url?: string | null;
          grade?: string | null;
          id?: string;
          numeric_grade?: number | null;
          student_id?: string | null;
          student_name: string;
          submitted_at?: string;
        };
        Update: {
          assignment_id?: string;
          audio_url?: string | null;
          feedback?: string | null;
          file_url?: string | null;
          grade?: string | null;
          id?: string;
          numeric_grade?: number | null;
          student_id?: string | null;
          student_name?: string;
          submitted_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_features_seen: {
        Row: {
          feature_key: string;
          seen_at: string;
          user_id: string;
        };
        Insert: {
          feature_key: string;
          seen_at?: string;
          user_id: string;
        };
        Update: {
          feature_key?: string;
          seen_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_features_seen_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_notification_settings: {
        Row: {
          created_at: string | null;
          email: string;
          notify_assignment_graded: boolean;
          notify_deadline_reminder: boolean;
          notify_new_assignment: boolean;
          notify_submission_received: boolean;
          updated_at: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string | null;
          email: string;
          notify_assignment_graded?: boolean;
          notify_deadline_reminder?: boolean;
          notify_new_assignment?: boolean;
          notify_submission_received?: boolean;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          email?: string;
          notify_assignment_graded?: boolean;
          notify_deadline_reminder?: boolean;
          notify_new_assignment?: boolean;
          notify_submission_received?: boolean;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_notification_settings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      users: {
        Row: {
          created_at: string | null;
          full_name: string;
          id: string;
          password_hash: string;
          role: string;
          state: Database["public"]["Enums"]["onboarding_state"];
          username: string;
        };
        Insert: {
          created_at?: string | null;
          full_name: string;
          id?: string;
          password_hash: string;
          role?: string;
          state?: Database["public"]["Enums"]["onboarding_state"];
          username: string;
        };
        Update: {
          created_at?: string | null;
          full_name?: string;
          id?: string;
          password_hash?: string;
          role?: string;
          state?: Database["public"]["Enums"]["onboarding_state"];
          username?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      student_analytics_view: {
        Row: {
          average_grade: number | null;
          completion_rate: number | null;
          student_id: string | null;
          student_name: string | null;
          total_assigned: number | null;
          total_submitted: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      save_submission_review: {
        Args: {
          p_attachment_ids: string[];
          p_feedback: string | null;
          p_grade: string | null;
          p_submission_id: string;
          p_teacher_id: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      onboarding_state: "PENDING" | "COMPLETED";
      submission_format_type: "DOCUMENT" | "AUDIO" | "BOTH";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
