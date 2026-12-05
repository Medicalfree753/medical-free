import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Building2, ChevronDown, Pill, Stethoscope, Wallet } from 'lucide-react';
import { SYMPTOM_LABEL, PAIN_LABEL } from '@/data/options';
import { fetchKcdCode, fetchDrugs } from '@/lib/aiClient';
import type { MatchResult } from '@/types';
import type { KcdCode, DrugInfo } from '@/types/ai';

interface Props {
  result: MatchResult;
  onBack: () => void;
  onRestart: () => void;
}

function DrugAccordionCard({ drug }: { drug: DrugInfo }) {
  const [open, setOpen] = useState(false);
  const [showPrecautions, setShowPrecautions] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition hover:bg-neutral-50"
      >
        <span className="min-w-0 flex-1">
          <span className="block break-keep text-base font-bold leading-snug text-ink-900">
            {drug.itemName}
          </span>
          <span className="mt-1 block text-sm text-ink-400">{drug.entpName}</span>
        </span>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-ink-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-neutral-100 bg-neutral-50/50 px-4 py-4 animate-fade-in">
          <div>
            <p className="text-sm font-bold text-brand-700">효능 · 효과</p>
            <p className="mt-1.5 break-keep text-[15px] leading-relaxed text-ink-700">
              {drug.efficacy || '정보 없음'}
            </p>
          </div>

          <div>
            <p className="text-sm font-bold text-brand-700">복용법 (용법 · 용량)</p>
            <p className="mt-1.5 break-keep text-[15px] leading-relaxed text-ink-700">
              {drug.usage || '정보 없음'}
            </p>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowPrecautions(!showPrecautions)}
              className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-left transition hover:bg-amber-100/70"
            >
              <span className="flex items-center gap-1.5 text-sm font-bold text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                복용 시 주의사항 확인
              </span>
              <span className="flex items-center gap-1 text-xs font-bold text-amber-700">
                {showPrecautions ? '숨기기' : '펼쳐보기'}
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${showPrecautions ? 'rotate-180' : ''}`}
                />
              </span>
            </button>

            {showPrecautions && (
              <div className="mt-2 rounded-xl border border-amber-200/70 bg-white p-3.5 animate-fade-in">
                <p className="break-keep text-[15px] leading-relaxed text-ink-700">
                  {drug.precautions || '정보 없음'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DiseaseDetail({ result, onBack, onRestart }: Props) {
  const d = result.disease;
  const isAiResult = d.id.startsWith('ai-');
  const isEmergency = d.severity === 'emergency';

  const keywordTexts = result.matchedKeywords.map(
    (k) => (SYMPTOM_LABEL[k] ?? PAIN_LABEL[k] ?? k).replace(/\s+/g, ''),
  );
  const labelMatched = (label: string) => {
    const t = label.replace(/\s+/g, '');
    return keywordTexts.some((k) => t.includes(k) || k.includes(t));
  };
  const painChecked = (p: string) =>
    isAiResult ? labelMatched(PAIN_LABEL[p]) : result.matchedSymptoms.includes(p) || result.matchedPain.includes(p);
  const symptomChecked = (s: string) =>
    isAiResult ? labelMatched(SYMPTOM_LABEL[s] ?? s) : result.matchedSymptoms.includes(s);

  const [kcd, setKcd] = useState<KcdCode | null>(null);
  const [drugs, setDrugs] = useState<DrugInfo[]>([]);

  useEffect(() => {
    let cancelled = false;

    if (isAiResult) {
      const kcdTerm = d.diseaseKeyword || d.name;
      fetchKcdCode(kcdTerm).then((v) => !cancelled && setKcd(v));
    }

    if (isAiResult && !isEmergency) {
      const keyword = d.drugKeyword || d.otcKeywords?.[0] || d.name;
      fetchDrugs(keyword).then((v) => !cancelled && setDrugs(v));
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.id]);

  return (
    <div className="animate-fade-in">
      <div className="-mx-4 mb-5 flex items-center gap-3 border-b border-neutral-100 bg-white px-4 py-3.5">
        <button
          onClick={onBack}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-neutral-100"
          aria-label="뒤로가기"
        >
          <ArrowLeft className="h-6 w-6 text-ink-700" />
        </button>
        <h1 className="truncate text-lg font-bold text-ink-900">{d.name}</h1>
        {kcd && (
          <span className="ml-auto shrink-0 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
            {kcd.code}
          </span>
        )}
      </div>

      <div className="rounded-2xl bg-ink-900 px-5 py-4">
        <p className="text-sm font-medium text-neutral-300">
          일치도 <span className="text-base font-bold text-white">{result.percent}%</span> · 권장 진료과{' '}
          <span className="text-base font-bold text-white">{d.department}</span>
        </p>
      </div>

      <div className="mt-5 space-y-5">
        <section className="rounded-3xl border border-neutral-200 bg-white p-5">
          <h2 className="flex items-center gap-2.5 text-base font-bold text-ink-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50">
              <Stethoscope className="h-5 w-5 text-brand-600" />
            </span>
            발병 원인
          </h2>
          <p className="mt-3.5 text-[15px] leading-relaxed text-ink-600">{d.cause}</p>
        </section>

        <section className="rounded-3xl border border-neutral-200 bg-white p-5">
          <h2 className="flex items-center gap-2.5 text-base font-bold text-ink-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50">
              <Wallet className="h-5 w-5 text-brand-600" />
            </span>
            대표적인 증상
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {d.painAreas.map((p) => (
              <span
                key={`pa-${p}`}
                className={`rounded-full border px-3.5 py-2 text-sm ${
                  painChecked(p)
                    ? 'border-brand-300 bg-brand-50 font-bold text-brand-700'
                    : 'border-neutral-200 bg-neutral-50 text-ink-600'
                }`}
              >
                {PAIN_LABEL[p]}
              </span>
            ))}
            {d.symptoms.map((s) => (
              <span
                key={s}
                className={`rounded-full border px-3.5 py-2 text-sm ${
                  symptomChecked(s)
                    ? 'border-brand-300 bg-brand-50 font-bold text-brand-700'
                    : 'border-neutral-200 bg-neutral-50 text-ink-600'
                }`}
              >
                {SYMPTOM_LABEL[s] ?? s}
              </span>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-neutral-200 bg-white p-5">
          <h2 className="flex items-center gap-2.5 text-base font-bold text-ink-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50">
              <Building2 className="h-5 w-5 text-brand-600" />
            </span>
            치료 방법 및 생활 관리
          </h2>
          <ul className="mt-4 space-y-3">
            {d.treatments.map((t, i) => (
              <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-ink-600">
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                {t}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl border border-neutral-200 bg-white p-5">
          <h2 className="flex items-center gap-2.5 text-base font-bold text-ink-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50">
              <Stethoscope className="h-5 w-5 text-brand-600" />
            </span>
            권장 진료과
          </h2>
          <p className="mt-3.5 rounded-xl bg-brand-50 px-4 py-3.5 text-base font-bold text-brand-700">
            {d.department}
          </p>
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-rose-700">
              <AlertTriangle className="h-4 w-4" />
              즉시 병원에 가야 하는 위험 신호
            </p>
            <p className="mt-2 text-sm leading-relaxed text-rose-600">{d.dangerSigns}</p>
          </div>
        </section>

        <section className="rounded-3xl border border-neutral-200 bg-white p-5">
          <h2 className="flex items-center gap-2.5 text-base font-bold text-ink-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50">
              <Pill className="h-5 w-5 text-brand-600" />
            </span>
            약국 응급 상비약 안내
          </h2>

          {isEmergency ? (
            <div className="mt-4 rounded-xl border-2 border-rose-300 bg-rose-50 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-rose-700">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                임의 약물 복용 금지 - 즉시 응급실 방문 필요
              </p>
              <p className="mt-2 text-sm leading-relaxed text-rose-600">
                이 질환은 응급 질환으로 추정됩니다. 약국 약으로 대처하지 말고 지체 없이 응급실을 방문하세요.
              </p>
            </div>
          ) : (
            <>
              {drugs.length > 0 && (
                <div className="mt-4 space-y-3">
                  <p className="text-sm font-bold text-ink-500">
                    식약처 'e약은요' 등록 일반의약품 정보
                  </p>
                  {drugs.map((drug) => (
                    <DrugAccordionCard key={drug.itemName} drug={drug} />
                  ))}
                </div>
              )}

              <ul className="mt-4 space-y-2.5">
                {d.otcMeds.map((m, i) => (
                  <li key={i} className="rounded-xl bg-neutral-50 px-4 py-3.5 text-[15px] leading-relaxed text-ink-600">
                    {m}
                  </li>
                ))}
              </ul>
              {drugs.length === 0 && isAiResult && (
                <p className="mt-3 text-sm text-ink-400">해당 증상의 일반의약품 정보를 불러올 수 없어 AI 안내만 표시됩니다.</p>
              )}
            </>
          )}

          <p className="mt-4 flex items-start gap-2 text-sm font-semibold leading-relaxed text-amber-600">
            <Pill className="mt-0.5 h-4 w-4 shrink-0" />
            모든 일반의약품은 약사의 복약지도를 받은 후 복용해야 합니다.
          </p>
        </section>
      </div>

      <button
        onClick={onRestart}
        className="mt-7 w-full rounded-2xl border border-neutral-200 bg-white py-5 text-base font-bold text-ink-600 transition hover:bg-neutral-50"
      >
        처음부터 다시 문진하기
      </button>
    </div>
  );
}