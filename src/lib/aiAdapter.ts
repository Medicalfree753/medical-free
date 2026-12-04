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
      otcKeywords: ai.otcKeywords,
      drugKeyword: ai.drugKeyword,
      diseaseKeyword: ai.diseaseKeyword,
      severity,
    },
    percent: ai.matchScore,
    matchedPain: [],
    matchedSymptoms: [],
    matchedKeywords: ai.matchedUserSymptoms,
    matchedFoods: [],
  };
}

