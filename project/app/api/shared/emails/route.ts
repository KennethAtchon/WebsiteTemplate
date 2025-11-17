import { NextResponse } from "next/server";
import { sendOrderConfirmationEmail } from '@/shared/services/email/resend';
import debugLog from '@/shared/utils/debug';
import { withMutationProtection } from '@/shared/middleware/api-route-protection';

// POST send order confirmation email (PUBLIC - customers get confirmation emails)
async function postHandler(request: Request) {
  try {
    const body = await request.json();
    const {
      customerName,
      customerEmail,
      orderId,
      therapies,
      totalAmount,
      address,
      phone,
      // medicalNotes removed
      preferredContact,
    } = body;

    // Validate required fields
    if (!customerName || !customerEmail || !orderId || !therapies || !totalAmount) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Send confirmation email
    const result = await sendOrderConfirmationEmail({
      customerName,
      customerEmail,
      orderId,
      therapies,
      totalAmount,
      address,
      phone,
      // medicalNotes removed
      preferredContact,
    });

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: "Confirmation email sent successfully",
        emailId: result.id,
      });
    } else {
      return NextResponse.json(
        { error: "Failed to send confirmation email", details: result.error },
        { status: 500 }
      );
    }
  } catch (error) {
    debugLog.error('Failed to send confirmation email', { service: 'emails', operation: 'POST' }, error);
    return NextResponse.json(
      { error: "Failed to send confirmation email" },
      { status: 500 }
    );
  }
}

// API Route Protection
export const POST = withMutationProtection(postHandler, {
  rateLimitType: 'public'
});
