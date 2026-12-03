import { useEffect, useRef, useState } from 'react';
import { Activity } from 'lucide-react';
import DisclaimerModal from '@/components/DisclaimerModal';
import StepBasicInfo from '@/components/StepBasicInfo';
import StepFever from '@/components/StepFever';
import StepPainAreas from '@/components/StepPainAreas';
import StepSymptoms from '@/components/StepSymptoms';
import StepRecentFoods from '@/components/StepRecentFoods';
import StepFreeText from '@/components/StepFreeText';
import LoadingScreen from '@/components/LoadingScreen';
import AdSlot from '@/components/AdSlot';
import ResultFeed from '@/components/ResultFeed';
import DiseaseDetail from '@/components/DiseaseDetail';
import { analyzeSymptoms } from '@/engine/matching';
import { requestAiAnalysis } from '@/lib/aiClient';
import { aiToMatchResult } from '@/lib/aiAdapter';
import type { Answers, MatchResult } from '@/types';

const TOTAL_STEPS = 6;

const STEP_TITLES: Record<number, string> = {
  1: '기본 정보',
  2: '발열 여부',
  3: '통증 부위',
  4: '동반 증상',
  5: '음식 섭취',
  6: '상세 증상',
};

const INITIAL_ANSWERS: Answers = {
  basic: { gender: null, age: '', height: '', weight: '' },
  fever: null,
  painAreas: [],
  symptoms: [],
  recentFoods: [],
  foodNote: '',
  freeText: '',
};

type View =
  | { page: 'wizard'; step: number }
  | { page: 'loading'; promise: Promise<MatchResult[]> }
  | { page: 'result'; source: 'ai' | 'fallback' }
  | { page: 'detail'; result: MatchResult };

