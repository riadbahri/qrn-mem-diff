import type { Route } from "./+types/home";
import { Form, useLoaderData, useActionData } from "react-router";
import { getAllNotes, createNote, deleteNote } from "../lib/db.server";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Notes App - SQLite on Fly.io" },
    { name: "description", content: "A simple notes app with SQLite storage" },
  ];
}

export async function loader() {
  const notes = getAllNotes();
  return { notes };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create") {
    const title = formData.get("title");
    const content = formData.get("content");

    if (typeof title !== "string" || typeof content !== "string") {
      return { error: "Invalid form data" };
    }

    if (!title.trim() || !content.trim()) {
      return { error: "Title and content are required" };
    }

    try {
      const note = createNote({ title, content });
      return { success: true, note };
    } catch (error) {
      return { error: "Failed to create note" };
    }
  }

  if (intent === "delete") {
    const id = formData.get("id");
    if (typeof id !== "string") {
      return { error: "Invalid note ID" };
    }

    try {
      deleteNote(parseInt(id, 10));
      return { success: true, deleted: true };
    } catch (error) {
      return { error: "Failed to delete note" };
    }
  }

  return { error: "Invalid intent" };
}

export default function Home() {
  const { notes } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">
          Notes App with SQLite on Fly.io
        </h1>

        {/* Create Note Form */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            Create a New Note
          </h2>
          <Form method="post" className="space-y-4">
            <input type="hidden" name="intent" value="create" />

            <div>
              <label htmlFor="title" className="block text-sm font-medium mb-1">
                Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter note title"
              />
            </div>

            <div>
              <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-1">
                Content
              </label>
              <textarea
                id="content"
                name="content"
                required
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter note content"
              />
            </div>

            <button
              type="submit"
              className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              Create Note
            </button>

            {actionData?.error && (
              <div className="text-red-600 text-sm">{actionData.error}</div>
            )}
            {actionData?.success && !actionData?.deleted && (
              <div className="text-green-600 text-sm">Note created successfully!</div>
            )}
          </Form>
        </div>

        {/* Notes List */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            Your Notes ({notes.length})
          </h2>

          {notes.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
              No notes yet. Create your first note above!
            </div>
          ) : (
            notes.map((note) => (
              <div key={note.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-semibold text-gray-900">
                    {note.title}
                  </h3>
                  <Form method="post">
                    <input type="hidden" name="intent" value="delete" />
                    <input type="hidden" name="id" value={note.id} />
                    <button
                      type="submit"
                      className="text-red-600 hover:text-red-800 text-sm font-medium"
                    >
                      Delete
                    </button>
                  </Form>
                </div>
                <p className="text-gray-700 mb-4 whitespace-pre-wrap">
                  {note.content}
                </p>
                <div className="text-sm text-gray-500">
                  Created: {new Date(note.created_at).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
