import Database from "better-sqlite3";
import { existsSync, mkdirSync } from "fs";
import { dirname } from "path";

const DATABASE_PATH = process.env.DATABASE_PATH || "./data/sqlite.db";

// Ensure the directory exists
const dbDir = dirname(DATABASE_PATH);
if (!existsSync(dbDir)) {
  mkdirSync(dbDir, { recursive: true });
}

// Initialize SQLite database
const db = new Database(DATABASE_PATH);

// Enable WAL mode for better concurrency
db.pragma("journal_mode = WAL");

// Initialize schema with migration for existing tables
try {
  console.log("🗃️  Initializing database schema...");
  
  // First, create the table if it doesn't exist (for fresh installs)
  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
  console.log("✅ Notes table ready");

  // Check if user_id column exists, if not add it (migration for existing production data)
  const columns = db.pragma("table_info(notes)") as Array<{ name: string }>;
  const hasUserId = columns.some((col) => col.name === 'user_id');
  
  if (!hasUserId) {
    console.log("🔄 Migrating notes table: adding user_id column");
    db.exec(`
      ALTER TABLE notes ADD COLUMN user_id TEXT DEFAULT 'anonymous';
      UPDATE notes SET user_id = 'anonymous' WHERE user_id IS NULL;
    `);
    console.log("✅ Notes table migrated with user_id column");
  } else {
    console.log("✅ Notes table already has user_id column");
  }

  // Create Better Auth tables if they don't exist
  console.log("🔐 Creating Better Auth tables...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS user (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      emailVerified INTEGER NOT NULL DEFAULT 0,
      image TEXT,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS session (
      id TEXT PRIMARY KEY,
      expiresAt INTEGER NOT NULL,
      token TEXT NOT NULL UNIQUE,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      ipAddress TEXT,
      userAgent TEXT,
      userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS account (
      id TEXT PRIMARY KEY,
      accountId TEXT NOT NULL,
      providerId TEXT NOT NULL,
      userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
      accessToken TEXT,
      refreshToken TEXT,
      idToken TEXT,
      accessTokenExpiresAt INTEGER,
      refreshTokenExpiresAt INTEGER,
      scope TEXT,
      password TEXT,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS verification (
      id TEXT PRIMARY KEY,
      identifier TEXT NOT NULL,
      value TEXT NOT NULL,
      expiresAt INTEGER NOT NULL,
      createdAt INTEGER,
      updatedAt INTEGER
    );
  `);
  console.log("✅ Better Auth tables ready");

  // Now create indexes
  console.log("📊 Creating database indexes...");
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
    CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_session_userId ON session(userId);
    CREATE INDEX IF NOT EXISTS idx_account_userId ON account(userId);
  `);
  console.log("✅ Database indexes ready");
  console.log("🎉 Database schema initialization complete!");
} catch (error) {
  console.error("❌ Database migration failed:", error);
  throw error;
}

// Seed admin user - runs asynchronously after app starts
async function seedAdminUser() {
  try {
    // Dynamically import auth to avoid circular dependency
    const { auth } = await import("./auth.server.js");
    
    const adminEmail = "admin@admin.com";
    const adminPassword = "admin123456";
    const adminName = "Admin User";

    // Try to create admin user - Better Auth will handle duplicates
    try {
      const result = await auth.api.signUpEmail({
        body: {
          email: adminEmail,
          password: adminPassword,
          name: adminName,
        },
        headers: new Headers({
          'content-type': 'application/json',
        }),
      });

      if (result.user) {
        console.log("✅ Admin user created successfully!");
        console.log(`📧 Email: ${adminEmail}`);
        console.log(`🔑 Password: ${adminPassword}`);
        console.log(`⚠️  IMPORTANT: Please change the password after first login!`);
      }
    } catch (signUpError) {
      // Check if error is due to existing user
      const errorMessage = signUpError instanceof Error ? signUpError.message : String(signUpError);
      if (errorMessage.includes('already exists') || errorMessage.includes('duplicate') || errorMessage.includes('unique')) {
        console.log("✅ Admin user already exists");
      } else {
        console.error("❌ Failed to create admin user:", errorMessage);
      }
    }
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("❌ Admin user seeding failed:", errorMessage);
  }
}

// Run admin seeding after a short delay to ensure auth is initialized
setTimeout(() => {
  seedAdminUser();
}, 1000);

export interface Note {
  id: number;
  user_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface NoteInput {
  title: string;
  content: string;
}

// Get all notes for a specific user
export function getNotesForUser(userId: string): Note[] {
  const stmt = db.prepare("SELECT * FROM notes WHERE user_id = ? ORDER BY created_at DESC");
  return stmt.all(userId) as Note[];
}

// Create a note for a user
export function createNote(userId: string, input: NoteInput): Note {
  const stmt = db.prepare(
    "INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?) RETURNING *"
  );
  return stmt.get(userId, input.title, input.content) as Note;
}

// Delete a note (only if it belongs to the user)
export function deleteNote(userId: string, id: number): boolean {
  const stmt = db.prepare("DELETE FROM notes WHERE id = ? AND user_id = ?");
  const result = stmt.run(id, userId);
  return result.changes > 0;
}

// Get a single note (only if it belongs to the user)
export function getNoteById(userId: string, id: number): Note | undefined {
  const stmt = db.prepare("SELECT * FROM notes WHERE id = ? AND user_id = ?");
  return stmt.get(id, userId) as Note | undefined;
}

// Update a note (only if it belongs to the user)
export function updateNote(userId: string, id: number, input: NoteInput): Note | undefined {
  const stmt = db.prepare(
    `UPDATE notes 
     SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP 
     WHERE id = ? AND user_id = ?
     RETURNING *`
  );
  return stmt.get(input.title, input.content, id, userId) as Note | undefined;
}

export { db };