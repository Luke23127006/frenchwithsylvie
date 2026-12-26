/** @jest-environment node */
import { getAppBaseUrl } from "../lib/app-url";
import {
  notifyAssignmentGraded,
  notifyNewAssignment,
  notifySubmissionReceived,
} from "../lib/services/notifications";
import type { AdminSupabaseClient } from "../lib/supabase-admin";

jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("isomorphic-dompurify", () => ({
  __esModule: true,
  default: { sanitize: (html: string) => html },
}));

const mockEmailSend = jest.fn().mockResolvedValue({ data: { id: "email-1" }, error: null });
jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: mockEmailSend },
  })),
}));

describe("getAppBaseUrl", () => {
  const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;
  const originalVercelUrl = process.env.NEXT_PUBLIC_VERCEL_URL;

  afterEach(() => {
    if (originalAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;

    if (originalVercelUrl === undefined) delete process.env.NEXT_PUBLIC_VERCEL_URL;
    else process.env.NEXT_PUBLIC_VERCEL_URL = originalVercelUrl;
  });

  it("preserves existing https:// protocol without doubling", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://frenchwithsylvie.online/";
    expect(getAppBaseUrl()).toBe("https://frenchwithsylvie.online");
  });

  it("prepends https:// for bare domains", () => {
    process.env.NEXT_PUBLIC_APP_URL = "frenchwithsylvie.online";
    expect(getAppBaseUrl()).toBe("https://frenchwithsylvie.online");
  });

  it("preserves http://localhost:3000", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000/";
    expect(getAppBaseUrl()).toBe("http://localhost:3000");
  });

  it("falls back when env vars are missing", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_VERCEL_URL;
    expect(getAppBaseUrl("http://localhost:3000")).toBe("http://localhost:3000");
  });
});

describe("notification service", () => {
  const originalResendKey = process.env.RESEND_API_KEY;

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.RESEND_API_KEY;
  });

  afterAll(() => {
    if (originalResendKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalResendKey;
  });

  function makeMockSupabase(handlers: Record<string, unknown>) {
    const channelSend = jest.fn().mockResolvedValue("ok");
    const channel = jest.fn().mockReturnValue({ send: channelSend });
    const inAppInsert = jest.fn().mockImplementation((payload) => ({
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({ data: { id: "notif-1", ...payload }, error: null }),
      }),
    }));

    const from = jest.fn().mockImplementation((table: string) => {
      if (table === "in_app_notifications") {
        return { insert: inAppInsert };
      }
      return handlers[table];
    });

    return {
      supabase: { from, channel } as unknown as AdminSupabaseClient,
      inAppInsert,
      channel,
      channelSend,
    };
  }

  it("notifyNewAssignment dispatches in-app & broadcast even without RESEND_API_KEY", async () => {
    const usersChain = {
      select: jest.fn().mockReturnThis(),
      in: jest.fn().mockResolvedValue({
        data: [
          {
            id: "student-1",
            full_name: "Luke",
            user_notification_settings: [{ email: "luke@example.com", notify_new_assignment: true }],
          },
        ],
        error: null,
      }),
    };
    const { supabase, inAppInsert, channel, channelSend } = makeMockSupabase({ users: usersChain });

    await notifyNewAssignment(
      {
        assignmentId: "a-1",
        assignmentTitle: "Lesson 1",
        teacherName: "Sylvie",
        assigneeIds: ["student-1"],
      },
      supabase
    );

    expect(inAppInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "student-1",
        type: "new_assignment",
        action_url: "/assignment/a-1",
      })
    );
    expect(channel).toHaveBeenCalledWith("user_notifications_student-1");
    expect(channelSend).toHaveBeenCalledWith(expect.objectContaining({ event: "new_notification" }));
    expect(mockEmailSend).not.toHaveBeenCalled();
  });

  it("notifyNewAssignment sends email when RESEND_API_KEY is set and student opted in", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    const usersChain = {
      select: jest.fn().mockReturnThis(),
      in: jest.fn().mockResolvedValue({
        data: [
          {
            id: "student-1",
            full_name: "Luke",
            user_notification_settings: [{ email: "luke@example.com", notify_new_assignment: true }],
          },
          {
            id: "student-2",
            full_name: "Ana",
            user_notification_settings: [{ email: "ana@example.com", notify_new_assignment: false }],
          },
        ],
        error: null,
      }),
    };
    const { supabase, inAppInsert } = makeMockSupabase({ users: usersChain });

    await notifyNewAssignment(
      {
        assignmentId: "a-1",
        assignmentTitle: "Lesson 1",
        teacherName: "Sylvie",
        assigneeIds: ["student-1", "student-2"],
      },
      supabase
    );

    expect(inAppInsert).toHaveBeenCalledTimes(2);
    expect(mockEmailSend).toHaveBeenCalledTimes(1);
    expect(mockEmailSend).toHaveBeenCalledWith(expect.objectContaining({ to: "luke@example.com" }));
  });

  it("notifySubmissionReceived notifies teacher in-app even without RESEND_API_KEY", async () => {
    const assignmentsChain = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { title: "Lesson 1", created_by: "teacher-1", users: { full_name: "Sylvie" } },
        error: null,
      }),
    };
    const { supabase, inAppInsert, channel } = makeMockSupabase({ assignments: assignmentsChain });

    await notifySubmissionReceived({ assignmentId: "a-1", studentName: "Luke" }, supabase);

    expect(inAppInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "teacher-1",
        type: "submission_received",
        action_url: "/dashboard/assignment/a-1",
      })
    );
    expect(channel).toHaveBeenCalledWith("user_notifications_teacher-1");
    expect(mockEmailSend).not.toHaveBeenCalled();
  });

  it("notifyAssignmentGraded dispatches in-app and email when opted in", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    const usersChain = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({
        data: {
          id: "student-1",
          full_name: "Luke",
          user_notification_settings: { email: "luke@example.com", notify_assignment_graded: true },
        },
        error: null,
      }),
    };
    const { supabase, inAppInsert, channel } = makeMockSupabase({ users: usersChain });

    await notifyAssignmentGraded(
      {
        assignmentId: "a-1",
        assignmentTitle: "Lesson 1",
        studentId: "student-1",
        teacherName: "Sylvie",
        grade: "95",
        feedback: "<p>Bravo!</p>",
      },
      supabase
    );

    expect(inAppInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "student-1",
        type: "assignment_graded",
        action_url: "/assignment/a-1",
      })
    );
    expect(channel).toHaveBeenCalledWith("user_notifications_student-1");
    expect(mockEmailSend).toHaveBeenCalledWith(expect.objectContaining({ to: "luke@example.com" }));
  });
});
