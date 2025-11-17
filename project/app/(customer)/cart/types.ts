import { Therapy } from "@/shared/types";

export type { Therapy } from "@/shared/types";

/**
 * Extended therapy type specifically for cart functionality
 * Includes additional UI-specific properties for cart display
 */
export interface TherapyCartType extends Omit<Therapy, 'popular' | 'image' | 'benefits'> {
  /** Whether this therapy should be highlighted as popular */
  readonly popular?: boolean;
  /** URL or path to the therapy image for cart display */
  readonly image: string;
  /** Array of benefit descriptions to display in cart */
  readonly benefits: readonly string[];
}
