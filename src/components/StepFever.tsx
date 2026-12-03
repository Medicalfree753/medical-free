import { AlertTriangle, Thermometer, Check } from 'lucide-react';
import { FEVER_OPTIONS } from '@/data/options';
import type { FeverLevel } from '@/types';

interface Props {
  value: FeverLevel | null;
  onChange: (v: FeverLevel | null) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function StepFever({ value, onChange, onNext, onPrev }: Props) {
  const showHighWarning = value === 'high';

  return (
    <div className="animate-fade-in-up">
      <h2 className="text-2xl font-bold leading-snug text-ink-900">현재 열이 있으신가요?</h2>
      <p className="mt-2 text-base text-ink-500">가장 가까운 상태를 선택해 주세요.</p>

      <div className="mt-7 space-y-3">
        {FEVER_OPTIONS.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => onChange(opt.id)}
              className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-left transition ${
                selected
                  ? 'border-brand-600 bg-brand-50'
                  : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                  selected ? 'bg-brand-600 text-white' : 'bg-neutral-100 text-ink-500'
                }`}
              >
                <Thermometer className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block text-base font-bold ${selected ? 'text-brand-700' : 'text-ink-800'}`}
                >
                  {opt.label}
                </span>
                <span className="mt-0.5 block text-sm text-ink-400">{opt.range}</span>
              </span>
              {selected && <Check className="h-6 w-6 shrink-0 text-brand-600" />}
            </button>
          );
        })}
      </div>

      {showHighWarning && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 animate-fade-in">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
          <p className="text-sm leading-relaxed text-rose-700">
            <strong className="font-bold">고열</strong>은 급성 감염의 신호일 수 있으므로 주의가 필요합니다.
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
          disabled={!value}
          onClick={onNext}
          className="flex-1 rounded-2xl bg-brand-600 py-5 text-base font-bold text-white transition enabled:active:scale-[0.98] enabled:hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-ink-400"
        >
          다음 단계로
        </button>
      </div>
    </div>
  );
}
