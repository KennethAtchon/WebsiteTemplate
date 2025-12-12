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
  hasCalculatorAccess,
  CALCULATOR_TIER_REQUIREMENTS,
  isCalculatorFree,
} from "@/shared/utils/permissions/calculator-permissions";
import { getUsageStats } from "@/shared/services/db/services";
import { debugLog } from "@/shared/utils/debug";
import { withUserActionProtection } from "@/shared/middleware/server-action-protection";
import { prisma } from "@/shared/services/db/prisma";
import type {
  CalculationType,
  MortgageInputs,
  LoanInputs,
  InvestmentInputs,
  RetirementInputs,
  CalculationResponse,
} from "@/features/calculator/types/calculator.types";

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

export interface PerformCalculationInput {
  type: CalculationType;
  inputs: MortgageInputs | LoanInputs | InvestmentInputs | RetirementInputs;
}

export interface PerformCalculationResult {
  success: boolean;
  error?: string;
  data?: CalculationResponse;
}

/**
 * Perform a calculation
 */
async function _performCalculationAction(
  input: PerformCalculationInput
): Promise<PerformCalculationResult> {
  try {
    const authResult = await getServerUser();
    if (!authResult) {
      return {
        success: false,
        error: "Authentication required",
      };
    }

    const { type, inputs } = input;

    // Import validation and types
    const { VALID_CALCULATION_TYPES } =
      await import("@/features/calculator/types/calculator.types");
    const {
      mortgageInputSchema,
      loanInputSchema,
      investmentInputSchema,
      retirementInputSchema,
      validateCalculatorInput,
    } = await import("@/features/calculator/types/calculator-validation");

    // Validate calculation type
    if (!type || !VALID_CALCULATION_TYPES.includes(type as CalculationType)) {
      return {
        success: false,
        error: "Invalid calculation type",
      };
    }

    const calculationType = type as CalculationType;

    // Validate inputs based on calculation type
    let validatedInputs:
      | MortgageInputs
      | LoanInputs
      | InvestmentInputs
      | RetirementInputs;

    switch (calculationType) {
      case "mortgage": {
        const validation = validateCalculatorInput(mortgageInputSchema, inputs);
        if (!validation.success) {
          return {
            success: false,
            error: "Invalid mortgage inputs",
          };
        }
        validatedInputs = validation.data;
        break;
      }
      case "loan": {
        const validation = validateCalculatorInput(loanInputSchema, inputs);
        if (!validation.success) {
          return {
            success: false,
            error: "Invalid loan inputs",
          };
        }
        validatedInputs = validation.data;
        break;
      }
      case "investment": {
        const validation = validateCalculatorInput(
          investmentInputSchema,
          inputs
        );
        if (!validation.success) {
          return {
            success: false,
            error: "Invalid investment inputs",
          };
        }
        validatedInputs = validation.data;
        break;
      }
      case "retirement": {
        const validation = validateCalculatorInput(
          retirementInputSchema,
          inputs
        );
        if (!validation.success) {
          return {
            success: false,
            error: "Invalid retirement inputs",
          };
        }
        validatedInputs = validation.data;
        break;
      }
      default:
        return {
          success: false,
          error: "Unsupported calculation type",
        };
    }

    // Check subscription tier and permissions
    const stripeRole = toSubscriptionTier(authResult.firebaseUser.stripeRole);

    // Check calculator access
    if (!hasCalculatorAccess(stripeRole, calculationType)) {
      const requiredTier = CALCULATOR_TIER_REQUIREMENTS[calculationType];

      if (!stripeRole) {
        return {
          success: false,
          error: "Active subscription required to use this calculator",
        };
      }

      return {
        success: false,
        error: `This calculation type requires ${requiredTier} tier or higher. Your current plan: ${stripeRole}. Please upgrade to access this feature.`,
      };
    }

    // Check usage limit - only count gated calculators
    if (!isCalculatorFree(calculationType)) {
      if (stripeRole) {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const tierConfig = getTierConfig(stripeRole);
        const usageLimit =
          tierConfig.features.maxCalculationsPerMonth === -1
            ? null
            : tierConfig.features.maxCalculationsPerMonth;

        if (usageLimit !== null) {
          const freeCalculators = (
            Object.keys(CALCULATOR_TIER_REQUIREMENTS) as Array<
              keyof typeof CALCULATOR_TIER_REQUIREMENTS
            >
          ).filter((calc) => isCalculatorFree(calc));

          const usageCount = await prisma.calculatorUsage.count({
            where: {
              userId: authResult.user.id,
              calculationType: { notIn: freeCalculators },
              createdAt: {
                gte: startOfMonth,
              },
            },
          });

          if (usageCount >= usageLimit) {
            return {
              success: false,
              error:
                "Monthly calculation limit reached. Please upgrade your plan or wait for the next billing cycle.",
            };
          }
        }
      }
    }

    // Perform calculation using service
    const { CalculatorService } =
      await import("@/features/calculator/services/calculator-service");

    let calculationResponse: CalculationResponse;
    switch (calculationType) {
      case "mortgage":
        calculationResponse = CalculatorService.performCalculation(
          "mortgage",
          validatedInputs as MortgageInputs
        );
        break;
      case "loan":
        calculationResponse = CalculatorService.performCalculation(
          "loan",
          validatedInputs as LoanInputs
        );
        break;
      case "investment":
        calculationResponse = CalculatorService.performCalculation(
          "investment",
          validatedInputs as InvestmentInputs
        );
        break;
      case "retirement":
        calculationResponse = CalculatorService.performCalculation(
          "retirement",
          validatedInputs as RetirementInputs
        );
        break;
      default: {
        const _exhaustive: never = calculationType;
        return {
          success: false,
          error: `Unsupported calculation type: ${_exhaustive}`,
        };
      }
    }

    // Save calculation history
    try {
      const serializedResults = JSON.parse(
        JSON.stringify(calculationResponse.results)
      ) as Record<string, unknown>;

      await prisma.calculatorUsage.create({
        data: {
          userId: authResult.user.id,
          calculationType: calculationType,
          inputData: calculationResponse.inputs,
          resultData: serializedResults,
          calculationTime: calculationResponse.calculationTime,
        },
      });
    } catch (error) {
      debugLog.warn(
        "Failed to save calculation history",
        {
          service: "server-actions",
          operation: "performCalculation",
        },
        error
      );
      // Don't fail the request if history save fails
    }

    debugLog.info("Calculation performed", {
      service: "server-actions",
      operation: "performCalculation",
      userId: authResult.user.id,
      type: calculationType,
      calculationTime: calculationResponse.calculationTime,
    });

    return {
      success: true,
      data: calculationResponse,
    };
  } catch (error: unknown) {
    debugLog.error(
      "Failed to perform calculation in Server Action",
      {
        service: "server-actions",
        operation: "performCalculation",
      },
      error
    );
    return {
      success: false,
      error: "Failed to perform calculation",
    };
  }
}

export const performCalculationAction = withUserActionProtection(
  _performCalculationAction,
  {
    actionName: "performCalculation",
  }
);
