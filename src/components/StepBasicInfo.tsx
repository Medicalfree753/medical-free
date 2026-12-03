import { User, TrendingUp } from 'lucide-react';

interface Props {
  value: { gender: 'male' | 'female' | null; age: string; height: string; weight: string };
  onChange: (v: Props['value']) => void;
  onNext: () => void;
}

function calcBmi(heightCm: string, weightKg: string): { value: number; label: string; color: string } | null {
  const h = parseFloat(heightCm) / 100;
  const w = parseFloat(weightKg);
  if (!h || !w) return null;
  const value = w / (h * h);
  let label = '정상';
  let color = 'text-emerald-600';
  if (value < 18.5) {
    label = '저체중';
    color = 'text-sky-600';
  } else if (value >= 25) {
    label = '과체중';
    color = 'text-rose-600';
  } else if (value >= 23) {
    label = '과체중 전단계';
    color = 'text-amber-600';
  }
  return { value, label, color };
}

export default function StepBasicInfo({ value, onChange, onNext }: Props) {
  const bmi = calcBmi(value.height, value.weight);
  const valid = !!value.gender && value.age && value.height && value.weight;

  return (
    <div className="animate-fade-in-up">
      <h2 className="text-2xl font-bold leading-snug text-ink-900">
        정확한 분석을 위해
        <br />
        기본 정보를 입력해 주세요.
      </h2>

      <section className="mt-8">
        <p className="mb-3 flex items-center gap-2 text-base font-semibold text-ink-700">
          <User className="h-5 w-5 text-brand-600" />
          성별
        </p>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              { id: 'male', label: '남성' },
              { id: 'female', label: '여성' },
            ] as const
          ).map((g) => (
            <button
              key={g.id}
              onClick={() => onChange({ ...value, gender: g.id })}
              className={`rounded-2xl border py-5 text-base font-bold transition ${
                value.gender === g.id
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-neutral-200 bg-white text-ink-600 hover:border-neutral-300'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-7 space-y-4">
        {(
          [
            { key: 'age', label: '나이', unit: '세', note: '만나이' },
            { key: 'height', label: '키', unit: 'cm', note: '' },
            { key: 'weight', label: '몸무게', unit: 'kg', note: '' },
          ] as const
        ).map((f) => (
          <div
            key={f.key}
            className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-5 py-3 focus-within:border-brand-500"
          >
            <label className="w-24 shrink-0 text-base font-semibold text-ink-700">
              {f.label}
              {f.note && <span className="ml-1.5 text-xs font-normal text-ink-400">({f.note})</span>}
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={value[f.key]}
              onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}
              placeholder="0"
              className="min-w-0 flex-1 bg-transparent py-1.5 text-right text-lg font-bold text-ink-900 placeholder:font-normal placeholder:text-ink-400"
            />
            <span className="w-10 shrink-0 text-right text-base font-semibold text-ink-400">{f.unit}</span>
          </div>
        ))}
      </section>

      {bmi && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-brand-50 px-5 py-4 animate-fade-in">
          <TrendingUp className="h-5 w-5 shrink-0 text-brand-600" />
          <p className="text-sm text-ink-600">
            내 BMI <span className={`ml-1 text-base font-bold ${bmi.color}`}>{bmi.value.toFixed(1)}</span>
            <span className={`ml-2 text-sm font-bold ${bmi.color}`}>{bmi.label}</span>
            <span className="ml-2 text-xs text-ink-400">정상 범위 18.5 ~ 22.9</span>
          </p>
        </div>
      )}

      <p className="mt-8 text-xs leading-relaxed text-ink-400">
        입력한 신체 정보는 분석 외 다른 용도로 사용되지 않습니다.
      </p>

      <button
        disabled={!valid}
        onClick={onNext}
        className="mt-4 w-full rounded-2xl bg-brand-600 py-5 text-base font-bold text-white transition enabled:active:scale-[0.98] enabled:hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-ink-400"
      >
        다음 단계로
      </button>
    </div>
  );
}