export default function App() {
  const [agreed, setAgreed] = useState(false);
  const [answers, setAnswers] = useState<Answers>(INITIAL_ANSWERS);
  const [view, setView] = useState<View>({ page: 'wizard', step: 1 });
  const [results, setResults] = useState<MatchResult[]>([]);
  const [resultSource, setResultSource] = useState<'ai' | 'fallback'>('fallback');
  const [aiError, setAiError] = useState<string | null>(null);

  const applyResults = (r: {
    results: MatchResult[];
    source: 'ai' | 'fallback';
    error: string | null;
  }) => {
    setResults(r.results);
    setResultSource(r.source);
    setAiError(r.error);
  };
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [view]);

  const setBasic = (basic: Answers['basic']) => setAnswers((a) => ({ ...a, basic }));
  const step = view.page === 'wizard' ? view.step : 0;
  const progress = view.page === 'wizard' ? ((step - 1) / TOTAL_STEPS) * 100 : view.page === 'loading' ? 100 : 100;

  const submit = () => {
    const promise = (async (): Promise<{ results: MatchResult[]; source: 'ai' | 'fallback'; error: string | null }> => {
      try {
        const ai = await requestAiAnalysis({
          gender: answers.basic.gender,
          age: answers.basic.age,
          height: answers.basic.height,
          weight: answers.basic.weight,
          fever: answers.fever,
          painAreas: answers.painAreas,
          symptoms: answers.symptoms,
          recentFoods: answers.recentFoods,
          foodNote: answers.foodNote,
          freeText: answers.freeText,
        });
        return { results: ai.diseases.map(aiToMatchResult), source: 'ai', error: null };
      } catch (err) {
        return {
          results: analyzeSymptoms(answers),
          source: 'fallback',
          error: err instanceof Error ? err.message : '알 수 없는 오류',
        };
      }
    })();
    setView({ page: 'loading', promise });
  };

  const restart = () => {
    setAnswers(INITIAL_ANSWERS);
    setResults([]);
    setView({ page: 'wizard', step: 1 });
  };

  const goNext = () => {
    if (view.page === 'wizard' && view.step < TOTAL_STEPS) {
      setView({ page: 'wizard', step: view.step + 1 });
    }
  };

  const goPrev = () => {
    if (view.page === 'wizard' && view.step > 1) {
      setView({ page: 'wizard', step: view.step - 1 });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-200 sm:py-6">
      <div className="flex h-screen w-full max-w-[480px] flex-col bg-neutral-50 sm:h-[860px] sm:max-h-[92vh] sm:rounded-3xl sm:shadow-2xl overflow-hidden">
        {!agreed ? (
          <DisclaimerModal onAgree={() => setAgreed(true)} />
        ) : (
          <>
            <header className="shrink-0 border-b border-neutral-100 bg-white px-5 pb-4 pt-5">
              <div className="flex items-center gap-2">
                <button
                  onClick={restart}
                  className="flex items-center gap-2.5 rounded-lg transition active:opacity-60"
                  aria-label="홈으로 이동"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600">
                    <Activity style={{ width: 22, height: 22, color: 'white' }} />
                  </span>
                  <span className="text-left">
                    <span className="block text-base font-bold leading-tight text-ink-900">MediCheck</span>
                    <span className="block text-xs leading-tight text-ink-400">AI 증상 문진 및 질병 추론</span>
                  </span>
                </button>
                {view.page === 'wizard' && (
                  <span className="ml-auto rounded-full bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700">
                    {step}/{TOTAL_STEPS} · {STEP_TITLES[step]}
                  </span>
                )}
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-600 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </header>

            <main ref={scrollRef} className="no-scrollbar flex-1 overflow-y-auto px-5 py-7">
              {view.page === 'wizard' && view.step === 1 && (
                <StepBasicInfo value={answers.basic} onChange={setBasic} onNext={goNext} />
              )}
              {view.page === 'wizard' && view.step === 2 && (
                <StepFever
                  value={answers.fever}
                  onChange={(v) => setAnswers((a) => ({ ...a, fever: v }))}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              )}
              {view.page === 'wizard' && view.step === 3 && (
                <StepPainAreas
                  value={answers.painAreas}
                  onChange={(v) => setAnswers((a) => ({ ...a, painAreas: v }))}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              )}
              {view.page === 'wizard' && view.step === 4 && (
                <StepSymptoms
                  answers={answers}
                  onChange={(v) => setAnswers((a) => ({ ...a, symptoms: v }))}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              )}
              {view.page === 'wizard' && view.step === 5 && (
                <StepRecentFoods
                  value={{ recentFoods: answers.recentFoods, foodNote: answers.foodNote }}
                  onChange={(v) =>
                    setAnswers((a) => ({ ...a, recentFoods: v.recentFoods, foodNote: v.foodNote }))
                  }
                  onNext={goNext}
                  onPrev={goPrev}
                />
              )}
              {view.page === 'wizard' && view.step === 6 && (
                <StepFreeText
                  value={answers.freeText}
                  onChange={(v) => setAnswers((a) => ({ ...a, freeText: v }))}
                  onSubmit={submit}
                  onPrev={goPrev}
                />
              )}
              {view.page === 'loading' && (
                <LoadingScreen
                  onDone={async () => {
                    const r = await view.promise;
                    applyResults(r);
                    setView({ page: 'result', source: r.source });
                  }}
                />
              )}
              {view.page === 'result' && (
                <ResultFeed
                  answers={answers}
                  results={results}
                  source={view.source}
                  aiError={aiError}
                  onSelect={(r) => setView({ page: 'detail', result: r })}
                  onRestart={restart}
                />
              )}
              {view.page === 'detail' && (
                <DiseaseDetail
                  result={view.result}
                  onBack={() => setView({ page: 'result', source: resultSource })}
                  onRestart={restart}
                />
              )}
            </main>

            {(view.page === 'result' || view.page === 'detail') && (
              <footer className="shrink-0 border-t border-neutral-100 bg-white px-5 pb-3 pt-3">
                <AdSlot className="h-24 w-full" />
                <p className="mt-1.5 text-center text-[10px] text-ink-400">광고는 서비스 운영을 위해 표시됩니다.</p>
              </footer>
            )}
          </>
        )}
      </div>
    </div>
  );
}
