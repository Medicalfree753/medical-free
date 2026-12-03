import { Check } from 'lucide-react';
import { PAIN_AREAS, PAIN_LABEL } from '@/data/options';

interface Props {
  value: string[];
  onChange: (v: string[]) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function StepPainAreas({ value, onChange, onNext, onPrev }: Props) {
  const toggle = (id: string) => {
    if (id === 'none') {
      onChange(value.includes('none') ? [] : ['none']);
      return;
    }
    const withoutNone = value.filter((v) => v !== 'none');
    onChange(withoutNone.includes(id) ? withoutNone.filter((v) => v !== id) : [...withoutNone, id]);
  };

  const valid = value.length > 0;

  return (
    <div className="animate-fade-in-up">
      <h2 className="text-2xl font-bold leading-snug text-ink-900">어디가 아프십니까?</h2>
      <p className="mt-2 text-base text-ink-500">
        복수 선택 가능 · 해당 없으면 '아픈 곳 없음' 선택
      </p>

      <div className="mt-7 grid grid-cols-3 gap-3">
        {PAIN_AREAS.map((area) => {
          const selected = value.includes(area.id);
          const Icon = area.icon;
          return (
            <button
              key={area.id}
              onClick={() => toggle(area.id)}
              className={`flex flex-col items-center gap-2.5 rounded-2xl border px-1 py-5 transition ${
                selected
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-neutral-200 bg-white text-ink-600 hover:border-neutral-300'
              }`}
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-full ${
                  selected ? 'bg-brand-600 text-white' : 'bg-neutral-100 text-ink-500'
                }`}
              >
                <Icon style={{ width: 22, height: 22 }} />
              </span>
              <span className="text-[13px] font-bold leading-tight text-center">{area.label}</span>
              {selected && <Check className="h-4 w-4 text-brand-600" />}
            </button>
          );
        })}
      </div>

      {valid && (
        <div className="mt-6 rounded-2xl bg-brand-50 px-5 py-4 animate-fade-in">
          <p className="text-sm leading-relaxed text-ink-600">
            선택한 부위:{' '}
            <span className="font-bold text-brand-700">
              {value.map((v) => PAIN_LABEL[v]).join(', ')}
            </span>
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
          disabled={!valid}
          onClick={onNext}
          className="flex-1 rounded-2xl bg-brand-600 py-5 text-base font-bold text-white transition enabled:active:scale-[0.98] enabled:hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-ink-400"
        >
          다음 단계로
        </button>
      </div>
    </div>
  );
}
