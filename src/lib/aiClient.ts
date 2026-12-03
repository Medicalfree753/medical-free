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

export async function fetchDrugs(keyword: string): Promise<DrugInfo[]> {
  try {
    const res = await get(`drugs?q=${encodeURIComponent(keyword)}`);
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data?.drugs)) return [];
    return data.drugs.map((d: Record<string, unknown>) => ({
      itemName: String(d.itemName ?? ''),
      entpName: String(d.entpName ?? ''),
      efficacy: String(d.efficacy ?? ''),
      usage: String(d.usage ?? ''),
      precautions: String(d.precautions ?? ''),
    })).filter((d: DrugInfo) => d.itemName);
  } catch {
    return [];
  }
}
