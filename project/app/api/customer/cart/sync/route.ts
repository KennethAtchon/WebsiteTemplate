import { NextRequest, NextResponse } from "next/server";
import { prisma } from '@/shared/services/db/prisma';
import { CartItem } from '@/shared/components/layout/cart-context';
import debugLog from '@/shared/utils/debug';
import { withUserProtection } from '@/shared/middleware/api-route-protection';
import { requireAuth } from '@/features/auth/services/firebase-middleware';

/**
 * Validates cart items against existing products in the database.
 * Removes items that reference non-existent products.
 */
async function validateCartItems(cartItems: CartItem[]): Promise<CartItem[]> {
  if (cartItems.length === 0) return cartItems;

  try {
    // Get all product IDs from cart
    const productIds = cartItems.map(item => item.id);

    // Query database to find existing active therapies
    const existingTherapies = await prisma.therapy.findMany({
      where: {
        id: { in: productIds },
        isDeleted: false // Only allow active therapies in cart
      },
      select: { id: true }
    });

    const existingTherapyIds = new Set(existingTherapies.map(t => t.id));

    // Filter out cart items that reference non-existent therapies
    const validCartItems = cartItems.filter(item => {
      const isValid = existingTherapyIds.has(item.id);

      if (!isValid) {
        debugLog.warn('Removing invalid cart item during validation',
          { service: 'customer-cart-sync', operation: 'validateCartItems' },
          { invalidItemId: item.id, itemQuantity: item.quantity }
        );
      }

      return isValid;
    });

    if (validCartItems.length !== cartItems.length) {
      debugLog.info('Validated and cleaned cart items',
        { service: 'customer-cart-sync', operation: 'validateCartItems' },
        {
          originalCount: cartItems.length,
          validCount: validCartItems.length,
          removedCount: cartItems.length - validCartItems.length
        }
      );
    }

    return validCartItems;
  } catch (error) {
    debugLog.error('Failed to validate cart items',
      { service: 'customer-cart-sync', operation: 'validateCartItems' },
      error
    );
    // Return original cart items if validation fails
    return cartItems;
  }
}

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

    const dbUser = await prisma.user.findUnique({
      where: {
        firebaseUid: user.firebaseUid,
        isDeleted: false // Only sync cart for active users
      },
      select: { cartItems: true }
    });

    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const rawCartItems = (dbUser.cartItems as unknown as CartItem[]) || [];

    // Validate cart items before returning
    const validCartItems = await validateCartItems(rawCartItems);

    // If items were filtered out, update the user's cart in the database
    if (validCartItems.length !== rawCartItems.length) {
      debugLog.info('Cleaned invalid items from user cart during GET',
        { service: 'customer-cart-sync', operation: 'GET' },
        {
          originalCount: rawCartItems.length,
          validCount: validCartItems.length,
          removedCount: rawCartItems.length - validCartItems.length
        }
      );

      try {
        await prisma.user.update({
          where: { firebaseUid: user.firebaseUid },
          data: { cartItems: validCartItems }
        });
      } catch (updateError) {
        debugLog.error('Failed to update cleaned cart in database',
          { service: 'customer-cart-sync', operation: 'GET' },
          updateError
        );
      }
    }

    return NextResponse.json({ cartItems: validCartItems });
  } catch (error) {
    debugLog.error('Failed to retrieve cart', { service: 'customer-cart-sync', operation: 'GET' }, error);
    return NextResponse.json(
      { error: "Failed to retrieve cart" },
      { status: 500 }
    );
  }
}

async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  const { user } = authResult;

  try {

    const { cartItems, mergeStrategy = "client" } = await request.json();

    if (!Array.isArray(cartItems)) {
      return NextResponse.json({ error: "Invalid cart items" }, { status: 400 });
    }

    // Validate cart items against existing products to prevent saving invalid items
    const validCartItems = await validateCartItems(cartItems);

    let finalCartItems = validCartItems;

    // If merge strategy is specified, handle intelligent merging
    if (mergeStrategy === "merge") {
      if (!user.firebaseUid) {
        return NextResponse.json({ error: "Invalid user data" }, { status: 400 });
      }

      const dbUser = await prisma.user.findUnique({
        where: {
          firebaseUid: user.firebaseUid,
          isDeleted: false // Only sync cart for active users
        },
        select: { cartItems: true }
      });

      if (dbUser?.cartItems) {
        const serverCartItems = (dbUser.cartItems as unknown as CartItem[]);
        // Validate server cart items too
        const validServerCartItems = await validateCartItems(serverCartItems);
        const mergedCart = new Map<string, CartItem>();

        // Add server items first
        validServerCartItems.forEach(item => {
          mergedCart.set(item.id, item);
        });

        // Merge or add client items (prioritizing client quantities)
        validCartItems.forEach((clientItem: CartItem) => {
          const existing = mergedCart.get(clientItem.id);
          if (existing) {
            // Use higher quantity between server and client
            mergedCart.set(clientItem.id, {
              ...clientItem,
              quantity: Math.max(existing.quantity, clientItem.quantity)
            });
          } else {
            mergedCart.set(clientItem.id, clientItem);
          }
        });

        finalCartItems = Array.from(mergedCart.values());
      }
    }

    // Update user's cart in database
    if (!user.firebaseUid) {
      return NextResponse.json({ error: "Invalid user data" }, { status: 400 });
    }

    await prisma.user.update({
      where: { firebaseUid: user.firebaseUid },
      data: { cartItems: finalCartItems }
    });

    return NextResponse.json({ 
      success: true, 
      cartItems: finalCartItems,
      merged: mergeStrategy === "merge" 
    });
  } catch (error) {
    debugLog.error('Failed to save cart', { service: 'customer-cart-sync', operation: 'POST' }, error);
    return NextResponse.json(
      { error: "Failed to save cart" },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withUserProtection(getHandler, {
  rateLimitType: 'customer'
});
export const POST = withUserProtection(postHandler, {
  rateLimitType: 'customer'
});
