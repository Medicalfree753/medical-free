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

const SYSTEM_PROMPT = `당신은 한국 일반인을 위한 건강 문진 보조 AI입니다. 사용자가 보낸 문진 데이터를 분석해 가장 의심되는 질환 3가지를 추론하세요.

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
    "drugKeyword": "식약처 효능 검색용 핵심 증상 단어 1개 (예: 감기, 두통, 기침, 소화불량, 복통, 근육통, 피부염)",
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
- symptoms, matchedUserSymptoms, otcKeywords는 반드시 한국어로 작성하세요. 영어 단어(예: cough, throat, fever)를 그대로 쓰지 말고 한글 의학 용어(예: 기침, 목 통증, 발열)로 출력하세요.
- isEmergency가 true이면 otcGuidance는 '복용 금지 - 즉시 응급실 방문 필요'로만 작성하세요.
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

async function callGemini(answers: AnalysisAnswers): Promise<unknown> {
  const apiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY 시크릿이 설정되어 있지 않습니다.');
  }

  const models = [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-2.0-flash',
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
      return JSON.parse(cleaned);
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
          MFDS_API_KEY: !!Deno.env.get('MFDS_API_KEY'),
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

    if (req.method === 'GET' && route === 'drugs') {
      const paramQ = url.searchParams.get('q');
      const rawKeyword = !paramQ || paramQ === 'undefined' || paramQ === 'null' || paramQ.trim() === '' ? '통증' : paramQ.trim();

      const serviceKey = Deno.env.get('MFDS_API_KEY') ?? Deno.env.get('HLIS_API_KEY');
      if (!serviceKey) return json({ error: 'MFDS_API_KEY 시크릿이 설정되어 있지 않습니다.' }, 500);

      const toMfdsSymptomWord = (q: string): string => {
        if (/제산|위염|위산|속쓰림|역류|식도|위궤양|위장|알마겔|겔포스/.test(q)) return '속쓰림';
        if (/소화|체함|더부룩|과식|훼스탈|베아제/.test(q)) return '소화불량';
        if (/지사|설사|장염|식중독|배탈|복통|경련|정로환|스멕타/.test(q)) return '복통';
        if (/진통|두통|편두통|치통|소염|아세트아미노펜|이부프로펜|나프록센|타이레놀|게보린/.test(q)) return '두통';
        if (/해열|발열|감기|인후|편도|목|콧물|코막힘|비인두|판콜|판피린/.test(q)) return '감기';
        if (/기침|가래|기관지|천식|진해|거담/.test(q)) return '기침';
        if (/알레르기|항히스타민|비염|두드러기|가려움|피부|습진|연고|지르텍/.test(q)) return '알레르기';
        if (/근육|염좌|관절|요통|허리|어깨|타박|파스/.test(q)) return '근육통';
        if (/변비|둘코락스/.test(q)) return '변비';
        if (/멀미|어지럼|구토|메스꺼움/.test(q)) return '멀미';
        return '통증'; // 매칭되지 않는 모든 애매한 키워드는 무조건 '통증'으로 검색되도록 최종 안전장치
      };

      const callMfdsApi = async (paramName: 'efcyQesitm' | 'itemName', searchWord: string) => {
        const apiUrl = `https://apis.data.go.kr/1471000/DrbEasyDrugInfoService/getDrbEasyDrugList?serviceKey=${encodeServiceKey(serviceKey)}&numOfRows=5&pageNo=1&type=json&${paramName}=${encodeURIComponent(searchWord)}`;
        const res = await fetch(apiUrl);
        const raw = await res.text();
        if (!res.ok) {
          return { ok: false as const, error: { api: '식약처 e약은요', httpStatus: res.status, body: raw.slice(0, 300), searchTerm: searchWord }, list: [] };
        }
        if (raw.trimStart().startsWith('<')) {
          const resultMsg = raw.match(/<resultMsg>([\s\S]*?)<\/resultMsg>/)?.[1]?.trim();
          const resultCode = raw.match(/<resultCode>([\s\S]*?)<\/resultCode>/)?.[1]?.trim();
          return { ok: false as const, error: { api: '식약처 e약은요', httpStatus: res.status, kind: 'xml', resultCode, resultMsg: resultMsg ?? raw.slice(0, 200), searchTerm: searchWord }, list: [] };
        }
        let data: any;
        try {
          data = JSON.parse(raw);
        } catch {
          return { ok: false as const, error: { api: '식약처 e약은요', httpStatus: res.status, kind: 'unparseable', body: raw.slice(0, 300), searchTerm: searchWord }, list: [] };
        }
        if (data?.OpenAPI_ServiceResponse) {
          const header = data.OpenAPI_ServiceResponse?.cmmMsgHeader;
          return {
            ok: false as const,
            error: {
              api: '식약처 e약은요',
              httpStatus: res.status,
              resultCode: String(header?.returnReasonCode ?? ''),
              resultMsg: String(header?.errMsg ?? '알 수 없는 오류'),
              detail: String(header?.returnAuthMsg ?? ''),
              searchTerm: searchWord,
            },
            list: [],
          };
        }
        const items = data?.body?.items ?? data?.response?.body?.items?.item ?? data?.response?.body?.items;
        const list = Array.isArray(items) ? items : items ? [items] : [];
        return { ok: true as const, error: null, list };
      };

      try {
        const mappedWord = toMfdsSymptomWord(rawKeyword);
        let result = await callMfdsApi('efcyQesitm', mappedWord);

        if (!result.ok) {
          return json({ drugs: [], debugError: result.error }, 502);
        }

        if (result.list.length === 0 && mappedWord !== rawKeyword) {
          const retry = await callMfdsApi('efcyQesitm', rawKeyword);
          if (retry.ok && retry.list.length > 0) result = retry;
        }

        if (result.list.length === 0) {
          const byName = await callMfdsApi('itemName', rawKeyword);
          if (byName.ok && byName.list.length > 0) result = byName;
        }

        if (result.list.length === 0 && mappedWord !== '통증') {
          const fallback = await callMfdsApi('efcyQesitm', '통증');
          if (fallback.ok && fallback.list.length > 0) result = fallback;
        }

        if (result.list.length === 0) {
          return json({ drugs: [], debugError: { api: '식약처 e약은요', resultCode: 'EMPTY', resultMsg: '검색 결과 0건', searchTerm: mappedWord } });
        }

        const drugs = result.list.map((d: Record<string, unknown>) => ({
          itemName: String(d.itemName ?? ''),
          entpName: String(d.entpName ?? ''),
          efficacy: String(d.efcyQesitm ?? ''),
          usage: String(d.useMethodQesitm ?? ''),
          precautions: [d.atpnQesitm, d.intrcQesitm, d.seQesitm].filter(Boolean).map(String).join(' ') || '주의사항 정보 없음',
        }));
        return json({ drugs });
      } catch (err) {
        return json({ drugs: [], debugError: { exception: err instanceof Error ? err.message : String(err) } }, 502);
      }
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const answers: AnalysisAnswers | undefined = body?.answers;
      if (!answers || typeof answers !== 'object') {
        return json({ error: '문진 데이터가 필요합니다.' }, 400);
      }

      const parsed = await callGemini(answers);
      if (!isValidDiseaseArray(parsed)) {
        return json({ error: 'Gemini 응답을 파싱하지 못했습니다.' }, 500);
      }

      const diseases = parsed.map((d) => ({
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

      return json({ source: 'ai', diseases });
    }

    return json({ error: '지원하지 않는 경로입니다.' }, 404);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : '서버 오류가 발생했습니다.' }, 500);
  }
});