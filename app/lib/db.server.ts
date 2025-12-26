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

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at DESC);
`);

export interface Note {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface NoteInput {
  title: string;
  content: string;
}

export function getAllNotes(): Note[] {
  const stmt = db.prepare("SELECT * FROM notes ORDER BY created_at DESC");
  return stmt.all() as Note[];
}

export function getNoteById(id: number): Note | undefined {
  const stmt = db.prepare("SELECT * FROM notes WHERE id = ?");
  return stmt.get(id) as Note | undefined;
}

export function createNote(input: NoteInput): Note {
  const stmt = db.prepare(
    "INSERT INTO notes (title, content) VALUES (?, ?) RETURNING *"
  );
  return stmt.get(input.title, input.content) as Note;
}

export function updateNote(id: number, input: NoteInput): Note | undefined {
  const stmt = db.prepare(
    `UPDATE notes 
     SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP 
     WHERE id = ? 
     RETURNING *`
  );
  return stmt.get(input.title, input.content, id) as Note | undefined;
}

export function deleteNote(id: number): boolean {
  const stmt = db.prepare("DELETE FROM notes WHERE id = ?");
  const result = stmt.run(id);
  return result.changes > 0;
}

export { db };