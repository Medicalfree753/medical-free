import type { LucideIcon } from 'lucide-react';
import {
  Brain,
  Eye,
  Wind,
  Speech,
  Ear,
  Heart,
  Utensils,
  LocateFixed,
  Bone,
  Hand,
  Dumbbell,
  Fingerprint,
  CheckCircle2,
} from 'lucide-react';
import type { FeverLevel } from '@/types';

export interface PainArea {
  id: string;
  label: string;
  icon: LucideIcon;
}

export const PAIN_AREAS: PainArea[] = [
  { id: 'head', label: '머리', icon: Brain },
  { id: 'eye', label: '눈', icon: Eye },
  { id: 'nose', label: '코', icon: Wind },
  { id: 'throat', label: '목(인후)', icon: Speech },
  { id: 'ear', label: '귀', icon: Ear },
  { id: 'chest', label: '가슴(흉부)', icon: Heart },
  { id: 'upperAbdomen', label: '위/상복부', icon: Utensils },
  { id: 'lowerAbdomen', label: '배/하복부', icon: LocateFixed },
  { id: 'back', label: '허리/등', icon: Bone },
  { id: 'joints', label: '팔/다리 관절', icon: Hand },
  { id: 'muscles', label: '근육 전반', icon: Dumbbell },
  { id: 'skin', label: '피부', icon: Fingerprint },
  { id: 'none', label: '아픈 곳 없음', icon: CheckCircle2 },
];

export interface FeverOption {
  id: FeverLevel;
  label: string;
  range: string;
}

export const FEVER_OPTIONS: FeverOption[] = [
  { id: 'none', label: '열 없음', range: '정상 체온: 37.2℃ 이하' },
  { id: 'low', label: '미열', range: '37.3℃ ~ 37.9℃' },
  { id: 'moderate', label: '중등도 발열', range: '38.0℃ ~ 38.9℃' },
  { id: 'high', label: '고열', range: '39.0℃ 이상' },
  { id: 'unknown', label: '잘 모르겠음', range: '열감/오한만 있음' },
];

export interface FoodOption {
  id: string;
  label: string;
  detail: string;
}

export const FOOD_OPTIONS: FoodOption[] = [
  { id: 'raw', label: '날음식 / 어패류', detail: '생선회, 굴, 조개, 육회 등' },
  { id: 'undercooked', label: '덜 익힌 육류·달걀 / 유제품', detail: '미지근하게 익은 고기, 반숙 달걀, 생우유 등' },
  { id: 'leftover', label: '상온에 오래 둔 음식 / 배달·외식 음식', detail: '도시락, 뷔페, 실온 보관 음식 등' },
  { id: 'allergen', label: '알레르기 유발 식품', detail: '갑각류, 견과류, 특정 과일 등' },
  { id: 'spicy', label: '맵고 짠 자극적인 음식 / 야식·과식', detail: '떡볶이, 라면, 치킨, 과식 등' },
  { id: 'alcoholCaffeine', label: '음주 / 고카페인 음료', detail: '소주·맥주, 커피, 에너지 음료 등' },
  { id: 'none', label: '특이사항 없음', detail: '평소와 비슷한 식사' },
];

export const FOOD_LABEL: Record<string, string> = Object.fromEntries(
  FOOD_OPTIONS.map((f) => [f.id, f.label]),
);

export interface SymptomOption {
  id: string;
  label: string;
}

export const SYMPTOM_OPTIONS: SymptomOption[] = [
  { id: 'cough', label: '기침' },
  { id: 'sputum', label: '가래' },
  { id: 'runnyNose', label: '콧물/코막힘' },
  { id: 'sneeze', label: '재채기' },
  { id: 'chills', label: '오한(몸떨림)' },
  { id: 'drowsiness', label: '졸음' },
  { id: 'fatigue', label: '극심한 무기력/피로' },
  { id: 'dizziness', label: '어지러움' },
  { id: 'nausea', label: '메스꺼움(울렁거림)' },
  { id: 'vomiting', label: '구토' },
  { id: 'diarrhea', label: '설사' },
  { id: 'constipation', label: '변비' },
  { id: 'heartburn', label: '속쓰림' },
  { id: 'appetiteLoss', label: '식욕부진' },
  { id: 'sob', label: '호흡곤란(숨참)' },
  { id: 'palpitation', label: '두근거림' },
  { id: 'edema', label: '부종(붓기)' },
  { id: 'itching', label: '가려움/발진' },
];

export const SYMPTOM_LABEL: Record<string, string> = Object.fromEntries(
  SYMPTOM_OPTIONS.map((s) => [s.id, s.label]),
);

export const PAIN_LABEL: Record<string, string> = Object.fromEntries(
  PAIN_AREAS.map((p) => [p.id, p.label]),
);

export const FEVER_LABEL: Record<FeverLevel, string> = {
  none: '열 없음',
  low: '미열',
  moderate: '중등도 발열',
  high: '고열',
  unknown: '열감/오한',
};
