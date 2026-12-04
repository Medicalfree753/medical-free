export type Gender = 'male' | 'female';

export type FeverLevel = 'none' | 'low' | 'moderate' | 'high' | 'unknown';

export interface BasicInfo {
  gender: Gender | null;
  age: string;
  height: string;
  weight: string;
}

export interface Answers {
  basic: BasicInfo;
  fever: FeverLevel | null;
  painAreas: string[];
  symptoms: string[];
  recentFoods: string[];
  foodNote: string;
  freeText: string;
}

export interface Disease {
  id: string;
  name: string;
  summary: string;
  department: string;
  painAreas: string[];
  symptoms: string[];
  fever?: FeverLevel[];
  keywords: string[];
  foods?: string[];
  cause: string;
  treatments: string[];
  dangerSigns: string;
  otcMeds: string[];
  otcKeywords?: string[];
  drugKeyword?: string;
  diseaseKeyword?: string;
  severity?: 'emergency' | 'high';
}

export interface MatchResult {
  disease: Disease;
  percent: number;
  matchedPain: string[];
  matchedSymptoms: string[];
  matchedKeywords: string[];
  matchedFoods: string[];
}
