export type Archetype = 
  | "The Purposeful Driver"
  | "The Competitive Anchor"
  | "The Frustrated Visionary"
  | "The Undervalued Achiever"
  | "The Dormant Potential"
  | "The Quiet Coaster"
  | "The Burning Idealist"
  | "The Exit Risk";

export interface QuizState {
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  q5?: string;
  q6: string;
  q7?: string;
  q8?: string;
  q9: string;
  q10: string[];
  q11: { [key: string]: string };
  q12: number;
  q13: string;
  workContext?: string;
  managerQuality?: string;
  workMode?: string;
  age?: string;
  gender?: string;
  experience?: string;
  archetype?: Archetype;
  subtype?: string;
  topFactor?: string;
  bottomFactor?: string;
  alignmentInsight?: string;
  timestamp?: any;
  completionSeconds?: number;
  // New Analytics Fields
  engagementIndex?: number;
  attritionRiskScore?: number;
  motivationScore?: number;
  confidenceScore?: number;
  overloadIndex?: number;
  burnoutRisk?: boolean;
  stabilityScore?: number;
  demographics?: {
    age?: number;
    gender?: string;
    experience?: number;
  };
}
