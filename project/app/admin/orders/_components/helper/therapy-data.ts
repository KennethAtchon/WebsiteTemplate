import { Therapy } from "@/shared/types";

export interface TherapyData extends Therapy {
  image: string;
  benefits: string[];
}
