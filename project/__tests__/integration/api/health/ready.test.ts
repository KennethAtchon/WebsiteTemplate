/**
 * Integration tests for Readiness Probe API
 * Tests /api/ready endpoint with mocked dependencies
 */

// Mock dependencies BEFORE imports
jest.mock("@/shared/services/db/prisma", () => ({
  prisma: {
    $queryRaw: jest.fn(),
  },
}));

jest.mock("@/shared/services/db/redis", () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock("@/shared/middleware/api-route-protection", () => ({
  withPublicProtection: jest.fn((handler) => handler),
}));

jest.mock("@/shared/utils/debug/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

import { NextRequest } from "next/server";
import { GET } from "@/app/api/ready/route";
import { prisma } from "@/shared/services/db/prisma";
import getRedisConnection from "@/shared/services/db/redis";

const mockPrisma = prisma as jest.Mocked<typeof prisma>;
const mockGetRedisConnection = getRedisConnection as jest.MockedFunction<
  typeof getRedisConnection
>;

describe("Readiness Probe API - Integration Tests", () => {
  let mockRedis: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockRedis = {
      ping: jest.fn().mockResolvedValue("PONG"),
    };

    mockGetRedisConnection.mockReturnValue(mockRedis);
    process.env.REDIS_URL = "redis://localhost:6379";
  });

  afterEach(() => {
    delete process.env.REDIS_URL;
  });

  describe("GET /api/ready", () => {
    it("should return ready status when all checks pass", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);

      // Mock uptime to be > 5 seconds (required for readiness)
      const originalUptime = process.uptime;
      process.uptime = jest.fn(() => 10); // 10 seconds

      const request = new NextRequest("http://localhost/api/ready");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.ready).toBe(true);
      expect(data.checks).toHaveProperty("database");
      expect(data.checks).toHaveProperty("services");
      expect(data.checks.database.ready).toBe(true);
      expect(data.checks.services.ready).toBe(true);

      // Restore
      process.uptime = originalUptime;
    });

    it("should return 503 when database is not ready", async () => {
      mockPrisma.$queryRaw.mockRejectedValue(
        new Error("Database connection failed")
      );

      const request = new NextRequest("http://localhost/api/ready");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.ready).toBe(false);
      expect(data.checks.database.ready).toBe(false);
    });

    it("should return 503 when Redis is not configured", async () => {
      delete process.env.REDIS_URL;
      mockPrisma.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);

      // Mock uptime to be > 5 seconds so we can test Redis error specifically
      const originalUptime = process.uptime;
      process.uptime = jest.fn(() => 10);

      const request = new NextRequest("http://localhost/api/ready");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.ready).toBe(false);
      expect(data.checks.services.ready).toBe(false);
      expect(data.checks.services.error).toContain("Redis not configured");

      // Restore
      process.uptime = originalUptime;
    });

    it("should return 503 when Redis is not responsive", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);
      mockRedis.ping.mockRejectedValue(new Error("Redis connection failed"));

      const request = new NextRequest("http://localhost/api/ready");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.ready).toBe(false);
      expect(data.checks.services.ready).toBe(false);
    });

    it("should return 503 when memory usage is too high", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);

      // Mock high memory usage
      const originalMemoryUsage = process.memoryUsage;
      process.memoryUsage = jest.fn(() => ({
        rss: 1024 * 1024 * 1024,
        heapTotal: 100 * 1024 * 1024, // 100MB
        heapUsed: 95 * 1024 * 1024, // 95MB (95% usage)
        external: 0,
        arrayBuffers: 0,
      })) as unknown as typeof process.memoryUsage;

      const request = new NextRequest("http://localhost/api/ready");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.ready).toBe(false);
      expect(data.checks.services.ready).toBe(false);
      expect(data.checks.services.error).toContain("High memory usage");

      // Restore original
      process.memoryUsage = originalMemoryUsage;
    });

    it("should return 503 when service is still starting up", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);

      // Mock low uptime
      const originalUptime = process.uptime;
      process.uptime = jest.fn(() => 2); // 2 seconds

      const request = new NextRequest("http://localhost/api/ready");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.ready).toBe(false);
      expect(data.checks.services.ready).toBe(false);
      expect(data.checks.services.error).toContain("still starting up");

      // Restore original
      process.uptime = originalUptime;
    });

    it("should include response time in response", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);

      const request = new NextRequest("http://localhost/api/ready");
      const response = await GET(request);
      const data = await response.json();

      expect(data).toHaveProperty("response_time_ms");
      expect(typeof data.response_time_ms).toBe("number");
      expect(data.response_time_ms).toBeGreaterThanOrEqual(0);
    });

    it("should include timestamp in response", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);

      const request = new NextRequest("http://localhost/api/ready");
      const response = await GET(request);
      const data = await response.json();

      expect(data).toHaveProperty("timestamp");
      expect(typeof data.timestamp).toBe("string");
      expect(new Date(data.timestamp).getTime()).toBeGreaterThan(0);
    });

    it("should handle database timeout gracefully", async () => {
      // Prisma's $queryRaw is typed to return a PrismaPromise; for this timeout simulation
      // we cast the mock implementation to keep the test intent clear without fighting types.
      mockPrisma.$queryRaw.mockImplementation(
        (() =>
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Timeout")), 2000)
          )) as unknown as any
      );

      const request = new NextRequest("http://localhost/api/ready");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.checks.database.ready).toBe(false);
    });
  });
});
