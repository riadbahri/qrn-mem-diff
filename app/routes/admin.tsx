import type { Route } from "./+types/admin";
import { Form, useLoaderData, useActionData } from "react-router";
import { requireAdmin, auth } from "~/lib/auth.server";
import { db } from "~/lib/db.server";

export function meta() {
  return [{ title: "Admin - User Management" }];
}

interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await requireAdmin(request);
  
  // Get all users from better-auth's user table
  const users = db.prepare("SELECT id, email, name, createdAt FROM user ORDER BY createdAt DESC").all() as User[];
  
  return { users, currentUser: session.user };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create") {
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const name = formData.get("name") as string;

    if (!email || !password || !name) {
      return { error: "All fields are required" };
    }

    if (password.length < 8) {
      return { error: "Password must be at least 8 characters" };
    }

    try {
      // Use better-auth's API to create user
      const response = await auth.api.signUpEmail({
        body: { email, password, name },
      });
      
      if (!response) {
        return { error: "Failed to create user" };
      }
      
      return { success: true, message: "User created successfully" };
    } catch (error: any) {
      return { error: error.message || "Failed to create user" };
    }
  }

  if (intent === "delete") {
    const userId = formData.get("userId") as string;
    
    if (!userId) {
      return { error: "User ID is required" };
    }

    // Prevent deleting admin
    const user = db.prepare("SELECT email FROM user WHERE id = ?").get(userId) as { email: string } | undefined;
    if (user?.email === "admin@admin.com") {
      return { error: "Cannot delete admin user" };
    }

    try {
      // Delete user's sessions first
      db.prepare("DELETE FROM session WHERE userId = ?").run(userId);
      // Delete user's accounts (for OAuth, if any)
      db.prepare("DELETE FROM account WHERE userId = ?").run(userId);
      // Delete user's notes
      db.prepare("DELETE FROM notes WHERE user_id = ?").run(userId);
      // Delete the user
      db.prepare("DELETE FROM user WHERE id = ?").run(userId);
      
      return { success: true, message: "User deleted successfully" };
    } catch (error: any) {
      return { error: error.message || "Failed to delete user" };
    }
  }

  if (intent === "reset-password") {
    const userId = formData.get("userId") as string;
    const newPassword = formData.get("newPassword") as string;
    
    if (!userId || !newPassword) {
      return { error: "User ID and new password are required" };
    }

    if (newPassword.length < 8) {
      return { error: "Password must be at least 8 characters" };
    }

    try {
      // Get user info
      const user = db.prepare("SELECT email FROM user WHERE id = ?").get(userId) as { email: string } | undefined;
      if (!user) {
        return { error: "User not found" };
      }

      // Delete existing auth sessions and account records
      db.prepare("DELETE FROM session WHERE userId = ?").run(userId);
      db.prepare("DELETE FROM account WHERE userId = ? AND providerId = 'credential'").run(userId);
      
      // Use Better Auth's built-in password hashing (scrypt)
      const ctx = await auth.$context;
      const hashedPassword = await ctx.password.hash(newPassword);
      
      // Generate a random ID for the account (matches Better Auth's format)
      const generateId = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < 32; i++) {
          result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
      };
      
      db.prepare(`
        INSERT INTO account (id, accountId, providerId, userId, password, createdAt, updatedAt)
        VALUES (?, ?, 'credential', ?, ?, ?, ?)
      `).run(
        generateId(),  // Random ID for the account record
        userId,        // accountId should be the userId (matches Better Auth's convention)
        userId,
        hashedPassword,
        Date.now(),
        Date.now()
      );
      
      return { success: true, message: `Password reset for ${user.email}` };
    } catch (error: any) {
      return { error: error.message || "Failed to reset password" };
    }
  }

  return { error: "Invalid action" };
}

export default function Admin() {
  const { users, currentUser } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900">User Management</h1>
          <div className="flex items-center gap-4">
            <a href="/profile" className="text-blue-600 hover:text-blue-800 font-medium">
              Profile
            </a>
            <a href="/" className="text-blue-600 hover:text-blue-800 font-medium">
              ← Back to Notes
            </a>
          </div>
        </div>

        {/* Create User Form */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Create New User</h2>
          <Form method="post" className="space-y-4">
            <input type="hidden" name="intent" value="create" />
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="John Doe"
                />
              </div>
              
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="user@example.com"
                />
              </div>
              
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  required
                  minLength={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition-colors"
            >
              Create User
            </button>

            {actionData?.error && (
              <div className="text-red-600 text-sm">{actionData.error}</div>
            )}
            {actionData?.success && (
              <div className="text-green-600 text-sm">{actionData.message}</div>
            )}
          </Form>
        </div>

        {/* Reset Password Form */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Reset User Password</h2>
          <Form method="post" className="space-y-4">
            <input type="hidden" name="intent" value="reset-password" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="resetUserId" className="block text-sm font-medium text-gray-700 mb-1">
                  Select User
                </label>
                <select
                  id="resetUserId"
                  name="userId"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choose a user...</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  id="newPassword"
                  name="newPassword"
                  required
                  minLength={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              className="bg-orange-600 text-white px-6 py-2 rounded-md hover:bg-orange-700 transition-colors"
            >
              Reset Password
            </button>
          </Form>
        </div>

        {/* Users List */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <h2 className="text-2xl font-semibold text-gray-800 p-6 border-b">
            All Users ({users.length})
          </h2>
          
          <div className="divide-y">
            {users.map((user) => (
              <div key={user.id} className="p-6 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-gray-900">{user.name}</p>
                  <p className="text-gray-600 text-sm">{user.email}</p>
                  <p className="text-gray-400 text-xs mt-1">
                    Created: {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                </div>
                
                <div className="flex gap-2">
                  <Form method="post" className="inline">
                    <input type="hidden" name="intent" value="reset-password" />
                    <input type="hidden" name="userId" value={user.id} />
                    <input 
                      type="password" 
                      name="newPassword" 
                      placeholder="New password" 
                      required 
                      minLength={8}
                      className="px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                    <button
                      type="submit"
                      onClick={(e) => {
                        const form = e.currentTarget.form;
                        const passwordInput = form?.querySelector('input[name="newPassword"]') as HTMLInputElement;
                        if (!passwordInput?.value || !confirm(`Reset password for ${user.email}?`)) {
                          e.preventDefault();
                        }
                      }}
                      className="text-orange-600 hover:text-orange-800 text-sm font-medium ml-2"
                    >
                      Reset Password
                    </button>
                  </Form>
                  
                  {user.email === "admin@admin.com" ? (
                    <span className="text-gray-400 text-sm italic">Admin</span>
                  ) : (
                    <Form method="post" className="inline">
                      <input type="hidden" name="intent" value="delete" />
                      <input type="hidden" name="userId" value={user.id} />
                      <button
                        type="submit"
                        onClick={(e) => {
                          if (!confirm(`Delete user ${user.email}?`)) {
                            e.preventDefault();
                          }
                        }}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </Form>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}