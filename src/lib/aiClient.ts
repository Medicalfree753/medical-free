import type { AnalysisAnswers, AnalysisResponse, KcdCode, DrugInfo } from '@/types/ai';

export async function requestAiAnalysis(answers: AnalysisAnswers): Promise<AnalysisResponse> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('환경 변수(VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)가 설정되지 않았습니다.');
  }

  const response = await fetch(`${url}/functions/v1/analyze-symptoms`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${anonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ answers }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`분석 요청 실패 (${response.status}): ${body.slice(0, 200)}`);
  }

  const data = (await response.json()) as AnalysisResponse;
  if (!data || !Array.isArray(data.diseases) || data.diseases.length === 0) {
    throw new Error('응답 형식이 올바르지 않습니다.');
  }

  return data;
}

const FUNCTION_BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-symptoms`;

async function get(route: string): Promise<Response> {
  return fetch(`${FUNCTION_BASE}/${route}`, {
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
    },
  });
}

export async function fetchKcdCode(diseaseName: string): Promise<KcdCode | null> {
  try {
    const res = await get(`kcd?q=${encodeURIComponent(diseaseName)}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.kcd?.code) {
      return { code: String(data.kcd.code), name: String(data.kcd.name ?? diseaseName) };
    }
    return null;
  } catch {
    return null;
  }
}

import mfdsDrugsData from '../data/mfdsDrugs.json';

const ALL_MFDS_DRUGS = mfdsDrugsData as DrugInfo[];

// AI가 생성한 병명·분류어·증상어를 식약처 'e약은요' 효능(efficacy) 문구와 매칭되는 핵심 단어로 확장
function normalizeSearchKeywords(keyword: string): string[] {
  const q = keyword.trim();
  if (/제산|위산|위염|속쓰림|역류|식도|위궤양|위장/.test(q)) return ['속쓰림', '위산과다', '위염'];
  if (/소화|체함|더부룩|과식/.test(q)) return ['소화불량', '과식', '위부팽만감'];
  if (/지사|설사|장염|식중독|배탈|복통|경련/.test(q)) return ['설사', '복통', '위장관'];
  if (/코감기|비염|콧물|코막힘|재채기/.test(q)) return ['비염', '코막힘', '콧물'];
  if (/기침|가래|기관지|천식/.test(q)) return ['기침', '가래', '기관지염'];
  if (/감기|인후|편도|목|해열/.test(q)) return ['감기', '인후통', '발열'];
  if (/알레르기|항히스타민|두드러기|가려움/.test(q)) return ['알레르기', '두드러기', '가려움'];
  if (/근육|염좌|관절|요통|허리|어깨|타박/.test(q)) return ['근육통', '관절통', '요통'];
  if (/상처|찰과상|화상|피부|습진|연고/.test(q)) return ['화상', '상처', '습진'];
  if (/변비/.test(q)) return ['변비'];
  if (/멀미|어지럼|구토|메스꺼움/.test(q)) return ['멀미', '구역', '구토'];
  if (/눈|안구|결막|다래끼|충혈/.test(q)) return ['결막염', '눈의 건조', '눈의 피로'];
  if (/구내염|입안|혀|잇몸/.test(q)) return ['구내염', '치은염'];
  return [q, '두통', '통증'];
}

export async function fetchDrugs(keyword: string): Promise<DrugInfo[]> {
  const terms = normalizeSearchKeywords(keyword);

  // 1순위: 입력 키워드 또는 매핑된 핵심 증상어가 효능이나 제품명에 포함된 식약처 품목 필터링
  let matched = ALL_MFDS_DRUGS.filter((drug) =>
    terms.some((term) => drug.efficacy.includes(term) || drug.itemName.includes(term)),
  );

  // 2순위: 매칭 결과가 없으면 대표 해열진통제('두통')로 폴백
  if (matched.length === 0) {
    matched = ALL_MFDS_DRUGS.filter((drug) => drug.efficacy.includes('두통'));
  }

  // 일반인에게 익숙한 대표 일반의약품을 최상단에 우선 정렬
  const priorityBrands = [
    '타이레놀', '애드빌', '탁센', '게보린',
    '판콜', '판피린', '테라플루', '스트렙실',
    '용각산', '뮤코펙트', '액티피드', '오트리빈',
    '겔포스', '알마겔', '개비스콘',
    '베아제', '훼스탈', '까스활명수',
    '스멕타', '부스코판', '포타겔',
    '지르텍', '클라리틴', '알레그라',
    '케토톱', '신신파스', '후시딘', '마데카솔', '비판텐',
    '둘코락스', '마그밀', '보나링', '오라메디',
  ];

  matched.sort((a, b) => {
    const aPri = priorityBrands.some((brand) => a.itemName.includes(brand)) ? 0 : 1;
    const bPri = priorityBrands.some((brand) => b.itemName.includes(brand)) ? 0 : 1;
    return aPri - bPri;
  });

  return matched.slice(0, 5);
}
