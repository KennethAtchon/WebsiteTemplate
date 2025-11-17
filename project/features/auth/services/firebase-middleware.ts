import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from "@/shared/services/firebase/admin"
import { prisma } from '@/shared/services/db/prisma'
import { debugLog } from "@/shared/utils/debug"
import type { 
  DatabaseUser, 
  FirebaseDecodedToken, 
  AdminAuthResult, 
  AdminAuthResultWithDbUserId 
} from '@/features/auth/types/auth.types'

export async function requireAuth(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')
    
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

    
    // Find or create database user
    let dbUser = await prisma.user.findUnique({
      where: { firebaseUid: decodedToken.uid }
    })

    if (!dbUser) {
      debugLog.info("Creating missing database user", { service: "auth-middleware", firebaseUid: decodedToken.uid });
      
      // Get the actual Firebase user record to get the most current displayName
      let userName = 'User';
      try {
        const firebaseUser = await adminAuth.getUser(decodedToken.uid);
        userName = firebaseUser.displayName || decodedToken.name || 'User';
      } catch (error) {
        debugLog.warn("Could not fetch Firebase user for display name", { service: "auth-middleware", firebaseUid: decodedToken.uid });
        userName = decodedToken.name || 'User';
      }
      
      dbUser = await prisma.user.create({
        data: {
          firebaseUid: decodedToken.uid,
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
        firebaseUid: decodedToken.uid,
        oldTimezone: dbUser.timezone,
        newTimezone: detectedTimezone
      });
      
      dbUser = await prisma.user.update({
        where: { firebaseUid: decodedToken.uid },
        data: { timezone: detectedTimezone }
      });
    }

    return { 
      user: dbUser,           // Database user object
      firebaseUser: decodedToken // Firebase user object
    }
  } catch (error) {
    debugLog.error("Error in requireAuth middleware", { service: "auth-middleware" }, error);
    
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
}


// Function overloads
export async function requireAdmin(request: NextRequest): Promise<AdminAuthResult | NextResponse>;
export async function requireAdmin(request: NextRequest, options: { includeDbUserId: true }): Promise<AdminAuthResultWithDbUserId | NextResponse>;
export async function requireAdmin(request: NextRequest, options: { includeDbUserId?: boolean } = {}): Promise<AdminAuthResult | AdminAuthResultWithDbUserId | NextResponse> {
  try {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')
    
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
    
    // Find database user
    let dbUser = await prisma.user.findUnique({
      where: { firebaseUid: decodedToken.uid }
    })

    if (!dbUser) {
      debugLog.info("Creating missing database user", { service: "auth-middleware", firebaseUid: decodedToken.uid });
      
      // Get the actual Firebase user record to get the most current displayName
      let userName = 'User';
      try {
        const firebaseUser = await adminAuth.getUser(decodedToken.uid);
        userName = firebaseUser.displayName || decodedToken.name || 'User';
      } catch (error) {
        debugLog.warn("Could not fetch Firebase user for display name", { service: "auth-middleware", firebaseUid: decodedToken.uid });
        userName = decodedToken.name || 'User';
      }
      
      dbUser = await prisma.user.create({
        data: {
          firebaseUid: decodedToken.uid,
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
        firebaseUid: decodedToken.uid,
        oldTimezone: dbUser.timezone,
        newTimezone: detectedTimezone
      });
      
      dbUser = await prisma.user.update({
        where: { firebaseUid: decodedToken.uid },
        data: { timezone: detectedTimezone }
      });
    }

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
      debugLog.error("Error syncing Firebase custom claims with database role", { service: "auth-middleware" }, error);
    }

    const result = { 
      firebaseUser: decodedToken,
      userId: decodedToken.uid,
      user: dbUser as DatabaseUser // Database user object - firebaseUid is validated above
    }

    // Include database user ID when requested
    if (options.includeDbUserId) {
      return {
        ...result,
        dbUserId: dbUser.id,
        staffId: dbUser.id // Alias for availability/staff operations
      }
    }

    return result
  } catch (error) {
    debugLog.error("Error in requireAdmin middleware", { service: "auth-middleware" }, error);
    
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
}

export async function getAuthUser(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')
    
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