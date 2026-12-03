import { useEffect, useRef, useState } from 'react';
import { Activity, Loader2 } from 'lucide-react';
import AdSlot from '@/components/AdSlot';

interface Props {
  onDone: () => void;
  durationMs?: number;
}

const LOADING_MESSAGES = [
  '입력하신 증상과 식이 이력을 의학 데이터와 대조하고 있습니다',
  'AI가 감별 진단을 추론하고 있습니다',
  '일치도가 높은 질환을 정리하고 있습니다',
];

export default function LoadingScreen({ onDone, durationMs = 3000 }: Props) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const tick = setInterval(() => setElapsed((e) => e + 50), 50);
    return () => clearInterval(tick);
  }, []);

  const progress = Math.min((elapsed / durationMs) * 100, 96);
  const messageIndex = Math.min(
    Math.floor(elapsed / (durationMs / LOADING_MESSAGES.length)),
    LOADING_MESSAGES.length - 1,
  );

  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const timer = setTimeout(() => onDoneRef.current(), durationMs);
    return () => clearTimeout(timer);
  }, [durationMs]);

  return (
    <div className="flex min-h-full flex-col animate-fade-in">
      <div className="flex flex-1 flex-col items-center justify-center py-8">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-brand-100" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-brand-600">
            <Activity style={{ width: 28, height: 28, color: 'white' }} />
          </span>
        </div>

        <h2 className="mt-8 text-xl font-bold text-ink-900">내 증상을 분석하고 있어요</h2>
        <p className="mt-2.5 flex items-center gap-2 text-base text-ink-500">
          <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
          {LOADING_MESSAGES[messageIndex]}…
        </p>

        <div className="mt-7 w-full max-w-xs">
          <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-600 transition-all duration-100 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <AdSlot className="mt-10 h-40 w-full px-0" />
        <p className="mt-2.5 text-center text-[11px] leading-relaxed text-ink-400">
          잠시만 기다려 주세요. 분석이 끝나면 자동으로 결과 화면으로 이동합니다.
        </p>
      </div>
    </div>
  );
}
