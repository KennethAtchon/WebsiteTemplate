/**
 * Integration tests for Health Check API
 * Tests /api/health endpoint with mocked dependencies
 */

// Mock dependencies BEFORE imports
jest.mock("@/shared/services/db/prisma", () => ({
  prisma: {
    $queryRaw: jest.fn(),
  },
  getQueryStats: jest.fn(),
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

jest.mock("@/shared/utils/config/envUtil", () => ({
  APP_ENV: "test",
}));

import { NextRequest } from "next/server";
import { GET } from "@/app/api/health/route";
import { prisma, getQueryStats } from "@/shared/services/db/prisma";
import getRedisConnection from "@/shared/services/db/redis";

const mockPrisma = prisma as jest.Mocked<typeof prisma>;
const mockGetQueryStats = getQueryStats as jest.MockedFunction<
  typeof getQueryStats
>;
const mockGetRedisConnection = getRedisConnection as jest.MockedFunction<
  typeof getRedisConnection
>;

describe("Health Check API - Integration Tests", () => {
  let mockRedis: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockRedis = {
      ping: jest.fn().mockResolvedValue("PONG"),
      set: jest.fn().mockResolvedValue("OK"),
      get: jest.fn().mockResolvedValue("ok"),
      del: jest.fn().mockResolvedValue(1),
    };

    mockGetRedisConnection.mockReturnValue(mockRedis);
    process.env.REDIS_URL = "redis://localhost:6379";
  });

  afterEach(() => {
    delete process.env.REDIS_URL;
  });

  describe("GET /api/health", () => {
    it("should return healthy status when all checks pass", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ health_check: 1 }]) // First query
        .mockResolvedValueOnce([{ user_count: 0 }]); // Second query

      mockGetQueryStats.mockReturnValue({
        totalQueries: 10,
        averageTime: 50,
        slowQueries: 0,
        errorQueries: 0,
        topSlowQueries: [],
      });

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.status).toBe("healthy");
      expect(data.checks).toHaveProperty("database");
      expect(data.checks).toHaveProperty("redis");
      expect(data.checks).toHaveProperty("service");
      expect(data.checks).toHaveProperty("database_performance");
      expect(data.checks.database.status).toBe("healthy");
      expect(data.checks.redis.status).toBe("healthy");
    });

    it("should return unhealthy status when database check fails", async () => {
      mockPrisma.$queryRaw.mockRejectedValue(
        new Error("Database connection failed")
      );

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.status).toBe("unhealthy");
      expect(data.checks.database.status).toBe("unhealthy");
    });

    it("should return unhealthy status when Redis check fails", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ health_check: 1 }])
        .mockResolvedValueOnce([{ user_count: 0 }]);

      mockRedis.ping.mockRejectedValue(new Error("Redis connection failed"));

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.status).toBe("unhealthy");
      expect(data.checks.redis.status).toBe("unhealthy");
    });

    it("should return unhealthy status when Redis is not configured", async () => {
      delete process.env.REDIS_URL;

      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ health_check: 1 }])
        .mockResolvedValueOnce([{ user_count: 0 }]);

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.status).toBe("unhealthy");
      expect(data.checks.redis.status).toBe("unhealthy");
      expect(data.checks.redis.error).toContain("REDIS_URL");
    });

    it("should include database performance metrics", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ health_check: 1 }])
        .mockResolvedValueOnce([{ user_count: 0 }])
        .mockResolvedValueOnce([{ active_connections: BigInt(5) }]);

      mockGetQueryStats.mockReturnValue({
        totalQueries: 100,
        averageTime: 25,
        slowQueries: 0,
        errorQueries: 0,
        topSlowQueries: [],
      });

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(data.checks.database_performance.status).toBe("healthy");
      expect(data.checks.database_performance.details).toHaveProperty(
        "queries_last_5_min"
      );
      expect(data.checks.database_performance.details).toHaveProperty(
        "avg_query_time_ms"
      );
    });

    it("should return unhealthy when database performance is poor", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ health_check: 1 }])
        .mockResolvedValueOnce([{ user_count: 0 }]);

      mockGetQueryStats.mockReturnValue({
        totalQueries: 100,
        averageTime: 25,
        slowQueries: 5, // Slow queries detected
        errorQueries: 0,
        topSlowQueries: [],
      });

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(data.checks.database_performance.status).toBe("unhealthy");
    });

    it("should include service health metrics", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ health_check: 1 }])
        .mockResolvedValueOnce([{ user_count: 0 }]);

      mockGetQueryStats.mockReturnValue({
        totalQueries: 0,
        averageTime: 0,
        slowQueries: 0,
        errorQueries: 0,
        topSlowQueries: [],
      });

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(data.checks.service.status).toBe("healthy");
      expect(data.checks.service.details).toHaveProperty("uptime");
      expect(data.checks.service.details).toHaveProperty("memory_usage_mb");
      expect(data.checks.service.details).toHaveProperty("node_version");
    });

    it("should include response time in response", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ health_check: 1 }])
        .mockResolvedValueOnce([{ user_count: 0 }]);

      mockGetQueryStats.mockReturnValue({
        totalQueries: 0,
        averageTime: 0,
        slowQueries: 0,
        errorQueries: 0,
        topSlowQueries: [],
      });

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(data).toHaveProperty("response_time_ms");
      expect(typeof data.response_time_ms).toBe("number");
      expect(data.response_time_ms).toBeGreaterThanOrEqual(0);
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

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.checks.database.status).toBe("unhealthy");
    });

    it("should handle Redis timeout gracefully", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ health_check: 1 }])
        .mockResolvedValueOnce([{ user_count: 0 }]);

      mockRedis.ping.mockImplementation(
        () =>
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Timeout")), 2000)
          )
      );

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.checks.redis.status).toBe("unhealthy");
    });

    it("should include timestamp in response", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([{ health_check: 1 }])
        .mockResolvedValueOnce([{ user_count: 0 }]);

      mockGetQueryStats.mockReturnValue({
        totalQueries: 0,
        averageTime: 0,
        slowQueries: 0,
        errorQueries: 0,
        topSlowQueries: [],
      });

      const request = new NextRequest("http://localhost/api/health");
      const response = await GET(request);
      const data = await response.json();

      expect(data).toHaveProperty("timestamp");
      expect(typeof data.timestamp).toBe("string");
      expect(new Date(data.timestamp).getTime()).toBeGreaterThan(0);
    });
  });
});
