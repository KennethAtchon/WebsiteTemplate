/**
 * Server Actions for Developer Tools
 *
 * Provides server-side operations for database table visualization and manipulation.
 */

"use server";

import { revalidatePath } from "next/cache";
import { requireServerAdmin } from "@/shared/services/auth/server-auth";
import { debugLog } from "@/shared/utils/debug";
import { withAdminActionProtection } from "@/shared/middleware/server-action-protection";
import {
  getTableConfigs,
  generateExpectedParams,
  type TableConfig,
} from "@/shared/utils/system/prisma-introspection";

export interface FetchTableDataInput {
  tableName: string;
  page?: number;
  limit?: number;
  includeDeleted?: boolean;
}

export interface FetchTableDataResult {
  success: boolean;
  error?: string;
  data?: Array<Record<string, unknown>>;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasMore: boolean;
    hasPrevious: boolean;
  };
}

export interface CreateTableRecordInput {
  tableName: string;
  data: Record<string, unknown>;
}

export interface CreateTableRecordResult {
  success: boolean;
  error?: string;
  record?: Record<string, unknown>;
}

/**
 * Get schema data (table configs and expected params)
 */
async function _getSchemaDataAction(): Promise<{
  success: boolean;
  error?: string;
  tables?: TableConfig[];
  expectedParamsMap?: Record<string, Record<string, string>>;
}> {
  try {
    await requireServerAdmin();

    const tableConfigs = getTableConfigs();

    const paramsMap: Record<string, Record<string, string>> = {};
    for (const table of tableConfigs) {
      paramsMap[table.name] = generateExpectedParams(table.name);
    }

    return {
      success: true,
      tables: tableConfigs,
      expectedParamsMap: paramsMap,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to get schema data in Server Action",
      { service: "server-actions", operation: "getSchemaData" },
      error
    );
    return {
      success: false,
      error: "Failed to load schema data",
    };
  }
}

export const getSchemaDataAction = withAdminActionProtection(
  _getSchemaDataAction,
  {
    actionName: "getSchemaData",
  }
);

/**
 * Fetch table data with pagination
 */
async function _fetchTableDataAction(
  input: FetchTableDataInput
): Promise<FetchTableDataResult> {
  try {
    await requireServerAdmin();

    const { tableName, page = 1, limit = 50, includeDeleted = true } = input;

    // Get table config to find the model
    const tableConfigs = await getTableConfigs();
    const tableConfig = tableConfigs.find((t) => t.name === tableName);

    if (!tableConfig) {
      return {
        success: false,
        error: `Table ${tableName} not found`,
      };
    }

    // Map table names to Prisma model names (camelCase)
    const modelMap: Record<string, string> = {
      User: "user",
      Order: "order",
      ContactMessage: "contactMessage",
    };

    const modelName = modelMap[tableName];
    if (!modelName) {
      return {
        success: false,
        error: `Model ${tableName} not supported`,
      };
    }

    // Get Prisma client
    const { prisma } = await import("@/shared/services/db/prisma");

    // Build query options
    const skip = (page - 1) * limit;
    const where: any = {};

    // Handle soft deletes if the model has deletedAt
    if (!includeDeleted && tableConfig.fieldsInfo.deletedAt) {
      where.deletedAt = null;
    }

    // Access model dynamically
    const model = (prisma as any)[modelName];
    if (!model) {
      return {
        success: false,
        error: `Model ${modelName} not found in Prisma client`,
      };
    }

    // Get total count
    const totalCount = await model.count({
      where,
    });

    // Fetch data
    const data = await model.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    });

    const totalPages = Math.ceil(totalCount / limit);

    return {
      success: true,
      data: data.map((item: any) => {
        // Convert Prisma Decimal to number for JSON serialization
        const converted: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(item)) {
          if (
            value &&
            typeof value === "object" &&
            "toNumber" in value &&
            typeof value.toNumber === "function"
          ) {
            converted[key] = value.toNumber();
          } else {
            converted[key] = value;
          }
        }
        return converted;
      }),
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        hasMore: page < totalPages,
        hasPrevious: page > 1,
      },
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to fetch table data in Server Action",
      {
        service: "server-actions",
        operation: "fetchTableData",
        tableName: input.tableName,
      },
      error
    );
    return {
      success: false,
      error: "Failed to fetch table data",
    };
  }
}

export const fetchTableDataAction = withAdminActionProtection(
  _fetchTableDataAction,
  {
    actionName: "fetchTableData",
  }
);

/**
 * Create a new record in a table
 */
async function _createTableRecordAction(
  input: CreateTableRecordInput
): Promise<CreateTableRecordResult> {
  try {
    await requireServerAdmin();

    const { tableName, data } = input;

    // Map table names to Prisma model names (camelCase)
    const modelMap: Record<string, string> = {
      User: "user",
      Order: "order",
      ContactMessage: "contactMessage",
    };

    const modelName = modelMap[tableName];
    if (!modelName) {
      return {
        success: false,
        error: `Table ${tableName} not supported`,
      };
    }

    // Get Prisma client
    const { prisma } = await import("@/shared/services/db/prisma");

    // Access model dynamically
    const model = (prisma as any)[modelName];
    if (!model) {
      return {
        success: false,
        error: `Model ${modelName} not found in Prisma client`,
      };
    }

    // Create record
    const record = await model.create({
      data,
    });

    // Revalidate developer page
    revalidatePath("/admin/developer");

    // Convert Prisma Decimal to number for JSON serialization
    const converted: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(record)) {
      if (
        value &&
        typeof value === "object" &&
        "toNumber" in value &&
        typeof value.toNumber === "function"
      ) {
        converted[key] = value.toNumber();
      } else {
        converted[key] = value;
      }
    }

    return {
      success: true,
      record: converted,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to create table record in Server Action",
      {
        service: "server-actions",
        operation: "createTableRecord",
        tableName: input.tableName,
      },
      error
    );

    // Handle Prisma-specific errors
    const errorCode =
      error && typeof error === "object" && "code" in error ? error.code : null;
    if (errorCode === "P2002") {
      return {
        success: false,
        error: "Record with this data already exists",
      };
    }

    const errorMessage =
      error && typeof error === "object" && "message" in error
        ? (error as Error).message
        : "Failed to create record";

    return {
      success: false,
      error: errorMessage,
    };
  }
}

export const createTableRecordAction = withAdminActionProtection(
  _createTableRecordAction,
  {
    actionName: "createTableRecord",
  }
);
