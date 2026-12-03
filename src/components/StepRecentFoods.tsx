import { useEffect, useState } from 'react';
import { AlertTriangle, Check, UtensilsCrossed } from 'lucide-react';
import { FOOD_OPTIONS } from '@/data/options';

interface Props {
  value: { recentFoods: string[]; foodNote: string };
  onChange: (v: Props['value']) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function StepRecentFoods({ value, onChange, onNext, onPrev }: Props) {
  const [showWarning, setShowWarning] = useState(false);

  const toggle = (id: string) => {
    if (id === 'none') {
      onChange({ ...value, recentFoods: value.recentFoods.includes('none') ? [] : ['none'] });
      return;
    }
    const withoutNone = value.recentFoods.filter((f) => f !== 'none');
    onChange({
      ...value,
      recentFoods: withoutNone.includes(id)
        ? withoutNone.filter((f) => f !== id)
        : [...withoutNone, id],
    });
  };

  const risky = value.recentFoods.some((f) => f !== 'none');
  useEffect(() => {
    if (risky) {
      const t = setTimeout(() => setShowWarning(true), 250);
      return () => clearTimeout(t);
    }
    setShowWarning(false);
  }, [risky]);

  return (
    <div className="animate-fade-in-up">
      <h2 className="text-2xl font-bold leading-snug text-ink-900">
        최근 24~48시간 이내에
        <br />
        어떤 음식을 드셨나요?
      </h2>
      <p className="mt-2 text-base leading-relaxed text-ink-500">
        복수 선택 가능 · 식중독, 장염, 식품 알레르기, 위장 질환 감별에 활용됩니다.
      </p>

      <div className="mt-7 space-y-3">
        {FOOD_OPTIONS.map((opt) => {
          const selected = value.recentFoods.includes(opt.id);
          return (
            <button
              key={opt.id}
              onClick={() => toggle(opt.id)}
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
                <UtensilsCrossed className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-base font-bold ${selected ? 'text-brand-700' : 'text-ink-800'}`}>
                  {opt.label}
                </span>
                <span className="mt-0.5 block text-sm leading-relaxed text-ink-400">{opt.detail}</span>
              </span>
              {selected && <Check className="h-6 w-6 shrink-0 text-brand-600" />}
            </button>
          );
        })}
      </div>

      <div className="mt-7">
        <label className="mb-2.5 block text-base font-semibold text-ink-700">직접 적어주실 수도 있어요</label>
        <input
          type="text"
          value={value.foodNote}
          onChange={(e) => onChange({ ...value, foodNote: e.target.value })}
          placeholder="예: 어제 저녁 생굴, 새우튀김 섭취"
          className="w-full rounded-2xl border border-neutral-200 bg-white px-5 py-4.5 text-base text-ink-800 placeholder:text-ink-400 focus:border-brand-500"
          style={{ paddingTop: 18, paddingBottom: 18 }}
        />
      </div>

      {showWarning && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 animate-fade-in">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-sm leading-relaxed text-amber-700">
            날음식·상온 보관 음식 등은 식중독과 장염의 주요 원인이 될 수 있습니다. 구토·설사·고열이 동반되면
            가까운 의료기관 진료를 받아주세요.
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
