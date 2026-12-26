/** @jest-environment node */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TokenPayload } from "../lib/auth";
import { requireStudentAssignmentAccess, requireTeacherAssignmentAccess } from "../lib/authz";
import { sanitizeRedirectUrl } from "../lib/redirect";

jest.mock("server-only", () => ({}), { virtual: true });

function makeUser(id: string, role: TokenPayload["role"]): TokenPayload {
  return {
    id,
    role,
    username: `${role}-${id}`,
    full_name: `${role} ${id}`,
    state: "COMPLETED",
  };
}

function makeSupabaseMock(result: { data: unknown; error: unknown }) {
  const query = {
    select: jest.fn(),
    eq: jest.fn(),
    is: jest.fn(),
    single: jest.fn().mockResolvedValue(result),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.is.mockReturnValue(query);
  return { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClient;
}

describe("requireTeacherAssignmentAccess", () => {
  it("allows the owning teacher", async () => {
    const supabase = makeSupabaseMock({
      data: { id: "a-1", created_by: "teacher-1", deleted_at: null },
      error: null,
    });

    await expect(
      requireTeacherAssignmentAccess(supabase, makeUser("teacher-1", "teacher"), "a-1")
    ).resolves.toMatchObject({ id: "a-1" });
  });

  it("allows an admin even when another teacher created the assignment", async () => {
    const supabase = makeSupabaseMock({
      data: { id: "a-1", created_by: "teacher-1", deleted_at: null },
      error: null,
    });

    await expect(
      requireTeacherAssignmentAccess(supabase, makeUser("admin-1", "admin"), "a-1")
    ).resolves.toMatchObject({ id: "a-1" });
  });

  it("denies a different teacher", async () => {
    const supabase = makeSupabaseMock({
      data: { id: "a-1", created_by: "teacher-1", deleted_at: null },
      error: null,
    });

    await expect(
      requireTeacherAssignmentAccess(supabase, makeUser("teacher-2", "teacher"), "a-1")
    ).rejects.toThrow("Assignment not found or access denied.");
  });

  it("denies a student before querying", async () => {
    const supabase = makeSupabaseMock({ data: null, error: null });

    await expect(
      requireTeacherAssignmentAccess(supabase, makeUser("student-1", "student"), "a-1")
    ).rejects.toThrow("Unauthorized");
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("denies when the assignment does not exist", async () => {
    const supabase = makeSupabaseMock({ data: null, error: { message: "not found" } });

    await expect(
      requireTeacherAssignmentAccess(supabase, makeUser("teacher-1", "teacher"), "missing")
    ).rejects.toThrow("Assignment not found or access denied.");
  });
});

describe("requireStudentAssignmentAccess", () => {
  it("allows an assigned student when the assignment is visible", async () => {
    const supabase = makeSupabaseMock({
      data: {
        id: "a-1",
        is_hidden: false,
        deleted_at: null,
        assignment_assignees: [{ student_id: "student-1" }],
      },
      error: null,
    });

    await expect(
      requireStudentAssignmentAccess(supabase, makeUser("student-1", "student"), "a-1")
    ).resolves.toMatchObject({ id: "a-1" });
  });

  it("denies access when the assignment is hidden", async () => {
    const supabase = makeSupabaseMock({
      data: {
        id: "a-1",
        is_hidden: true,
        deleted_at: null,
        assignment_assignees: [{ student_id: "student-1" }],
      },
      error: null,
    });

    await expect(
      requireStudentAssignmentAccess(supabase, makeUser("student-1", "student"), "a-1")
    ).rejects.toThrow("Assignment not found or you are not assigned to it.");
  });

  it("denies access when the student is not assigned or assignment is deleted", async () => {
    const supabase = makeSupabaseMock({ data: null, error: { message: "No rows" } });

    await expect(
      requireStudentAssignmentAccess(supabase, makeUser("student-2", "student"), "a-1")
    ).rejects.toThrow("Assignment not found or you are not assigned to it.");
  });

  it("denies non-student roles before querying", async () => {
    const supabase = makeSupabaseMock({ data: null, error: null });

    await expect(
      requireStudentAssignmentAccess(supabase, makeUser("teacher-1", "teacher"), "a-1")
    ).rejects.toThrow("Unauthorized");
    expect(supabase.from).not.toHaveBeenCalled();
  });
});

describe("sanitizeRedirectUrl", () => {
  it.each([
    "/dashboard",
    "/student",
    "/assignment/123?tab=submission",
    " /dashboard/analytics ",
  ])("allows safe internal path %s", (input) => {
    expect(sanitizeRedirectUrl(input, "/student")).toBe(input.trim());
  });

  it.each([
    undefined,
    null,
    "",
    "https://evil.com",
    "http://evil.com/dashboard",
    "//evil.com",
    "/\\evil.com",
    "javascript:alert(1)",
    "/dashboard\r\nSet-Cookie: a=b",
  ])("rejects unsafe redirect %s and returns fallback", (input) => {
    expect(sanitizeRedirectUrl(input, "/student")).toBe("/student");
  });
});
