/**
 * Integration tests for Order Server Actions
 * Tests order creation, retrieval, and management workflows
 */

// Mock dependencies BEFORE imports
jest.mock("@/shared/services/auth/server-auth", () => ({
  requireServerAuth: jest.fn(),
  getServerUser: jest.fn(),
  requireServerAdmin: jest.fn(),
}));

jest.mock("@/shared/services/db/prisma", () => ({
  prisma: {
    order: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
  },
}));

jest.mock("@/shared/services/db/services", () => ({
  createOrder: jest.fn(),
  updateOrder: jest.fn(),
  deleteOrder: jest.fn(),
  getOrderById: jest.fn(),
  getOrders: jest.fn(),
}));

jest.mock("@/shared/middleware/server-action-protection", () => ({
  withUserActionProtection: jest.fn((fn) => fn),
  withAdminActionProtection: jest.fn((fn) => fn),
}));

jest.mock("@/shared/utils/debug/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

jest.mock("next/cache", () => ({
  revalidatePath: jest.fn(),
}));

import {
  requireServerAuth,
  getServerUser,
  requireServerAdmin,
} from "@/shared/services/auth/server-auth";
import { prisma } from "@/shared/services/db/prisma";
import {
  createOrder,
  updateOrder,
  deleteOrder,
  getOrderById,
} from "@/shared/services/db/services";
import {
  createOrderAction,
  getOrderByIdAction,
  getOrderBySessionAction,
} from "@/app/(customer)/(main)/orders/actions";
import {
  createOrderAction as adminCreateOrderAction,
  updateOrderAction,
  deleteOrderAction,
} from "@/app/admin/orders/actions";

const mockRequireServerAuth = requireServerAuth as jest.MockedFunction<
  typeof requireServerAuth
>;
const mockGetServerUser = getServerUser as jest.MockedFunction<
  typeof getServerUser
>;
const mockRequireServerAdmin = requireServerAdmin as jest.MockedFunction<
  typeof requireServerAdmin
>;
const mockPrisma = prisma as jest.Mocked<typeof prisma>;
const mockCreateOrder = createOrder as jest.MockedFunction<typeof createOrder>;
const mockUpdateOrder = updateOrder as jest.MockedFunction<typeof updateOrder>;
const mockDeleteOrder = deleteOrder as jest.MockedFunction<typeof deleteOrder>;
const mockGetOrderById = getOrderById as jest.MockedFunction<
  typeof getOrderById
>;

describe("Order Integration Tests", () => {
  const mockUser = {
    id: "user-123",
    email: "test@example.com",
    name: "Test User",
    role: "user",
  };

  const mockAdmin = {
    id: "admin-123",
    email: "admin@example.com",
    name: "Admin User",
    role: "admin",
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("1. Customer Order Actions", () => {
    describe("createOrderAction", () => {
      it("should create order successfully for authenticated user", async () => {
        mockRequireServerAuth.mockResolvedValue({
          user: mockUser,
        } as any);

        const mockCreatedOrder = {
          id: "order-123",
          userId: mockUser.id,
          totalAmount: 100,
          status: "pending",
          createdAt: new Date(),
          user: {
            id: mockUser.id,
            name: mockUser.name,
            email: mockUser.email,
          },
        };

        mockCreateOrder.mockResolvedValue(mockCreatedOrder as any);

        const result = await createOrderAction({
          userId: mockUser.id,
          totalAmount: 100,
          status: "pending",
        });

        expect(result.success).toBe(true);
        expect(result.order).toBeDefined();
        expect(result.order?.id).toBe("order-123");
        expect(mockCreateOrder).toHaveBeenCalledWith({
          user: { connect: { id: mockUser.id } },
          totalAmount: 100,
          status: "pending",
          stripeSessionId: undefined,
        });
      });

      it("should require authentication", async () => {
        mockRequireServerAuth.mockRejectedValue(new Error("Unauthorized"));

        const result = await createOrderAction({
          userId: mockUser.id,
          totalAmount: 100,
        });

        expect(result.success).toBe(false);
        expect(result.error).toBeDefined();
      });

      it("should prevent users from creating orders for others", async () => {
        mockRequireServerAuth.mockResolvedValue({
          user: mockUser,
        } as any);

        const result = await createOrderAction({
          userId: "other-user-id",
          totalAmount: 100,
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain("Unauthorized");
        expect(mockCreateOrder).not.toHaveBeenCalled();
      });

      it("should allow admins to create orders for any user", async () => {
        mockRequireServerAuth.mockResolvedValue({
          user: mockAdmin,
        } as any);

        const mockCreatedOrder = {
          id: "order-123",
          userId: "other-user-id",
          totalAmount: 100,
          status: "pending",
          createdAt: new Date(),
          user: {
            id: "other-user-id",
            name: "Other User",
            email: "other@example.com",
          },
        };

        mockCreateOrder.mockResolvedValue(mockCreatedOrder as any);

        const result = await createOrderAction({
          userId: "other-user-id",
          totalAmount: 100,
        });

        expect(result.success).toBe(true);
        expect(mockCreateOrder).toHaveBeenCalled();
      });

      it("should validate required fields", async () => {
        mockRequireServerAuth.mockResolvedValue({
          user: mockUser,
        } as any);

        const result = await createOrderAction({
          userId: "",
          totalAmount: undefined as any,
        });

        expect(result.success).toBe(false);
        expect(result.error).toBeDefined();
        // Validation should prevent order creation
        expect(mockCreateOrder).not.toHaveBeenCalled();
      });
    });

    describe("getOrderByIdAction", () => {
      it("should get order by ID for authenticated user", async () => {
        mockGetServerUser.mockResolvedValue({
          user: mockUser,
        } as any);

        const mockOrder = {
          id: "order-123",
          userId: mockUser.id,
          totalAmount: 100,
          status: "paid",
          createdAt: new Date(),
          isDeleted: false,
          user: {
            id: mockUser.id,
            name: mockUser.name,
            email: mockUser.email,
            phone: null,
            address: null,
          },
        };

        (mockPrisma.order.findUnique as jest.Mock).mockResolvedValue(
          mockOrder as any
        );

        const result = await getOrderByIdAction("order-123");

        expect(result.success).toBe(true);
        expect(result.order).toBeDefined();
        expect(result.order?.id).toBe("order-123");
        expect(mockPrisma.order.findUnique).toHaveBeenCalledWith({
          where: {
            id: "order-123",
            userId: mockUser.id,
            isDeleted: false,
          },
          include: { user: true },
        });
      });

      it("should require authentication", async () => {
        mockGetServerUser.mockResolvedValue(null);

        const result = await getOrderByIdAction("order-123");

        expect(result.success).toBe(false);
        expect(result.error).toBe("Authentication required");
      });

      it("should return error if order not found", async () => {
        mockGetServerUser.mockResolvedValue({
          user: mockUser,
        } as any);

        (mockPrisma.order.findUnique as jest.Mock).mockResolvedValue(null);

        const result = await getOrderByIdAction("non-existent");

        expect(result.success).toBe(false);
        expect(result.error).toBe("Order not found");
      });

      it("should only return orders belonging to the user", async () => {
        mockGetServerUser.mockResolvedValue({
          user: mockUser,
        } as any);

        // Order belongs to different user - not found because userId doesn't match
        (mockPrisma.order.findUnique as jest.Mock).mockResolvedValue(null);

        const result = await getOrderByIdAction("order-123");

        expect(result.success).toBe(false);
        expect(result.error).toBe("Order not found");
      });
    });

    describe("getOrderBySessionAction", () => {
      it("should get order by Stripe session ID", async () => {
        mockGetServerUser.mockResolvedValue({
          user: mockUser,
        } as any);

        const mockOrder = {
          id: "order-123",
          userId: mockUser.id,
          stripeSessionId: "session-123",
          totalAmount: 100,
          status: "paid",
          createdAt: new Date(),
          isDeleted: false,
          user: {
            id: mockUser.id,
            name: mockUser.name,
            email: mockUser.email,
          },
        };

        (mockPrisma.order.findFirst as jest.Mock).mockResolvedValue(
          mockOrder as any
        );

        const result = await getOrderBySessionAction("session-123");

        expect(result.success).toBe(true);
        expect(result.order).toBeDefined();
        expect(result.order?.stripeSessionId).toBe("session-123");
        expect(mockPrisma.order.findFirst).toHaveBeenCalledWith({
          where: {
            stripeSessionId: "session-123",
            userId: mockUser.id,
            isDeleted: false,
          },
          include: { user: true },
        });
      });

      it("should require authentication", async () => {
        mockGetServerUser.mockResolvedValue(null);

        const result = await getOrderBySessionAction("session-123");

        expect(result.success).toBe(false);
        expect(result.error).toBe("Authentication required");
      });

      it("should validate session ID", async () => {
        mockGetServerUser.mockResolvedValue({
          user: mockUser,
        } as any);

        const result = await getOrderBySessionAction("");

        expect(result.success).toBe(false);
        expect(result.error).toBe("Session ID is required");
      });
    });
  });

  describe("2. Admin Order Actions", () => {
    describe("adminCreateOrderAction", () => {
      it("should create order as admin", async () => {
        mockRequireServerAdmin.mockResolvedValue({ user: mockAdmin } as any);

        const mockCreatedOrder = {
          id: "order-123",
          userId: "user-123",
          totalAmount: 100,
          status: "pending",
          createdAt: new Date(),
          user: {
            id: "user-123",
            name: "User",
            email: "user@example.com",
          },
        };

        mockCreateOrder.mockResolvedValue(mockCreatedOrder as any);

        const result = await adminCreateOrderAction({
          userId: "user-123",
          totalAmount: 100,
          status: "pending",
        });

        expect(result.success).toBe(true);
        expect(result.order).toBeDefined();
        expect(mockCreateOrder).toHaveBeenCalled();
      });

      it("should require admin authentication", async () => {
        mockRequireServerAdmin.mockRejectedValue(new Error("Unauthorized"));

        const result = await adminCreateOrderAction({
          userId: "user-123",
          totalAmount: 100,
        });

        expect(result.success).toBe(false);
        expect(result.error).toBeDefined();
      });

      it("should validate required fields", async () => {
        mockRequireServerAdmin.mockResolvedValue({ user: mockAdmin } as any);

        const result = await adminCreateOrderAction({
          userId: "",
          totalAmount: undefined as any,
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain("required");
      });
    });

    describe("updateOrderAction", () => {
      it("should update order as admin", async () => {
        mockRequireServerAdmin.mockResolvedValue({ user: mockAdmin } as any);

        const mockUpdatedOrder = {
          id: "order-123",
          userId: "user-123",
          totalAmount: 150,
          status: "paid",
          createdAt: new Date(),
          user: {
            id: "user-123",
            name: "User",
            email: "user@example.com",
          },
        };

        mockUpdateOrder.mockResolvedValue(mockUpdatedOrder as any);

        const result = await updateOrderAction({
          id: "order-123",
          status: "paid",
          totalAmount: 150,
        });

        expect(result.success).toBe(true);
        expect(result.order).toBeDefined();
        expect(mockUpdateOrder).toHaveBeenCalledWith("order-123", {
          status: "paid",
          totalAmount: 150,
        });
      });

      it("should require admin authentication", async () => {
        mockRequireServerAdmin.mockRejectedValue(new Error("Unauthorized"));

        const result = await updateOrderAction({
          id: "order-123",
          status: "paid",
        });

        expect(result.success).toBe(false);
        expect(result.error).toBeDefined();
      });
    });

    describe("deleteOrderAction", () => {
      it("should soft delete order as admin", async () => {
        mockRequireServerAdmin.mockResolvedValue({ user: mockAdmin } as any);

        // Mock existing order for the existence check
        const mockExistingOrder = {
          id: "order-123",
          userId: "user-123",
          totalAmount: 100,
          status: "paid",
          isDeleted: false,
          createdAt: new Date(),
        };

        const mockDeletedOrder = {
          id: "order-123",
          userId: "user-123",
          totalAmount: 100,
          status: "paid",
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: "admin-123",
          createdAt: new Date(),
          user: {
            id: "user-123",
            name: "User",
            email: "user@example.com",
          },
        };

        mockGetOrderById.mockResolvedValue(mockExistingOrder as any);
        mockDeleteOrder.mockResolvedValue(mockDeletedOrder as any);

        const result = await deleteOrderAction({
          id: "order-123",
          deletedBy: "admin-123",
        });

        expect(result.success).toBe(true);
        // Verify getOrderById was called to check existence
        expect(mockGetOrderById).toHaveBeenCalledWith("order-123");
        // Verify deleteOrder was called
        expect(mockDeleteOrder).toHaveBeenCalled();
      });

      it("should require admin authentication", async () => {
        mockRequireServerAdmin.mockRejectedValue(new Error("Unauthorized"));

        const result = await deleteOrderAction({
          id: "order-123",
        });

        expect(result.success).toBe(false);
        expect(result.error).toBeDefined();
      });
    });
  });

  describe("3. Order Service Integration", () => {
    it("should integrate order service with server actions", async () => {
      mockRequireServerAuth.mockResolvedValue({
        user: mockUser,
      } as any);

      const mockCreatedOrder = {
        id: "order-123",
        userId: mockUser.id,
        totalAmount: 100,
        status: "pending",
        createdAt: new Date(),
        user: {
          id: mockUser.id,
          name: mockUser.name,
          email: mockUser.email,
        },
      };

      mockCreateOrder.mockResolvedValue(mockCreatedOrder as any);

      // Create order via server action
      const createResult = await createOrderAction({
        userId: mockUser.id,
        totalAmount: 100,
      });

      expect(createResult.success).toBe(true);

      // Verify order service was called
      expect(mockCreateOrder).toHaveBeenCalled();
    });

    it("should handle service errors gracefully", async () => {
      mockRequireServerAuth.mockResolvedValue({
        user: mockUser,
      } as any);

      mockCreateOrder.mockRejectedValue(new Error("Database error"));

      const result = await createOrderAction({
        userId: mockUser.id,
        totalAmount: 100,
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to create order");
    });
  });
});
