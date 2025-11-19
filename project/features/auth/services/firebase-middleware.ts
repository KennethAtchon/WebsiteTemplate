import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from "@/shared/services/firebase/admin"
import { prisma } from '@/shared/services/db/prisma'
import { debugLog } from "@/shared/utils/debug"
import type { 
  DatabaseUser,
  AuthResult,
  AdminAuthResultWithDbUserId 
} from '@/features/auth/types/auth.types'

/**
 * Extracts and verifies the Firebase ID token from the request headers
 */
function getTokenFromRequest(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization')
  return authHeader?.replace('Bearer ', '') || null
}

/**
 * Handles authentication errors and returns appropriate error responses
 */
function handleAuthError(error: unknown): NextResponse {
  debugLog.error("Authentication error", { service: "auth-middleware" }, error);
  
  if (error && typeof error === 'object' && 'code' in error && error.code === 'auth/id-token-expired') {
    return NextResponse.json(
      { error: 'Token expired' },
      { status: 401 }
    );
  }
  
  return NextResponse.json(
    { error: 'Invalid token' },
    { status: 401 }
  );
}

/**
 * Gets or creates a database user for the given Firebase UID
 * Also handles timezone updates if detected from headers
 */
async function getOrCreateDbUser(
  firebaseUid: string,
  decodedToken: { email?: string; name?: string },
  detectedTimezone: string | null
): Promise<DatabaseUser> {
  // Find existing database user
  let dbUser = await prisma.user.findUnique({
    where: { firebaseUid }
  })

  if (!dbUser) {
    debugLog.info("Creating missing database user", { 
      service: "auth-middleware", 
      firebaseUid 
    });
    
    // Get the actual Firebase user record to get the most current displayName
    let userName = 'User';
    try {
      const firebaseUser = await adminAuth.getUser(firebaseUid);
      userName = firebaseUser.displayName || decodedToken.name || 'User';
    } catch (error) {
      debugLog.warn("Could not fetch Firebase user for display name", { 
        service: "auth-middleware", 
        firebaseUid 
      });
      userName = decodedToken.name || 'User';
    }
    
    dbUser = await prisma.user.create({
      data: {
        firebaseUid,
        email: decodedToken.email || '',
        name: userName,
        role: 'user',
        isActive: true,
        timezone: detectedTimezone || 'UTC'
      }
    });
  } else if (detectedTimezone && dbUser.timezone !== detectedTimezone) {
    // Update timezone only if detected timezone is provided and different
    debugLog.info("Updating user timezone", { 
      service: "auth-middleware", 
      firebaseUid,
      oldTimezone: dbUser.timezone,
      newTimezone: detectedTimezone
    });
    
    dbUser = await prisma.user.update({
      where: { firebaseUid },
      data: { timezone: detectedTimezone }
    });
  }

  return dbUser as DatabaseUser;
}

/**
 * Requires authentication for any user
 * Returns the authenticated user's database record and Firebase token
 */
export async function requireAuth(request: NextRequest): Promise<AuthResult | NextResponse> {
  try {
    const token = getTokenFromRequest(request);
    
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify the Firebase ID token
    const decodedToken = await adminAuth.verifyIdToken(token)
    
    // Detect user's timezone from headers
    const detectedTimezone = request.headers.get('x-timezone')
    
    // Get or create database user
    const dbUser = await getOrCreateDbUser(
      decodedToken.uid,
      decodedToken,
      detectedTimezone
    )

    return { 
      firebaseUser: decodedToken,
      userId: decodedToken.uid,
      user: dbUser
    }
  } catch (error) {
    return handleAuthError(error);
  }
}

/**
 * Requires admin authentication
 * Always includes dbUserId and staffId for convenience
 */
export async function requireAdmin(request: NextRequest): Promise<AdminAuthResultWithDbUserId | NextResponse> {
  try {
    const token = getTokenFromRequest(request);
    
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify the Firebase ID token
    const decodedToken = await adminAuth.verifyIdToken(token)
    
    // Detect user's timezone from headers
    const detectedTimezone = request.headers.get('x-timezone')
    
    // Get or create database user
    const dbUser = await getOrCreateDbUser(
      decodedToken.uid,
      decodedToken,
      detectedTimezone
    )

    // Check if user has admin role in database
    if (dbUser.role !== 'admin') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    // Ensure firebaseUid is not null for our return types
    if (!dbUser.firebaseUid) {
      return NextResponse.json(
        { error: 'Invalid user data - missing Firebase UID' },
        { status: 500 }
      );
    }

    // Sync Firebase custom claims with database role if they differ
    try {
      const firebaseRole = decodedToken.role;
      if (firebaseRole !== dbUser.role) {
        debugLog.info("Syncing role mismatch", {
          service: "auth-middleware",
          firebaseRole,
          databaseRole: dbUser.role,
          userId: decodedToken.uid
        });
        await adminAuth.setCustomUserClaims(decodedToken.uid, { role: dbUser.role });
      }
    } catch (error) {
      debugLog.error("Error syncing Firebase custom claims with database role", { 
        service: "auth-middleware" 
      }, error);
    }

    return { 
      firebaseUser: decodedToken,
      userId: decodedToken.uid,
      user: dbUser,
      dbUserId: dbUser.id,
      staffId: dbUser.id // Alias for availability/staff operations
    }
  } catch (error) {
    return handleAuthError(error);
  }
}

/**
 * Gets the authenticated Firebase user without requiring database user lookup
 * Returns null if authentication fails (non-throwing)
 */
export async function getAuthUser(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    
    if (!token) {
      return null
    }

    const decodedToken = await adminAuth.verifyIdToken(token)
    return decodedToken
  } catch (error) {
    debugLog.error("Error getting auth user", { service: "auth-middleware" }, error);
    return null;
  }
}