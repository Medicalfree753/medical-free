import { useState } from 'react';
import { AlertTriangle, ArrowRight, ChevronDown, ChevronUp, FileSearch, RotateCcw, Sparkles, User } from 'lucide-react';
import { FEVER_LABEL, FOOD_LABEL, PAIN_LABEL, SYMPTOM_LABEL } from '@/data/options';
import type { Answers, MatchResult } from '@/types';

interface Props {
  answers: Answers;
  results: MatchResult[];
  source: 'ai' | 'fallback';
  aiError: string | null;
  onSelect: (r: MatchResult) => void;
  onRestart: () => void;
}

function buildSummary(answers: Answers): string {
  const gender = answers.basic.gender === 'male' ? '남성' : answers.basic.gender === 'female' ? '여성' : null;
  const age = answers.basic.age ? `${Math.floor(Number(answers.basic.age) / 10) * 10}대` : null;
  const who = gender && age ? `${age} ${gender}` : gender ?? age ?? '정보 없음';
  const fever = answers.fever ? FEVER_LABEL[answers.fever] : null;
  const pains = answers.painAreas.filter((p) => p !== 'none').map((p) => PAIN_LABEL[p]);
  const painLabel =
    pains.length > 1 ? `${pains[0]} 외 ${pains.length - 1}곳` : pains[0] ?? '통증 부위 없음';
  return [who, fever, painLabel].filter(Boolean).join(' · ');
}

const badgeTone = (r: MatchResult) => {
  if (r.disease.severity === 'emergency') return 'bg-rose-600';
  if (r.percent >= 70) return 'bg-brand-600';
  if (r.percent >= 45) return 'bg-amber-500';
  return 'bg-ink-500';
};

const INITIAL_VISIBLE_COUNT = 3;

export default function ResultFeed({ answers, results, source, aiError, onSelect, onRestart }: Props) {
  const [expanded, setExpanded] = useState(false);
  const emergency = answers.symptoms.includes('sob') || answers.painAreas.includes('chest');

  const visibleResults = expanded ? results : results.slice(0, INITIAL_VISIBLE_COUNT);
  const hiddenCount = Math.max(0, results.length - INITIAL_VISIBLE_COUNT);

  return (
    <div className="animate-fade-in-up">
      <div className="rounded-2xl bg-ink-900 px-5 py-4">
        <p className="flex items-center gap-2.5 text-sm font-semibold text-neutral-300">
          <User className="h-4 w-4" />
          {buildSummary(answers)}
        </p>
      </div>

      {source === 'fallback' && aiError && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-xs leading-relaxed text-amber-700">
            <strong className="font-bold">AI 분석 대신 내장 DB를 사용했습니다.</strong> 사유: {aiError}
          </p>
        </div>
      )}

      {emergency && (
        <div className="mt-5 rounded-2xl border-2 border-rose-300 bg-rose-50 p-5">
          <p className="flex items-center gap-2 text-base font-bold text-rose-700">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            응급실 방문 권고
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-rose-600">
            호흡곤란 또는 가슴 통증이 선택되었습니다. 아래 분석 결과보다 응급 진료가 우선입니다. 지체 없이
            응급실을 방문하거나 119에 연락하세요.
          </p>
        </div>
      )}

      <div className="mt-7 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-ink-900">의심 질병 분석 결과</h2>
          {source === 'ai' ? (
            <span className="flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700">
              <Sparkles className="h-3 w-3" />
              AI 추론
            </span>
          ) : (
            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-bold text-ink-500">
              내장 DB 추론
            </span>
          )}
        </div>
        <span className="text-sm text-ink-400">일치도 기준 {results.length}개</span>
      </div>

      {results.length === 0 && (
        <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-9 text-center">
          <FileSearch className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-base font-bold text-ink-700">일치도가 높은 질병을 찾지 못했습니다.</p>
          <p className="mt-2 text-sm text-ink-400">
            증상이 계속되면 가까운 의료기관에서 진료를 받아보세요.
          </p>
        </div>
      )}

      <div className="mt-5 space-y-5">
        {visibleResults.map((r, i) => (
          <button
            key={r.disease.id}
            onClick={() => onSelect(r)}
            style={{ animationDelay: `${(i % INITIAL_VISIBLE_COUNT) * 70}ms` }}
            className="block w-full overflow-hidden rounded-3xl border border-neutral-200 bg-white text-left shadow-sm transition hover:shadow-md active:scale-[0.99] animate-fade-in-up"
          >
            <div className={`flex items-center justify-between px-5 py-3 ${badgeTone(r)}`}>
              <span className="text-sm font-bold text-white">일치도 {r.percent}%</span>
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white">
                {r.disease.department}
              </span>
            </div>
            <div className="p-5">
              <h3 className="text-xl font-bold leading-snug text-ink-900">{r.disease.name}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-600">{r.disease.summary}</p>

              {(r.matchedPain.length > 0 || r.matchedSymptoms.length > 0 || r.matchedKeywords.length > 0 || r.matchedFoods.length > 0) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {r.matchedPain.map((p) => (
                    <span key={`p-${p}`} className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">
                      {PAIN_LABEL[p]}
                    </span>
                  ))}
                  {r.matchedSymptoms.map((s) => (
                    <span key={`s-${s}`} className="rounded-full bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700">
                      {SYMPTOM_LABEL[s] ?? s}
                    </span>
                  ))}
                  {r.matchedKeywords.map((k) => (
                    <span key={`k-${k}`} className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
                      "{SYMPTOM_LABEL[k] ?? PAIN_LABEL[k] ?? k}"
                    </span>
                  ))}
                  {r.matchedFoods.map((f) => (
                    <span key={`f-${f}`} className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700">
                      {FOOD_LABEL[f] ?? f}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-5 flex items-center justify-end gap-1.5 border-t border-neutral-100 pt-4 text-sm font-bold text-brand-700">
                자세히 보기
                <ArrowRight className="h-4 w-4" />
              </div>
            </div>
          </button>
        ))}
      </div>

      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-brand-200 bg-brand-50/70 py-4 text-sm font-bold text-brand-700 transition hover:bg-brand-50 active:scale-[0.99]"
        >
          {expanded ? (
            <>
              주요 3개 질환만 보기
              <ChevronUp className="h-4 w-4" />
            </>
          ) : (
            <>
              다른 의심 질환 더보기 (+{hiddenCount}개)
              <ChevronDown className="h-4 w-4" />
            </>
          )}
        </button>
      )}

      <button
        onClick={onRestart}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-neutral-200 bg-white py-5 text-base font-bold text-ink-600 transition hover:bg-neutral-50"
      >
        <RotateCcw className="h-5 w-5" />
        처음부터 다시 문진하기
      </button>

      <p className="mt-5 text-center text-xs leading-relaxed text-ink-400">
        본 결과는 참고용 건강 정보이며 의학적 진단이 아닙니다.
        <br />
        정확한 진단은 반드시 의료기관에서 받아주세요.
      </p>
    </div>
  );
}