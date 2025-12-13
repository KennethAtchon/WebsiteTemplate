/**
 * Server-Side Authentication Helpers
 *
 * Provides authentication utilities for Server Components and Server Actions.
 * Uses session cookies only (not headers) since Server Components don't receive
 * Authorization headers on normal browser navigations.
 *
 * For API routes, use requireAuth() from firebase-middleware which uses headers.
 *
 * @example
 * ```typescript
 * // In Server Component
 * import { getServerUser } from '@/shared/services/auth/server-auth';
 *
 * export default async function Page() {
 *   const authResult = await getServerUser();
 *   if (!authResult) {
 *     redirect('/sign-in');
 *   }
 *
 *   const user = await getUserProfile(authResult.user.id);
 *   return <AccountView user={user} />;
 * }
 * ```
 */

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminAuth } from "@/shared/services/firebase/admin";
import { prisma } from "@/shared/services/db/prisma";
import { debugLog } from "@/shared/utils/debug";
import { FIREBASE_SESSION_COOKIE_NAME } from "@/shared/services/auth/session-cookie";
import type {
  DatabaseUser,
  AuthResult,
} from "@/features/auth/types/auth.types";

/**
 * Extracts Firebase session cookie from Next.js cookies()
 * Server Components/Actions use cookies only (not headers)
 */
async function getSessionCookieFromRequest(): Promise<string | null> {
  const cookiesList = await cookies();
  return cookiesList.get(FIREBASE_SESSION_COOKIE_NAME)?.value || null;
}

/**
 * Gets or creates a database user for the given Firebase UID
 *
 * @param firebaseUid - Firebase UID
 * @param decodedToken - Decoded Firebase token with user info
 * @returns Database user
 */
async function getOrCreateDbUser(
  firebaseUid: string,
  decodedToken: { email?: string; name?: string }
): Promise<DatabaseUser> {
  // Find existing database user
  let dbUser = await prisma.user.findUnique({
    where: { firebaseUid },
  });

  if (!dbUser) {
    debugLog.info("Creating missing database user", {
      service: "server-auth",
      firebaseUid,
    });

    // Get the actual Firebase user record to get the most current displayName
    let userName = "User";
    try {
      const firebaseUser = await adminAuth.getUser(firebaseUid);
      userName = firebaseUser.displayName || decodedToken.name || "User";
    } catch {
      debugLog.warn("Could not fetch Firebase user for display name", {
        service: "server-auth",
        firebaseUid,
      });
      userName = decodedToken.name || "User";
    }

    dbUser = await prisma.user.create({
      data: {
        firebaseUid,
        email: decodedToken.email || "",
        name: userName,
        role: "user",
        isActive: true,
        timezone: "UTC",
      },
    });
  }

  return dbUser as DatabaseUser;
}

/**
 * Gets the authenticated user from session cookie (Server Component/Action)
 *
 * Uses cookies only (not headers) since Server Components don't receive
 * Authorization headers on normal browser navigations.
 *
 * Returns null if not authenticated. Use redirect() to handle unauthenticated users.
 *
 * @returns AuthResult with user data, or null if not authenticated
 */
export async function getServerUser(): Promise<AuthResult | null> {
  try {
    const sessionCookie = await getSessionCookieFromRequest();

    if (!sessionCookie) {
      return null;
    }

    // Verify session cookie
    const decodedToken = await adminAuth.verifySessionCookie(
      sessionCookie,
      true
    );

    // Get or create database user
    const dbUser = await getOrCreateDbUser(decodedToken.uid, decodedToken);

    return {
      firebaseUser: decodedToken,
      userId: decodedToken.uid,
      user: dbUser,
    };
  } catch (error) {
    debugLog.error("Server auth error", { service: "server-auth" }, error);
    return null;
  }
}

/**
 * Requires authentication for Server Components
 *
 * Redirects to sign-in if not authenticated.
 *
 * @returns AuthResult with user data
 * @throws Redirects to /sign-in if not authenticated
 */
export async function requireServerAuth(): Promise<AuthResult> {
  const authResult = await getServerUser();

  if (!authResult) {
    redirect("/sign-in");
  }

  return authResult;
}

/**
 * Requires admin authentication for Server Components
 *
 * Redirects to sign-in if not authenticated, or home if not admin.
 *
 * @returns AuthResult with user data (guaranteed to be admin)
 * @throws Redirects if not authenticated or not admin
 */
export async function requireServerAdmin(): Promise<AuthResult> {
  const authResult = await requireServerAuth();

  // Check if user is admin (from Firebase custom claims or database)
  const isAdmin =
    authResult.firebaseUser.role === "admin" ||
    authResult.user.role === "admin";

  if (!isAdmin) {
    redirect("/");
  }

  return authResult;
}
