import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

interface AnalysisAnswers {
  gender?: string | null;
  age?: string;
  height?: string;
  weight?: string;
  fever?: string | null;
  painAreas?: string[];
  symptoms?: string[];
  recentFoods?: string[];
  foodNote?: string;
  freeText?: string;
}

interface DiseaseResult {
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

function getSupabaseAdmin() {
  const url = Deno.env.get('SUPABASE_URL')?.trim();
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();
  if (!url || !serviceRoleKey) return null;
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  });
}

function normalizeList(items?: string[]): string[] {
  if (!Array.isArray(items)) return [];
  return Array.from(
    new Set(
      items
        .map((s) => String(s).trim().toLowerCase().replace(/\s+/g, ''))
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, 'ko'));
}

function buildCacheKey(a: AnalysisAnswers): {
  cacheKey: string | null;
  symptomsRaw: string;
} {
  const freeText = (a.freeText ?? '').trim();
  const foodNote = (a.foodNote ?? '').trim();

  const painList = normalizeList(a.painAreas);
  const sympList = normalizeList(a.symptoms);
  const foodList = normalizeList(a.recentFoods);

  const ageNum = Number(a.age);
  const ageBucket = !Number.isNaN(ageNum) && ageNum > 0
    ? `${Math.floor(ageNum / 10) * 10}대`
    : (a.age ?? '').trim().toLowerCase();

  const gender = (a.gender ?? '').trim().toLowerCase();
  const fever = (a.fever ?? '').trim().toLowerCase();

  const rawSummary = [
    sympList.length ? `증상:${sympList.join(',')}` : '',
    painList.length ? `통증:${painList.join(',')}` : '',
    fever ? `체온:${fever}` : '',
    foodList.length ? `음식:${foodList.join(',')}` : '',
    ageBucket ? `연령:${ageBucket}` : '',
    gender ? `성별:${gender}` : '',
    foodNote ? `음식메모:${foodNote}` : '',
    freeText ? `상세:${freeText}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  // 자유 서술형이나 음식 메모가 길면(25자 초과) 일회성 사례로 간주하여 캐싱 제외
  if (freeText.length > 25 || foodNote.length > 25) {
    return { cacheKey: null, symptomsRaw: rawSummary || '자유서술문진' };
  }

  // 핵심 선택 항목이 전혀 없고 짧은 텍스트만 있으면 텍스트를 증상 키에 반영
  const normFree = freeText.toLowerCase().replace(/\s+/g, '');
  const normFoodNote = foodNote.toLowerCase().replace(/\s+/g, '');

  const parts = [
    sympList.length ? `sym:${sympList.join('+')}` : '',
    painList.length ? `pain:${painList.join('+')}` : '',
    fever ? `fev:${fever}` : '',
    foodList.length ? `food:${foodList.join('+')}` : '',
    ageBucket ? `age:${ageBucket}` : '',
    gender ? `gen:${gender}` : '',
    normFoodNote ? `fnote:${normFoodNote}` : '',
    normFree ? `text:${normFree}` : '',
  ].filter(Boolean);

  if (parts.length === 0) {
    return { cacheKey: null, symptomsRaw: rawSummary };
  }

  return {
    cacheKey: parts.join('|'),
    symptomsRaw: rawSummary || parts.join('|'),
  };
}

function filterByGender(diseases: DiseaseResult[], gender?: string | null): DiseaseResult[] {
  const maleOnlyKeywords = ['전립선', '고환', '부고환', '음낭', '음경', '정계정맥류', '발기부전'];
  const femaleOnlyKeywords = ['자궁', '난소', '난관', '질염', '생리', '월경', '임신', '자궁경부', '유선염', '골반염'];

  return diseases.filter((d) => {
    const text = `${d.diseaseName} ${d.diseaseKeyword} ${d.summary}`;
    if (gender === 'female') {
      return !maleOnlyKeywords.some((kw) => text.includes(kw));
    }
    if (gender === 'male') {
      return !femaleOnlyKeywords.some((kw) => text.includes(kw));
    }
    return true;
  });
}

const SYSTEM_PROMPT = `당신은 한국 일반인을 위한 건강 문진 보조 AI입니다. 사용자가 보낸 문진 데이터를 분석해 가장 의심되는 질환 5가지를 추론하세요.

응답은 반드시 아래 JSON 형식만 출력해야 합니다. 마크다운 코드펜스나 설명 문장 없이 JSON 배열만 출력하세요.

[
  {
    "diseaseName": "한국어 공식 질병명 (예: 급성 위염, 세균성 식중독)",
    "matchScore": 0부터 100 사이 정수,
    "isEmergency": true 또는 false (응급실 즉시 방문이 필요한 위중 질환 여부),
    "summary": "카드뉴스용 한 줄 핵심 요약",
    "causes": "발병 원인. 사용자가 섭취한 음식 및 생활 요인과의 연관성을 반드시 포함",
    "symptoms": ["대표 증상1", "대표 증상2", "대표 증상3"],
    "matchedUserSymptoms": ["사용자가 입력한 내용 중 이 질병과 일치하는 핵심 키워드1", "키워드2"],
    "treatments": ["병원 치료법 또는 집에서의 생활 관리 수칙1", "수칙2", "수칙3", "수칙4"],
    "department": "권장 진료과 (예: 소화기내과, 이비인후과)",
    "otcKeywords": ["약국 상비약 검색용 핵심 효능 키워드 1-2개 (예: 제산제, 진통, 소화불량)"],
    "drugKeyword": "상비약 검색용 핵심 증상 단어 1개 (예: 감기, 두통, 기침, 소화불량, 복통, 근육통, 피부염)",
    "diseaseKeyword": "심평원 질병코드 검색용 핵심 병명 2~4글자 (예: '급성 위염' -> '위염', '긴장성 두통' -> '두통')",
    "otcGuidance": "약국 일반의약품 복용 안내 및 주의사항. isEmergency가 true이면 반드시 '복용 금지 - 즉시 응급실 방문 필요'로 작성"
  }
]

규칙:
- matchScore는 증상 일치도를 0~100 정수로 평가하세요.
- 동일한 diseaseName을 중복 출력하지 마세요.
- symptoms, matchedUserSymptoms, treatments, otcKeywords는 반드시 배열로 작성하세요.
- diseaseKeyword는 공식 질병명에서 수식어를 제거한 핵심 병명 2~4글자로 작성하세요.
- drugKeyword는 약국에서 효능 검색에 쓰는 핵심 증상 단어 1개로 작성하세요.
- symptoms, matchedUserSymptoms, otcKeywords는 반드시 한국어로 작성하세요.
- isEmergency가 true이면 otcGuidance는 '복용 금지 - 즉시 응급실 방문 필요'로만 작성하세요.
- 환자의 성별이 '여성'인 경우 전립선염, 전립선비대증, 고환염 등 남성 전용 신체 기관 질환은 절대 출력하지 마세요.
- 환자의 성별이 '남성'인 경우 자궁근종, 난소낭종, 질염, 생리통, 골반염 등 여성 전용 신체 기관 질환은 절대 출력하지 마세요.
- 의학적으로 근거 없는 추측은 하지 말고, 일반적 감별 진단 기준으로 평가하세요.`;

function buildUserPrompt(a: AnalysisAnswers): string {
  const pain = Array.isArray(a.painAreas) && a.painAreas.length ? a.painAreas.join(', ') : '없음';
  const symp = Array.isArray(a.symptoms) && a.symptoms.length ? a.symptoms.join(', ') : '없음';
  const foods = Array.isArray(a.recentFoods) && a.recentFoods.length ? a.recentFoods.join(', ') : '없음';

  return `문진 데이터:
- 성별: ${a.gender === 'male' ? '남성' : a.gender === 'female' ? '여성' : '미입력'}
- 나이: ${a.age || '미입력'}세 (만나이)
- 키: ${a.height || '미입력'}cm / 몸무게: ${a.weight || '미입력'}kg
- 체온 단계: ${a.fever === 'none' ? '열 없음' : a.fever === 'low' ? '미열' : a.fever === 'moderate' ? '중등도 발열' : a.fever === 'high' ? '고열' : a.fever === 'unknown' ? '열감/오한' : '미입력'}
- 통증 부위: ${pain}
- 동반 증상: ${symp}
- 최근 48시간 섭취 음식: ${foods}
- 음식 상세 메모: ${a.foodNote || '없음'}
- 주관식 상세 증상: ${a.freeText || '없음'}`;
}

async function callGemini(answers: AnalysisAnswers): Promise<{ parsed: unknown; usedModel: string }> {
  const apiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY 시크릿이 설정되어 있지 않습니다.');
  }

  // 1순위 메인(Gemini 3.5 Flash Lite) -> 할당량 초과(429) 또는 미지원(404) 시 순차 폴백
  const models = [
    'gemini-3.5-flash-lite',
    'gemini-3.6-flash',
    'gemini-3.8-flash',
    'gemini-4-hydrogen',
    'gemini-3-flash',
    'gemini-2.5-flash-lite',
  ];
  let lastError = '';

  for (const model of models) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: buildUserPrompt(answers) }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.4,
          },
        }),
      },
    );

    if (res.ok) {
      const data = await res.json();
      const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Gemini 응답에 텍스트가 없습니다.');
      const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      return { parsed: JSON.parse(cleaned), usedModel: model };
    }

    const body = await res.text();
    lastError = `${model} (${res.status}): ${body.slice(0, 150)}`;
    if (res.status !== 429 && res.status !== 404 && res.status !== 503 && res.status !== 400) {
      break;
    }
  }

  throw new Error(`Gemini API 오류 - ${lastError}`);
}

function encodeServiceKey(key: string): string {
  const trimmed = key.trim();
  return trimmed.includes('%') ? trimmed : encodeURIComponent(trimmed);
}

function isValidDiseaseArray(value: unknown): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.length > 0 && value.every((d) => d && typeof d === 'object' && typeof (d as Record<string, unknown>).diseaseName === 'string');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const route = url.pathname.replace('/analyze-symptoms', '').replace('/', '');

    if (req.method === 'GET' && route === 'health') {
      return json({
        status: 'ok',
        secrets: {
          GEMINI_API_KEY: !!Deno.env.get('GEMINI_API_KEY'),
          HLIS_API_KEY: !!Deno.env.get('HLIS_API_KEY'),
          SUPABASE_SERVICE_ROLE_KEY: !!Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
        },
      });
    }

    if (req.method === 'GET' && route === 'kcd') {
      const rawQuery = url.searchParams.get('q')?.trim();
      if (!rawQuery || rawQuery === 'undefined') return json({ error: '검색어가 필요합니다.' }, 400);

      const serviceKey = Deno.env.get('HLIS_API_KEY') ?? Deno.env.get('MFDS_API_KEY');
      if (!serviceKey) return json({ error: 'HLIS_API_KEY 시크릿이 설정되어 있지 않습니다.' }, 500);

      const fetchHlis = async (searchWord: string, medTp?: number) => {
        const medParam = medTp ? `&sickType=1&medTp=${medTp}` : '';
        const apiUrl = `https://apis.data.go.kr/B551182/diseaseInfoService1/getDissNameCodeList1?serviceKey=${encodeServiceKey(serviceKey)}&numOfRows=5&pageNo=1${medParam}&diseaseType=SICK_NM&searchText=${encodeURIComponent(searchWord)}&_type=json`;
        const res = await fetch(apiUrl);
        const raw = await res.text();
        if (!res.ok || raw.trimStart().startsWith('<')) {
          return { ok: false as const, debug: { status: res.status, raw: raw.slice(0, 200), searchWord } };
        }
        const data = JSON.parse(raw);
        if (data?.OpenAPI_ServiceResponse) {
          return { ok: false as const, debug: { error: data.OpenAPI_ServiceResponse, searchWord } };
        }
        const rawItems = data?.response?.body?.items?.item ?? data?.response?.body?.items;
        const first = Array.isArray(rawItems) ? rawItems[0] : rawItems;
        if (!first || (!first.sickCd && !first.dissCd)) {
          return { ok: false as const, debug: { result: 'EMPTY', searchWord, medTp } };
        }
        return {
          ok: true as const,
          kcd: {
            code: String(first.sickCd ?? first.dissCd ?? ''),
            name: String(first.sickNm ?? first.dissNm ?? searchWord),
          },
        };
      };

      try {
        let attempt = await fetchHlis(rawQuery, 2);
        if (!attempt.ok) attempt = await fetchHlis(rawQuery, 1);
        if (!attempt.ok) attempt = await fetchHlis(rawQuery);

        if (!attempt.ok && rawQuery.includes(' ')) {
          const shortWord = rawQuery.split(' ').pop()!;
          attempt = await fetchHlis(shortWord, 2);
          if (!attempt.ok) attempt = await fetchHlis(shortWord);
        }

        if (!attempt.ok) {
          return json({ kcd: null, debugError: attempt.debug }, 502);
        }
        return json({ kcd: attempt.kcd });
      } catch (err) {
        return json({ kcd: null, debugError: { exception: err instanceof Error ? err.message : String(err) } }, 502);
      }
    }

    // 상비약 조회는 프론트엔드 내장 DB(src/data/mfdsDrugs.json)로 이전됨 (구버전 호출 호환용 빈 배열 반환)
    if (req.method === 'GET' && route === 'drugs') {
      return json({ drugs: [], notice: '프론트엔드 내장 DB(mfdsDrugs.json)로 이전되었습니다.' });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const answers: AnalysisAnswers | undefined = body?.answers;
      if (!answers || typeof answers !== 'object') {
        return json({ error: '문진 데이터가 필요합니다.' }, 400);
      }

      const supabase = getSupabaseAdmin();
      const { cacheKey, symptomsRaw } = buildCacheKey(answers);

      // 1. Cache Hit 확인: 동일 증상 조합이 DB에 이미 학습·저장되어 있으면 즉시 반환 (API 호출 0회)
      if (supabase && cacheKey) {
        try {
          const { data: cachedRow, error: selectError } = await supabase
            .from('symptom_cache')
            .select('result_json, hit_count')
            .eq('cache_key', cacheKey)
            .maybeSingle();

          if (!selectError && cachedRow && Array.isArray(cachedRow.result_json) && cachedRow.result_json.length > 0) {
            const safeCachedDiseases = filterByGender(
              cachedRow.result_json as DiseaseResult[],
              answers.gender,
            );

            if (safeCachedDiseases.length > 0) {
              await supabase
                .from('symptom_cache')
                .update({
                  hit_count: (Number(cachedRow.hit_count) || 1) + 1,
                  updated_at: new Date().toISOString(),
                })
                .eq('cache_key', cacheKey);

              return json({
                source: 'ai',
                cached: true,
                hitCount: (Number(cachedRow.hit_count) || 1) + 1,
                diseases: safeCachedDiseases,
              });
            }
          }
        } catch (_cacheReadErr) {
          // 캐시 조회 실패 시 서비스 중단을 막기 위해 정상 AI 호출로 진행
        }
      }

      // 2. Cache Miss: Gemini API 호출로 실시간 분석 수행
      const { parsed, usedModel } = await callGemini(answers);
      if (!isValidDiseaseArray(parsed)) {
        return json({ error: 'Gemini 응답을 파싱하지 못했습니다.' }, 500);
      }

      const rawDiseases: DiseaseResult[] = parsed.map((d) => ({
        diseaseName: String(d.diseaseName),
        matchScore: Number(d.matchScore) || 0,
        isEmergency: Boolean(d.isEmergency),
        summary: String(d.summary ?? ''),
        causes: String(d.causes ?? ''),
        symptoms: Array.isArray(d.symptoms) ? d.symptoms.map(String) : [],
        matchedUserSymptoms: Array.isArray(d.matchedUserSymptoms) ? d.matchedUserSymptoms.map(String) : [],
        treatments: Array.isArray(d.treatments) ? d.treatments.map(String) : [],
        department: String(d.department ?? ''),
        otcKeywords: Array.isArray(d.otcKeywords) ? d.otcKeywords.map(String) : [],
        drugKeyword: String(d.drugKeyword ?? ''),
        diseaseKeyword: String(d.diseaseKeyword ?? ''),
        otcGuidance: String(d.otcGuidance ?? ''),
      }));

      // 성별 불일치 질환 2차 안전 필터링
      const diseases = filterByGender(rawDiseases, answers.gender);

      // 3. AI 분석이 정상 성공한 결과를 symptom_cache 테이블에 자동 학습 저장 (upsert)
      if (supabase && cacheKey && diseases.length > 0) {
        try {
          await supabase.from('symptom_cache').upsert(
            {
              cache_key: cacheKey,
              symptoms_raw: symptomsRaw,
              result_json: diseases,
              hit_count: 1,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'cache_key' },
          );
        } catch (_cacheWriteErr) {
          // 캐시 저장 실패 시에도 사용자 응답은 정상 반환
        }
      }

      return json({ source: 'ai', cached: false, usedModel, diseases });
    }

    return json({ error: '지원하지 않는 경로입니다.' }, 404);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : '서버 오류가 발생했습니다.' }, 500);
  }
});