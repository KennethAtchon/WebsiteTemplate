/**
 * Unit tests for Order Service
 * Tests order CRUD operations and business logic
 */

// Mock dependencies BEFORE imports
jest.mock("@/shared/services/db/prisma", () => ({
  prisma: {
    order: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
    },
  },
}));

jest.mock("@/shared/utils/helpers/pagination", () => ({
  createDateRangeConditions: jest.fn((dateFrom, dateTo, field) => {
    const conditions: any = {};
    if (dateFrom || dateTo) {
      conditions[field] = {};
      if (dateFrom) conditions[field].gte = new Date(dateFrom);
      if (dateTo) conditions[field].lte = new Date(dateTo);
    }
    return conditions;
  }),
}));

import { prisma } from "@/shared/services/db/prisma";
import {
  getOrders,
  getCustomerOrders,
  getOrderById,
  createOrder,
  updateOrder,
  deleteOrder,
  getTotalRevenue,
} from "@/shared/services/db/services/order-service";

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe("Order Service - Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("1. getOrders", () => {
    it("should return paginated orders", async () => {
      const mockOrders = [
        {
          id: "order-1",
          userId: "user-1",
          totalAmount: 100,
          status: "paid",
          createdAt: new Date(),
          user: { id: "user-1", name: "User 1", email: "user1@example.com" },
        },
      ];

      (mockPrisma.order.findMany as jest.Mock).mockResolvedValue(
        mockOrders as any
      );
      (mockPrisma.order.count as jest.Mock).mockResolvedValue(1);

      const result = await getOrders({ page: 1, limit: 50 });

      expect(result.orders).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(50);
      expect(result.hasMore).toBe(false);
      expect(result.hasPrevious).toBe(false);
    });

    it("should filter by customer ID", async () => {
      (mockPrisma.order.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.order.count as jest.Mock).mockResolvedValue(0);

      await getOrders({ customerId: "user-123" });

      const whereClause = (mockPrisma.order.findMany as jest.Mock).mock
        .calls[0]?.[0]?.where;
      expect(whereClause.userId).toBe("user-123");
    });

    it("should filter by status", async () => {
      (mockPrisma.order.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.order.count as jest.Mock).mockResolvedValue(0);

      await getOrders({ status: "pending" });

      const whereClause = (mockPrisma.order.findMany as jest.Mock).mock
        .calls[0]?.[0]?.where;
      expect(whereClause.status).toBe("pending");
    });

    it("should search by order ID, name, or email", async () => {
      (mockPrisma.order.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.order.count as jest.Mock).mockResolvedValue(0);

      await getOrders({ search: "test" });

      const whereClause = (mockPrisma.order.findMany as jest.Mock).mock
        .calls[0]?.[0]?.where;
      expect(whereClause.OR).toBeDefined();
      expect(Array.isArray(whereClause.OR)).toBe(true);
    });

    it("should exclude deleted orders by default", async () => {
      (mockPrisma.order.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.order.count as jest.Mock).mockResolvedValue(0);

      await getOrders();

      const whereClause = (mockPrisma.order.findMany as jest.Mock).mock
        .calls[0]?.[0]?.where;
      expect(whereClause.isDeleted).toBe(false);
    });

    it("should include deleted orders when requested", async () => {
      (mockPrisma.order.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.order.count as jest.Mock).mockResolvedValue(0);

      await getOrders({ includeDeleted: true });

      const whereClause = (mockPrisma.order.findMany as jest.Mock).mock
        .calls[0]?.[0]?.where;
      expect(whereClause.isDeleted).toBeUndefined();
    });
  });

  describe("2. getCustomerOrders", () => {
    it("should get orders for specific customer", async () => {
      (mockPrisma.order.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.order.count as jest.Mock).mockResolvedValue(0);

      await getCustomerOrders("user-123", { page: 1, limit: 10 });

      const whereClause = (mockPrisma.order.findMany as jest.Mock).mock
        .calls[0]?.[0]?.where;
      expect(whereClause.userId).toBe("user-123");
    });
  });

  describe("3. getOrderById", () => {
    it("should get order by ID", async () => {
      const mockOrder = {
        id: "order-123",
        userId: "user-123",
        totalAmount: 100,
        status: "paid",
        user: { id: "user-123", name: "User", email: "user@example.com" },
      };

      (mockPrisma.order.findFirst as jest.Mock).mockResolvedValue(
        mockOrder as any
      );

      const result = await getOrderById("order-123");

      expect(result).toBeDefined();
      expect(result?.id).toBe("order-123");
      expect(mockPrisma.order.findFirst).toHaveBeenCalledWith({
        where: { id: "order-123", isDeleted: false },
        include: { user: { select: { id: true, name: true, email: true } } },
      });
    });

    it("should restrict by user ID when provided", async () => {
      (mockPrisma.order.findFirst as jest.Mock).mockResolvedValue(null);

      await getOrderById("order-123", "user-123");

      const whereClause = (mockPrisma.order.findFirst as jest.Mock).mock
        .calls[0]?.[0]?.where;
      expect(whereClause.userId).toBe("user-123");
    });

    it("should return null if order not found", async () => {
      (mockPrisma.order.findFirst as jest.Mock).mockResolvedValue(null);

      const result = await getOrderById("non-existent");

      expect(result).toBeNull();
    });
  });

  describe("4. createOrder", () => {
    it("should create order successfully", async () => {
      const mockOrder = {
        id: "order-123",
        userId: "user-123",
        totalAmount: 100,
        status: "pending",
        user: { id: "user-123", name: "User", email: "user@example.com" },
      };

      (mockPrisma.order.create as jest.Mock).mockResolvedValue(
        mockOrder as any
      );

      const result = await createOrder({
        user: { connect: { id: "user-123" } },
        totalAmount: 100,
        status: "pending",
      });

      expect(result).toBeDefined();
      expect(result.id).toBe("order-123");
      expect(mockPrisma.order.create).toHaveBeenCalled();
    });
  });

  describe("5. updateOrder", () => {
    it("should update order successfully", async () => {
      const mockOrder = {
        id: "order-123",
        userId: "user-123",
        totalAmount: 150,
        status: "paid",
        user: { id: "user-123", name: "User", email: "user@example.com" },
      };

      (mockPrisma.order.update as jest.Mock).mockResolvedValue(
        mockOrder as any
      );

      const result = await updateOrder("order-123", {
        status: "paid",
        totalAmount: 150,
      });

      expect(result).toBeDefined();
      expect(result.status).toBe("paid");
      expect(mockPrisma.order.update).toHaveBeenCalledWith({
        where: { id: "order-123" },
        data: { status: "paid", totalAmount: 150 },
        include: { user: { select: { id: true, name: true, email: true } } },
      });
    });
  });

  describe("6. deleteOrder", () => {
    it("should soft delete order", async () => {
      const mockOrder = {
        id: "order-123",
        userId: "user-123",
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy: "admin-123",
        user: { id: "user-123", name: "User", email: "user@example.com" },
      };

      (mockPrisma.order.update as jest.Mock).mockResolvedValue(
        mockOrder as any
      );

      const result = await deleteOrder("order-123", "admin-123");

      expect(result.isDeleted).toBe(true);
      expect(result.deletedBy).toBe("admin-123");
      expect(mockPrisma.order.update).toHaveBeenCalledWith({
        where: { id: "order-123" },
        data: {
          isDeleted: true,
          deletedAt: expect.any(Date),
          deletedBy: "admin-123",
        },
        include: { user: { select: { id: true, name: true, email: true } } },
      });
    });

    it("should use default deletedBy if not provided", async () => {
      const mockOrder = {
        id: "order-123",
        isDeleted: true,
        deletedBy: "admin",
        user: { id: "user-123", name: "User", email: "user@example.com" },
      };

      (mockPrisma.order.update as jest.Mock).mockResolvedValue(
        mockOrder as any
      );

      await deleteOrder("order-123");

      const updateCall = (mockPrisma.order.update as jest.Mock).mock
        .calls[0]?.[0];
      expect(updateCall).toBeDefined();
      if (updateCall?.data) {
        expect(updateCall.data.deletedBy).toBe("admin");
      }
    });
  });

  describe("7. getTotalRevenue", () => {
    it("should calculate total revenue from paid orders", async () => {
      (mockPrisma.order.aggregate as jest.Mock).mockResolvedValue({
        _sum: { totalAmount: 1000 },
      } as any);

      const result = await getTotalRevenue();

      expect(result).toBe(1000);
      expect(mockPrisma.order.aggregate).toHaveBeenCalledWith({
        where: { status: "paid", isDeleted: false },
        _sum: { totalAmount: true },
      });
    });

    it("should filter by date range", async () => {
      const dateFrom = new Date("2024-01-01");
      const dateTo = new Date("2024-12-31");

      (mockPrisma.order.aggregate as jest.Mock).mockResolvedValue({
        _sum: { totalAmount: 500 },
      } as any);

      await getTotalRevenue(dateFrom, dateTo);

      const aggregateCall = (mockPrisma.order.aggregate as jest.Mock).mock
        .calls[0]?.[0];
      expect(aggregateCall).toBeDefined();
      if (aggregateCall?.where) {
        expect(aggregateCall.where.createdAt).toBeDefined();
        expect(aggregateCall.where.createdAt.gte).toEqual(dateFrom);
        expect(aggregateCall.where.createdAt.lte).toEqual(dateTo);
      }
    });

    it("should return 0 if no revenue", async () => {
      (mockPrisma.order.aggregate as jest.Mock).mockResolvedValue({
        _sum: { totalAmount: null },
      } as any);

      const result = await getTotalRevenue();

      expect(result).toBe(0);
    });
  });
});
