import { FileText, Sparkles } from 'lucide-react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onPrev: () => void;
}

export default function StepFreeText({ value, onChange, onSubmit, onPrev }: Props) {
  return (
    <div className="animate-fade-in-up">
      <h2 className="text-2xl font-bold leading-snug text-ink-900">
        이 외에 증상들을
        <br />
        자세하게 적어주세요.
      </h2>
      <p className="mt-2 flex items-center gap-1.5 text-base text-ink-500">
        <Sparkles className="h-4 w-4 text-amber-500" />
        자세히 적을수록 분석 정확도가 높아집니다.
      </p>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={9}
        placeholder={'예: 어제 저녁 회를 먹은 뒤로 배가 쥐어짜듯 아프고 식은땀이 납니다.\n3일 전부터 밤에 기침이 심해집니다.'}
        className="mt-7 w-full resize-none rounded-2xl border border-neutral-200 bg-white p-5 text-base leading-relaxed text-ink-800 placeholder:text-ink-400 focus:border-brand-500"
      />

      <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-400">
        <FileText className="h-4 w-4" />
        선택 사항입니다. 건너뛰어도 분석은 진행됩니다.
      </p>

      <div className="mt-9 flex gap-3">
        <button
          onClick={onPrev}
          className="rounded-2xl border border-neutral-200 bg-white px-8 py-5 text-base font-bold text-ink-600 transition hover:bg-neutral-50"
        >
          이전
        </button>
        <button
          onClick={onSubmit}
          className="flex-1 rounded-2xl bg-brand-600 py-5 text-base font-bold text-white transition active:scale-[0.98] hover:bg-brand-700"
        >
          내 증상 분석 결과 보기
        </button>
      </div>
    </div>
  );
}
