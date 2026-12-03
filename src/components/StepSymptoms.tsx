import { useEffect, useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { SYMPTOM_OPTIONS } from '@/data/options';
import type { Answers } from '@/types';

interface Props {
  answers: Answers;
  onChange: (v: string[]) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function StepSymptoms({ answers, onChange, onNext, onPrev }: Props) {
  const [showEmergency, setShowEmergency] = useState(false);

  const toggle = (id: string) => {
    onChange(answers.symptoms.includes(id) ? answers.symptoms.filter((s) => s !== id) : [...answers.symptoms, id]);
  };

  const emergency = answers.symptoms.includes('sob') || answers.painAreas.includes('chest');
  useEffect(() => {
    if (emergency) {
      const t = setTimeout(() => setShowEmergency(true), 250);
      return () => clearTimeout(t);
    }
    setShowEmergency(false);
  }, [emergency]);

  return (
    <div className="animate-fade-in-up">
      <h2 className="text-2xl font-bold leading-snug text-ink-900">
        다른 증상이 있으시다면
        <br />
        체크해 주세요.
      </h2>
      <p className="mt-2 text-base text-ink-500">복수 선택 가능 · 없으면 바로 다음 단계로</p>

      <div className="mt-7 flex flex-wrap gap-2.5">
        {SYMPTOM_OPTIONS.map((s) => {
          const selected = answers.symptoms.includes(s.id);
          return (
            <button
              key={s.id}
              onClick={() => toggle(s.id)}
              className={`flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-bold transition ${
                selected
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-neutral-200 bg-white text-ink-600 hover:border-neutral-300'
              }`}
            >
              {selected && <Check className="h-4 w-4" />}
              {s.label}
            </button>
          );
        })}
      </div>

      {showEmergency && (
        <div className="mt-6 rounded-2xl border-2 border-rose-300 bg-rose-50 p-5 animate-fade-in">
          <p className="flex items-center gap-2 text-base font-bold text-rose-700">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            응급실 방문 권고
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-rose-600">
            호흡곤란이 있거나 가슴 통증이 선택되었습니다. 심장·폐 관련 응급 질환일 수 있으므로 지체 없이
            응급실 방문 또는 119 연락이 필요합니다.
          </p>
        </div>
      )}

      <div className="mt-9 flex gap-3">
        <button
          onClick={onPrev}
          className="rounded-2xl border border-neutral-200 bg-white px-8 py-5 text-base font-bold text-ink-600 transition hover:bg-neutral-50"
        >
          이전
        </button>
        <button
          onClick={onNext}
          className="flex-1 rounded-2xl bg-brand-600 py-5 text-base font-bold text-white transition enabled:active:scale-[0.98] enabled:hover:bg-brand-700"
        >
          다음 단계로
        </button>
      </div>
    </div>
  );
}
