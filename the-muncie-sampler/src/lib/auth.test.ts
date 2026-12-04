import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "muncie-auth-test-"));
const tempDbPath = path.join(tempDir, "test.db");

const testPrisma = new PrismaClient({
  datasources: {
    db: {
      url: `file:${tempDbPath}`,
    },
  },
});

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const previousGlobalPrisma = globalForPrisma.prisma;
globalForPrisma.prisma = testPrisma;

process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.BETTER_AUTH_SECRET = "test-secret-key-for-vitest-at-least-32-chars";

async function initSchema(client: PrismaClient) {
  await client.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "email" TEXT NOT NULL UNIQUE,
      "emailVerified" BOOLEAN NOT NULL,
      "image" TEXT,
      "createdAt" DATETIME NOT NULL,
      "updatedAt" DATETIME NOT NULL
    );
  `);
  await client.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Session" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "expiresAt" DATETIME NOT NULL,
      "token" TEXT NOT NULL UNIQUE,
      "createdAt" DATETIME NOT NULL,
      "updatedAt" DATETIME NOT NULL,
      "ipAddress" TEXT,
      "userAgent" TEXT,
      "userId" TEXT NOT NULL,
      CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);
  await client.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Account" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "accountId" TEXT NOT NULL,
      "providerId" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "accessToken" TEXT,
      "refreshToken" TEXT,
      "idToken" TEXT,
      "accessTokenExpiresAt" DATETIME,
      "refreshTokenExpiresAt" DATETIME,
      "scope" TEXT,
      "password" TEXT,
      "createdAt" DATETIME NOT NULL,
      "updatedAt" DATETIME NOT NULL,
      CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);
  await client.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Verification" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "identifier" TEXT NOT NULL,
      "value" TEXT NOT NULL,
      "expiresAt" DATETIME NOT NULL,
      "createdAt" DATETIME,
      "updatedAt" DATETIME
    );
  `);
}

function extractSessionCookie(res: Response): string {
  const getSetCookie = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  const cookies = typeof getSetCookie === "function" ? getSetCookie.call(res.headers) : [];
  const raw = cookies.length > 0 ? cookies.join("; ") : res.headers.get("set-cookie") || "";
  return raw
    .split(/,(?=\s*[^;]+=)/)
    .map((part) => part.split(";")[0].trim())
    .filter(Boolean)
    .join("; ");
}

describe("Authentication backend (Better Auth + Prisma + API route)", () => {
  let GET: (req: Request) => Promise<Response>;
  let POST: (req: Request) => Promise<Response>;

  beforeAll(async () => {
    fs.writeFileSync(tempDbPath, "");
    await initSchema(testPrisma);
    vi.resetModules();
    const route = await import("@/app/api/auth/[...all]/route");
    GET = route.GET;
    POST = route.POST;
  });

  beforeEach(async () => {
    await testPrisma.verification.deleteMany();
    await testPrisma.session.deleteMany();
    await testPrisma.account.deleteMany();
    await testPrisma.user.deleteMany();
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
    globalForPrisma.prisma = previousGlobalPrisma;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("exports authClient", async () => {
    const { authClient } = await import("@/lib/auth-client");
    expect(authClient).toBeDefined();
    expect(typeof authClient.useSession).toBe("function");
    expect(typeof authClient.signIn.email).toBe("function");
    expect(typeof authClient.signUp.email).toBe("function");
    expect(typeof authClient.signOut).toBe("function");
  });

  it("registers a new user, persists in Prisma, and sets a session cookie", async () => {
    const res = await POST(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          email: "band@muncie.local",
          password: "password123",
          name: "Muncie Band",
        }),
      }),
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user.email).toBe("band@muncie.local");
    expect(body.user.name).toBe("Muncie Band");

    const cookie = extractSessionCookie(res);
    expect(cookie).toContain("better-auth.session_token");

    const storedUser = await testPrisma.user.findUnique({
      where: { email: "band@muncie.local" },
    });
    expect(storedUser).not.toBeNull();
    expect(storedUser?.name).toBe("Muncie Band");
  });

  it("enforces minimum password length of 8 characters on sign up", async () => {
    const res = await POST(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          email: "short@muncie.local",
          password: "short",
          name: "ShortPass",
        }),
      }),
    );

    expect(res.ok).toBe(false);
    expect(res.status).toBeGreaterThanOrEqual(400);
    const storedUser = await testPrisma.user.findUnique({
      where: { email: "short@muncie.local" },
    });
    expect(storedUser).toBeNull();
  });

  it("rejects duplicate email registration", async () => {
    const payload = {
      email: "dup@muncie.local",
      password: "password123",
      name: "First User",
    };

    const first = await POST(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify(payload),
      }),
    );
    expect(first.status).toBe(200);

    const second = await POST(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({ ...payload, name: "Second User" }),
      }),
    );
    expect(second.ok).toBe(false);
    expect(second.status).toBeGreaterThanOrEqual(400);
  });

  it("signs in with valid credentials, retrieves session, and signs out", async () => {
    await POST(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          email: "listener@muncie.local",
          password: "password123",
          name: "Listener",
        }),
      }),
    );

    const signInRes = await POST(
      new Request("http://localhost:3000/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          email: "listener@muncie.local",
          password: "password123",
        }),
      }),
    );
    expect(signInRes.status).toBe(200);
    const cookie = extractSessionCookie(signInRes);
    expect(cookie).toContain("better-auth.session_token");

    const sessionRes = await GET(
      new Request("http://localhost:3000/api/auth/get-session", {
        method: "GET",
        headers: { cookie },
      }),
    );
    expect(sessionRes.status).toBe(200);
    const sessionData = await sessionRes.json();
    expect(sessionData.user.email).toBe("listener@muncie.local");
    expect(sessionData.user.name).toBe("Listener");

    const signOutRes = await POST(
      new Request("http://localhost:3000/api/auth/sign-out", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          cookie,
        },
        body: JSON.stringify({}),
      }),
    );
    expect(signOutRes.status).toBe(200);

    const afterSignOutRes = await GET(
      new Request("http://localhost:3000/api/auth/get-session", {
        method: "GET",
        headers: { cookie },
      }),
    );
    expect(afterSignOutRes.status).toBe(200);
    const afterSignOutData = await afterSignOutRes.json();
    expect(afterSignOutData).toBeNull();
  });

  it("rejects sign in with invalid password or unknown email", async () => {
    await POST(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          email: "valid@muncie.local",
          password: "password123",
          name: "ValidUser",
        }),
      }),
    );

    const wrongPassRes = await POST(
      new Request("http://localhost:3000/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          email: "valid@muncie.local",
          password: "wrongpassword",
        }),
      }),
    );
    expect(wrongPassRes.ok).toBe(false);
    expect(wrongPassRes.status).toBe(401);

    const unknownUserRes = await POST(
      new Request("http://localhost:3000/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          email: "nobody@muncie.local",
          password: "password123",
        }),
      }),
    );
    expect(unknownUserRes.ok).toBe(false);
    expect(unknownUserRes.status).toBe(401);
  });

  it("returns null session when no cookie is provided", async () => {
    const res = await GET(
      new Request("http://localhost:3000/api/auth/get-session", {
        method: "GET",
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toBeNull();
  });
});
