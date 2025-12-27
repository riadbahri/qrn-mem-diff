import type { Route } from "./+types/home";
import { Form, useLoaderData, useActionData } from "react-router";
import { getNotesForUser, createNote, deleteNote } from "~/lib/db.server";
import { requireAuth } from "~/lib/auth.server";
import { signOut } from "~/lib/auth.client";

export function meta() {
  return [
    { title: "Notes App" },
    { name: "description", content: "Your personal notes" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await requireAuth(request);
  const notes = getNotesForUser(session.user.id);
  const isAdmin = session.user.email === "admin@admin.com";
  return { notes, user: session.user, isAdmin };
}

export async function action({ request }: Route.ActionArgs) {
  const session = await requireAuth(request);
  const userId = session.user.id;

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
      const note = createNote(userId, { title, content });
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
      deleteNote(userId, parseInt(id, 10));
      return { success: true, deleted: true };
    } catch (error) {
      return { error: "Failed to delete note" };
    }
  }

  return { error: "Invalid intent" };
}

export default function Home() {
  const { notes, user, isAdmin } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  async function handleSignOut() {
    await signOut();
    window.location.href = "/login";
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900">Your Notes</h1>
          <div className="flex items-center gap-4">
            {isAdmin && (
              <a href="/admin" className="text-blue-600 hover:text-blue-800 font-medium">
                Admin
              </a>
            )}
            <a href="/main" className="text-blue-600 hover:text-blue-800 font-medium">
              Main
            </a>
            <a href="/profile" className="text-blue-600 hover:text-blue-800 font-medium">
              Profile
            </a>
            <span className="text-gray-600">{user.email}</span>
            <button
              onClick={handleSignOut}
              className="text-red-600 hover:text-red-800 text-sm font-medium"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Create Note Form */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Create a New Note</h2>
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
              <div className="text-green-600 text-sm">Note created!</div>
            )}
          </Form>
        </div>

        {/* Notes List */}
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">
          Your Notes ({notes.length})
        </h2>
        {notes.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
            No notes yet. Create your first note above!
          </div>
        ) : (
          <div className="space-y-4">
            {notes.map((note) => (
              <div key={note.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-semibold text-gray-900">{note.title}</h3>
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
                <p className="text-gray-700 mb-4 whitespace-pre-wrap">{note.content}</p>
                <div className="text-sm text-gray-500">
                  Created: {new Date(note.created_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}