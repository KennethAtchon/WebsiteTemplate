import { NextRequest, NextResponse } from "next/server";
import { sendTestEmail } from "@/shared/services/email/resend";
import { debugLog } from "@/shared/utils/debug";

/**
 * Test endpoint for debugging email functionality
 * POST /api/test/email
 * Body: { email: "test@example.com" }
 */
export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email address is required" },
        { status: 400 }
      );
    }

    debugLog.info("Testing email functionality", { service: "email-test" }, { email });

    const result = await sendTestEmail(email);

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: "Test email sent successfully",
        emailId: result.id
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to send test email",
          details: result.error
        },
        { status: 500 }
      );
    }
  } catch (error) {
    debugLog.error("Email test failed", { service: "email-test" }, error);
    return NextResponse.json(
      { error: "Email test failed", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}