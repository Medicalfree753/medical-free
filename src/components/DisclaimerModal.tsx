import { AlertTriangle, ShieldCheck } from 'lucide-react';

interface Props {
  onAgree: () => void;
}

export default function DisclaimerModal({ onAgree }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-5 animate-fade-in">
      <div className="w-full max-w-[26rem] rounded-3xl bg-white p-8 shadow-2xl animate-scale-in">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
          <AlertTriangle className="h-8 w-8 text-amber-500" />
        </div>
        <h2 className="mt-5 text-center text-xl font-bold text-ink-900">서비스 이용 전 필수 안내</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-600">
          본 서비스는 입력하신 증상을 바탕으로 참고용 건강 정보를 제공하며, 의사의 전문적인 의학적 진단이나
          처방을 대신할 수 없습니다. 호흡곤란, 극심한 흉통, 의식 저하 등 응급 증상이 있는 경우 즉시 119에
          연락하거나 응급실을 방문하세요.
        </p>
        <button
          onClick={onAgree}
          className="mt-7 w-full rounded-2xl bg-brand-600 py-4.5 text-base font-bold text-white transition active:scale-[0.98] hover:bg-brand-700"
          style={{ paddingTop: 18, paddingBottom: 18 }}
        >
          위 내용을 확인했으며 동의합니다
        </button>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-400">
          <ShieldCheck className="h-4 w-4" />
          동의한 내용은 저장되지 않고 기기에만 기록됩니다.
        </p>
      </div>
    </div>
  );
}
