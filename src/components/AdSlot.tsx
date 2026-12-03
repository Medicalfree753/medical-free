import { Megaphone } from 'lucide-react';

interface Props {
  className?: string;
}

export default function AdSlot({ className = '' }: Props) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-neutral-300 bg-neutral-100 ${className}`}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-200">
        <Megaphone style={{ width: 18, height: 18 }} className="text-ink-400" />
      </div>
      <p className="text-xs font-semibold text-ink-400">광고 영역</p>
    </div>
  );
}
