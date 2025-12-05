/**
 * Calculator Component Mapping
 * 
 * Maps calculator types to their React components.
 * This allows dynamic rendering based on calculator configuration.
 */

import { MortgageCalculator } from './mortgage-calculator';
import { LoanCalculator } from './loan-calculator';
import { InvestmentCalculator } from './investment-calculator';
import { RetirementCalculator } from './retirement-calculator';
import type { CalculationType } from '@/features/calculator/types/calculator.types';
import type { ComponentType } from 'react';

/**
 * Map of calculator types to their components
 * Add new calculators here when adding to CALCULATOR_CONFIG
 */
export const CALCULATOR_COMPONENT_MAP: Record<
  CalculationType,
  ComponentType
> = {
  mortgage: MortgageCalculator,
  loan: LoanCalculator,
  investment: InvestmentCalculator,
  retirement: RetirementCalculator,
} as const;

/**
 * Get calculator component by type
 */
export function getCalculatorComponent(
  type: CalculationType
): ComponentType {
  return CALCULATOR_COMPONENT_MAP[type];
}
