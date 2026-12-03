import type { AiDisease } from '@/types/ai';
import type { MatchResult } from '@/types';

export function aiToMatchResult(ai: AiDisease, index: number): MatchResult {
  const severity = ai.isEmergency ? ('emergency' as const) : undefined;
  const dangerSigns = ai.isEmergency
    ? '임의 약물 복용 금지 - 즉시 응급실 방문이 필요한 응급 질환으로 추정됩니다. 지체 없이 119에 연락하거나 응급실을 방문하세요.'
    : ai.otcGuidance;

  return {
    disease: {
      id: `ai-${index}-${ai.diseaseName}`,
      name: ai.diseaseName,
      summary: ai.summary,
      department: ai.department,
      painAreas: [],
      symptoms: ai.symptoms,
      keywords: [],
      cause: ai.causes,
      treatments: ai.treatments,
      dangerSigns,
      otcMeds: ai.isEmergency ? [] : [ai.otcGuidance],
      severity,
    },
    percent: ai.matchScore,
    matchedPain: [],
    matchedSymptoms: [],
    matchedKeywords: ai.matchedUserSymptoms,
    matchedFoods: [],
  };
}

export function getAiDisease(result: MatchResult, index: number): AiDisease | null {
  if (!result.disease.id.startsWith('ai-')) return null;
  return {
    diseaseName: result.disease.name,
    matchScore: result.percent,
    isEmergency: result.disease.severity === 'emergency',
    summary: result.disease.summary,
    causes: result.disease.cause,
    symptoms: result.disease.symptoms,
    matchedUserSymptoms: result.matchedKeywords,
    treatments: result.disease.treatments,
    department: result.disease.department,
    otcKeywords: [],
    otcGuidance: result.disease.otcMeds[0] ?? '',
  };
}
