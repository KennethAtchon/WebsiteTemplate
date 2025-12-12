/**
 * Server Actions for Calculator
 *
 * Provides server-side operations for calculator usage and export.
 */

"use server";

import { getServerUser } from "@/shared/services/auth/server-auth";
import { getTierConfig } from "@/shared/constants/subscription.constants";
import { toSubscriptionTier } from "@/shared/utils/type-guards/subscription-type-guards";
import {
  isCalculatorFree,
  CALCULATOR_TIER_REQUIREMENTS,
} from "@/shared/utils/permissions/calculator-permissions";
import { getUsageStats } from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import { withUserActionProtection } from "@/shared/middleware/server-action-protection";
import { prisma } from "@/shared/services/db/prisma";

export interface GetCalculatorUsageResult {
  success: boolean;
  error?: string;
  data?: {
    currentUsage: number;
    usageLimit: number | null;
    percentageUsed: number;
    limitReached: boolean;
  };
}

export interface ExportCalculatorDataInput {
  format: "pdf" | "excel" | "csv";
  calculationId?: string;
}

export interface ExportCalculatorDataResult {
  success: boolean;
  error?: string;
  url?: string;
  message?: string;
}

/**
 * Get calculator usage statistics
 */
async function _getCalculatorUsageAction(): Promise<GetCalculatorUsageResult> {
  try {
    const authResult = await getServerUser();
    if (!authResult) {
      return {
        success: false,
        error: "Authentication required",
      };
    }

    // Get subscription tier from Firebase Auth custom claims
    const stripeRole = toSubscriptionTier(authResult.firebaseUser.stripeRole);

    if (!stripeRole) {
      return {
        success: true,
        data: {
          currentUsage: 0,
          usageLimit: null,
          percentageUsed: 0,
          limitReached: false,
        },
      };
    }

    const tierConfig = getTierConfig(stripeRole);
    const usageLimit =
      tierConfig.features.maxCalculationsPerMonth === -1
        ? null
        : tierConfig.features.maxCalculationsPerMonth;

    // Count only gated calculators (exclude free ones)
    const freeCalculators = (
      Object.keys(CALCULATOR_TIER_REQUIREMENTS) as Array<
        keyof typeof CALCULATOR_TIER_REQUIREMENTS
      >
    ).filter((calc) => isCalculatorFree(calc));

    // Use calculator service to fetch usage stats
    const usageStats = await getUsageStats(authResult.user.id, {
      usageLimit,
      freeCalculatorTypes: freeCalculators,
    });

    return {
      success: true,
      data: usageStats,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to get calculator usage in Server Action",
      {
        service: "server-actions",
        operation: "getCalculatorUsage",
      },
      error
    );
    return {
      success: false,
      error: "Failed to fetch usage statistics",
    };
  }
}

export const getCalculatorUsageAction = withUserActionProtection(
  _getCalculatorUsageAction,
  {
    actionName: "getCalculatorUsage",
  }
);

/**
 * Export calculator data
 */
async function _exportCalculatorDataAction(
  input: ExportCalculatorDataInput
): Promise<ExportCalculatorDataResult> {
  try {
    const authResult = await getServerUser();
    if (!authResult) {
      return {
        success: false,
        error: "Authentication required",
      };
    }

    const { format, calculationId } = input;

    // Validate format
    const validFormats = ["pdf", "excel", "csv"];
    if (!format || !validFormats.includes(format.toLowerCase())) {
      return {
        success: false,
        error: "Invalid export format. Supported formats: pdf, excel, csv",
      };
    }

    // Check subscription tier from Firebase Auth custom claims
    const stripeRole = toSubscriptionTier(authResult.firebaseUser.stripeRole);

    if (!stripeRole) {
      return {
        success: false,
        error: "Active subscription required to export calculations",
      };
    }

    // Check if tier supports this export format
    const tierConfig = getTierConfig(stripeRole);
    const formatLower = format.toLowerCase();
    if (!tierConfig.features.exportFormats.includes(formatLower)) {
      return {
        success: false,
        error: `Export to ${format.toUpperCase()} is not available in your ${stripeRole} plan. Please upgrade to access this feature.`,
      };
    }

    // If calculationId is provided, verify it belongs to the user
    if (calculationId) {
      const calculation = await prisma.calculatorUsage.findFirst({
        where: {
          id: calculationId,
          userId: authResult.user.id,
        },
      });

      if (!calculation) {
        return {
          success: false,
          error: "Calculation not found",
        };
      }
    }

    // TODO: Implement actual export generation
    // For now, return a placeholder response
    debugLog.info("Export requested", {
      service: "server-actions",
      operation: "exportCalculatorData",
      userId: authResult.user.id,
      calculationId,
      format,
    });

    return {
      success: true,
      message: "Export functionality will be implemented soon",
      // In production, this would return the file URL
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to export calculator data in Server Action",
      {
        service: "server-actions",
        operation: "exportCalculatorData",
      },
      error
    );
    return {
      success: false,
      error: "Failed to export calculation",
    };
  }
}

export const exportCalculatorDataAction = withUserActionProtection(
  _exportCalculatorDataAction,
  {
    actionName: "exportCalculatorData",
  }
);
