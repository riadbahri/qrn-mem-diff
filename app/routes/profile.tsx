import type { Route } from "./+types/profile";
import { Form, useLoaderData, useActionData, Link } from "react-router";
import { requireAuth, auth } from "~/lib/auth.server";
import { useState } from "react";

export function meta() {
  return [{ title: "Profile" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await requireAuth(request);
  return { user: session.user };
}

export async function action({ request }: Route.ActionArgs) {
  const session = await requireAuth(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "change-password") {
    const currentPassword = formData.get("currentPassword") as string;
    const newPassword = formData.get("newPassword") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      return { error: "All password fields are required" };
    }

    if (newPassword.length < 8) {
      return { error: "New password must be at least 8 characters" };
    }

    if (newPassword === currentPassword) {
      return { error: "New password must be different from current password" };
    }

    if (newPassword !== confirmPassword) {
      return { error: "New passwords don't match" };
    }

    try {
      // Use Better Auth's changePassword API
      await auth.api.changePassword({
        body: {
          currentPassword,
          newPassword,
        },
        headers: request.headers,
      });

      return { success: true, message: "Password changed successfully!" };
    } catch (error: any) {
      if (error.message?.includes("INVALID_PASSWORD")) {
        return { error: "Current password is incorrect" };
      }
      return { error: error.message || "Failed to change password" };
    }
  }

  return { error: "Invalid action" };
}

export default function Profile() {
  const { user } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-6">
              <Link to="/" className="text-xl font-bold text-gray-900">
                Notes App
              </Link>
              <Link to="/main" className="text-blue-600 font-medium">
                Main
              </Link>
              <Link to="/profile" className="text-blue-600 font-medium">
                Profile
              </Link>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-gray-600">{user.email}</span>
              {user.email === "admin@admin.com" && (
                <Link
                  to="/admin"
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  Admin Panel
                </Link>
              )}
              <Form method="post" action="/logout">
                <button
                  type="submit"
                  className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
                >
                  Sign Out
                </button>
              </Form>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Profile</h1>

        {/* User Information Card */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">User Information</h2>
          <div className="space-y-3">
            <div className="flex items-center">
              <span className="text-gray-600 font-medium w-24">Name:</span>
              <span className="text-gray-900">{user.name || "Not set"}</span>
            </div>
            <div className="flex items-center">
              <span className="text-gray-600 font-medium w-24">Email:</span>
              <span className="text-gray-900">{user.email}</span>
            </div>
            <div className="flex items-center">
              <span className="text-gray-600 font-medium w-24">User ID:</span>
              <span className="text-gray-500 text-sm font-mono">{user.id}</span>
            </div>
            <div className="flex items-center">
              <span className="text-gray-600 font-medium w-24">Created:</span>
              <span className="text-gray-900">
                {new Date(user.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Change Password Card */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Change Password</h2>
          
          {actionData?.success && (
            <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
              {actionData.message}
            </div>
          )}
          
          {actionData?.error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {actionData.error}
            </div>
          )}

          <Form method="post" className="space-y-4">
            <input type="hidden" name="intent" value="change-password" />
            
            <div>
              <label 
                htmlFor="currentPassword" 
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="currentPassword"
                  name="currentPassword"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter your current password"
                />
              </div>
            </div>

            <div>
              <label 
                htmlFor="newPassword" 
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="newPassword"
                  name="newPassword"
                  required
                  minLength={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter your new password (min 8 characters)"
                />
              </div>
            </div>

            <div>
              <label 
                htmlFor="confirmPassword" 
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="confirmPassword"
                  name="confirmPassword"
                  required
                  minLength={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Confirm your new password"
                />
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="showPassword"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="mr-2"
              />
              <label htmlFor="showPassword" className="text-sm text-gray-600">
                Show passwords
              </label>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Change Password
              </button>
            </div>
          </Form>
        </div>

        {/* Account Security Tips */}
        <div className="mt-8 bg-blue-50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">Password Security Tips:</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Use at least 8 characters with a mix of letters, numbers, and symbols</li>
            <li>• Don't reuse passwords from other accounts</li>
            <li>• Change your password regularly</li>
            <li>• Never share your password with others</li>
          </ul>
        </div>
      </div>
    </div>
  );
}