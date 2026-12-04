import type { Gender, FeverLevel } from '@/types';

export interface AnalysisAnswers {
  gender: Gender | null;
  age: string;
  height: string;
  weight: string;
  fever: FeverLevel | null;
  painAreas: string[];
  symptoms: string[];
  recentFoods: string[];
  foodNote: string;
  freeText: string;
}

export interface AiDisease {
  diseaseName: string;
  matchScore: number;
  isEmergency: boolean;
  summary: string;
  causes: string;
  symptoms: string[];
  matchedUserSymptoms: string[];
  treatments: string[];
  department: string;
  otcKeywords: string[];
  drugKeyword: string;
  diseaseKeyword: string;
  otcGuidance: string;
}

export interface AiAnalysisResult {
  source: 'ai';
  diseases: AiDisease[];
}

export interface AnalysisResponse {
  source: 'ai' | 'fallback';
  diseases: AiDisease[];
}

export interface KcdCode {
  code: string;
  name: string;
}

export interface DrugInfo {
  itemName: string;
  entpName: string;
  efficacy: string;
  usage: string;
  precautions: string;
}

export interface DetailEnrichment {
  kcd: KcdCode | null;
  drugs: DrugInfo[];
}
