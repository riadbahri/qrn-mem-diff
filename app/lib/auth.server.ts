import { betterAuth } from "better-auth";
import Database from "better-sqlite3";
import { existsSync, mkdirSync } from "fs";
import { dirname } from "path";

const DATABASE_PATH = process.env.DATABASE_PATH || "./data/sqlite.db";

// Ensure the directory exists
const dbDir = dirname(DATABASE_PATH);
if (!existsSync(dbDir)) {
  mkdirSync(dbDir, { recursive: true });
}

const db = new Database(DATABASE_PATH);
db.pragma("journal_mode = WAL");

export const auth = betterAuth({
  database: db,
  secret: process.env.BETTER_AUTH_SECRET || "your-secret-key-at-least-32-chars-long",
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  trustedOrigins: [
    "http://localhost:3000",
    "http://localhost:5173", // Vite dev server
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
    "https://qrn-mem-diff.fly.dev", // Production URL
    ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ? process.env.BETTER_AUTH_TRUSTED_ORIGINS.split(",") : []),
  ],
  rateLimit: {
    window: 900000, // 15 minutes in milliseconds
    max: 10, // 10 attempts per window (more lenient than default)
    storage: "memory", // Use in-memory storage for rate limiting
  },
  emailAndPassword: {
    enabled: true,
  },
});

// Get session from request
export async function getSession(request: Request) {
  return auth.api.getSession({ headers: request.headers });
}

// Require auth - redirects to /login if not authenticated
export async function requireAuth(request: Request) {
  const session = await getSession(request);
  if (!session) {
    throw new Response(null, { status: 302, headers: { Location: "/login" } });
  }
  return session;
}

// Require admin - redirects if not admin
export async function requireAdmin(request: Request) {
  const session = await requireAuth(request);
  if (session.user.email !== "admin@admin.com") {
    throw new Response(null, { status: 302, headers: { Location: "/" } });
  }
  return session;
}

export { db as authDb };