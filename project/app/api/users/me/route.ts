import { prisma } from "@/shared/services/db/prisma";
import { NextResponse, NextRequest } from "next/server";
import { safeLogError } from "@/shared/utils/security/pii-sanitization";
import { withUserProtection } from "@/shared/middleware/api-route-protection";
import { requireAuth } from "@/features/auth/services/firebase-middleware";

async function getHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  const { user } = authResult;

  try {
    if (!user.firebaseUid) {
      return NextResponse.json({ error: "Invalid user data" }, { status: 400 });
    }

    const userData = await prisma.user.findUnique({
      where: {
        firebaseUid: user.firebaseUid,
        isDeleted: false,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        timezone: true,
      },
    });

    if (!userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(userData);
  } catch (error) {
    safeLogError("Error fetching user data", error, {
      service: "users",
      operation: "GET_ME",
    });
    return NextResponse.json(
      { error: "Failed to fetch user data" },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withUserProtection(getHandler, {
  rateLimitType: "auth",
});
