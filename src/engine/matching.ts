import { DISEASES } from '@/data/diseases';
import { DISEASES_RESPIRATORY } from '@/data/diseasesRespiratory';
import { DISEASES_DIGESTIVE } from '@/data/diseasesDigestive';
import { DISEASES_GENERAL } from '@/data/diseasesGeneral';
import type { Answers, Disease, MatchResult } from '@/types';

const ALL_DISEASES: Disease[] = [...DISEASES, ...DISEASES_RESPIRATORY, ...DISEASES_DIGESTIVE, ...DISEASES_GENERAL];

const W_PAIN = 24;
const W_SYMPTOM = 13;
const W_FEVER = 15;
const W_KEYWORD = 20;
const W_FOOD = 18;

interface ScorePart {
  pain: number;
  painMax: number;
  symptom: number;
  symptomMax: number;
  fever: number;
  feverMax: number;
  keyword: number;
  keywordMax: number;
  food: number;
  foodMax: number;
}

function scoreDisease(
  disease: Disease,
  answers: Answers,
): { score: number; part: ScorePart; matched: MatchResult } {
  const matchedPain = disease.painAreas.filter((p) => answers.painAreas.includes(p));
  const matchedSymptoms = disease.symptoms.filter((s) => answers.symptoms.includes(s));
  const text = answers.freeText.replace(/\s+/g, '').toLowerCase();
  const matchedKeywords = answers.freeText.trim()
    ? disease.keywords.filter((k) => text.includes(k.replace(/\s+/g, '').toLowerCase()))
    : [];

  const foodText = `${answers.foodNote} ${answers.freeText}`.replace(/\s+/g, '').toLowerCase();
  const selectedFoods = answers.recentFoods.filter((f) => f !== 'none');
  const matchedFoods = disease.foods
    ? disease.foods.filter((f) => selectedFoods.includes(f) || (foodText.length > 0 && foodText.includes(f.replace(/\s+/g, '').toLowerCase())))
    : [];

  const feverMatch = !!disease.fever && answers.fever !== null && disease.fever.includes(answers.fever);
  const painMax = disease.painAreas.length > 0 ? W_PAIN : 0;
  const symptomMax = disease.symptoms.length > 0 ? W_SYMPTOM : 0;
  const feverMax = disease.fever ? W_FEVER : 0;
  const keywordMax = disease.keywords.length > 0 ? W_KEYWORD : 0;
  const foodMax = disease.foods && disease.foods.length > 0 ? W_FOOD : 0;

  const painScore = painMax > 0 ? (matchedPain.length / disease.painAreas.length) * painMax : 0;
  const symptomScore = symptomMax > 0 ? (matchedSymptoms.length / disease.symptoms.length) * symptomMax : 0;
  const feverScore = feverMatch ? feverMax : 0;
  const keywordScore = keywordMax > 0 ? Math.min(matchedKeywords.length / 2, 1) * keywordMax : 0;
  const foodScore = foodMax > 0 && selectedFoods.length + (answers.foodNote ? 1 : 0) > 0
    ? (matchedFoods.length / disease.foods!.length) * foodMax
    : 0;

  const part: ScorePart = {
    pain: painScore,
    painMax,
    symptom: symptomScore,
    symptomMax,
    fever: feverScore,
    feverMax,
    keyword: keywordScore,
    keywordMax,
    food: foodScore,
    foodMax,
  };

  return {
    score: painScore + symptomScore + feverScore + keywordScore + foodScore,
    part,
    matched: { disease, percent: 0, matchedPain, matchedSymptoms, matchedKeywords, matchedFoods },
  };
}

export function analyzeSymptoms(answers: Answers): MatchResult[] {
  const scored = ALL_DISEASES.map((d) => scoreDisease(d, answers));
  const maxScore = Math.max(
    ...scored.map(
      (s) =>
        s.part.painMax + s.part.symptomMax + s.part.feverMax + s.part.keywordMax + s.part.foodMax,
    ),
  );

  const results: MatchResult[] = scored.map(({ score, matched }) => {
    const raw = score / maxScore;
    const percent = Math.round(Math.min(raw * 118, 97));
    return { ...matched, percent: Math.max(percent, 8) };
  });

  return results
    .filter((r) => r.percent >= 25)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 5);
}

export function hasEmergencySignal(answers: Answers): boolean {
  return answers.symptoms.includes('sob') || answers.painAreas.includes('chest');
}
