import { spawn } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { SignJWT } from "jose";

const PORT = Number(process.env.SMOKE_PORT || 3099);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const JWT_SECRET = process.env.JWT_SECRET || "ci-smoke-test-jwt-secret-32-chars-min";
const FORBIDDEN_SERVER_DEPS = [
  "jsdom",
  "isomorphic-dompurify",
  "@exodus/bytes",
  "html-encoding-sniffer",
];

function findNftFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      findNftFiles(full, acc);
    } else if (entry.endsWith(".nft.json")) {
      acc.push(full);
    }
  }
  return acc;
}

function assertNoForbiddenServerBundles() {
  const serverDir = path.join(process.cwd(), ".next", "server", "app");
  const nftFiles = findNftFiles(serverDir);
  if (nftFiles.length === 0) {
    throw new Error(`No .nft.json files found in ${serverDir}. Did you run "npm run build" first?`);
  }

  const violations: string[] = [];
  for (const file of nftFiles) {
    const content = readFileSync(file, "utf8");
    for (const dep of FORBIDDEN_SERVER_DEPS) {
      if (content.includes(dep)) {
        violations.push(`${path.relative(process.cwd(), file)} includes forbidden server dependency "${dep}"`);
      }
    }
  }

  if (violations.length > 0) {
    throw new Error(`Serverless bundle check failed:\n- ${violations.join("\n- ")}`);
  }

  console.log(`✅ Verified ${nftFiles.length} server route traces contain no forbidden jsdom/dompurify deps.`);
}

async function makeToken(role: "student" | "teacher") {
  return await new SignJWT({
    id: role === "student" ? "22222222-2222-4222-8222-222222222222" : "11111111-1111-4111-8111-111111111111",
    username: role === "student" ? "luke" : "sylvie",
    full_name: role === "student" ? "Luke Test" : "Sylvie Dupont",
    role,
    state: "COMPLETED",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(JWT_SECRET));
}

async function waitForServer(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_URL}/login`, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {
      // server still starting
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Next.js server failed to become ready on ${BASE_URL} within ${timeoutMs}ms`);
}

async function checkRoute(
  label: string,
  route: string,
  expected: (status: number, location: string | null) => boolean,
  cookie?: string
) {
  const res = await fetch(`${BASE_URL}${route}`, {
    redirect: "manual",
    headers: cookie ? { Cookie: `auth_token=${cookie}` } : undefined,
  });
  const location = res.headers.get("location");
  if (!expected(res.status, location)) {
    const body = (await res.text()).slice(0, 400);
    throw new Error(`[FAIL] ${label} (${route}) -> HTTP ${res.status} (location=${location})\n${body}`);
  }
  console.log(`✅ ${label} (${route}) -> HTTP ${res.status}`);
}

async function main() {
  assertNoForbiddenServerBundles();

  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      JWT_SECRET,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || "http://127.0.0.1:54321",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "ci-dummy-anon-key",
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || "ci-dummy-service-role-key",
      CRON_SECRET: process.env.CRON_SECRET || "ci-dummy-cron-secret",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stderr = "";
  server.stderr.on("data", (chunk: Buffer) => {
    stderr += chunk.toString();
  });

  try {
    await waitForServer();

    const studentToken = await makeToken("student");
    const teacherToken = await makeToken("teacher");

    await checkRoute("Landing page", "/", (s) => s === 200);
    await checkRoute("Login page", "/login", (s) => s === 200);
    await checkRoute("Unauthenticated /student redirect", "/student", (s, loc) => s === 307 && Boolean(loc?.includes("/login")));
    await checkRoute("Unauthenticated /dashboard redirect", "/dashboard", (s, loc) => s === 307 && Boolean(loc?.includes("/login")));
    await checkRoute(
      "Student RBAC blocks /dashboard",
      "/dashboard",
      (s, loc) => s === 307 && Boolean(loc && new URL(loc, BASE_URL).pathname === "/student"),
      studentToken
    );
    await checkRoute(
      "Teacher RBAC blocks /student",
      "/student",
      (s, loc) => s === 307 && Boolean(loc && new URL(loc, BASE_URL).pathname === "/dashboard"),
      teacherToken
    );
    await checkRoute("Authenticated /student renders without 500", "/student", (s) => s === 200, studentToken);
    await checkRoute("Authenticated /dashboard renders without 500", "/dashboard", (s) => s === 200, teacherToken);
    await checkRoute("Authenticated /dashboard/analytics renders without 500", "/dashboard/analytics", (s) => s === 200, teacherToken);
    await checkRoute("Cron cleanup rejects missing bearer token", "/api/feedback/cleanup", (s) => s === 401);

    console.log("🎉 All runtime smoke checks passed!");
  } catch (err) {
    if (stderr.trim()) {
      console.error("--- Next.js stderr ---\n" + stderr);
    }
    throw err;
  } finally {
    server.kill("SIGTERM");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
