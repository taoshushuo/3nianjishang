import { useEffect, useState } from 'react';
import { Eye, Sparkles } from 'lucide-react';

interface EyeCareModalProps {
  open: boolean;
  onContinue: () => void;
  onDisableReminder: () => void;
}

export default function EyeCareModal({
  open,
  onContinue,
  onDisableReminder,
}: EyeCareModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(20);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(20);
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onContinue();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onContinue]);

  if (!open) return null;

  const progressPct = Math.round(((20 - secondsLeft) / 20) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A222D]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="15分钟护眼小憩提醒"
    >
      <div className="bg-white border-2 border-[#E8ECF2] rounded-3xl max-w-md w-full p-7 sm:p-8 text-center shadow-2xl pop-in">
        <div className="w-16 h-16 rounded-3xl bg-[#F0FBE5] text-[#46A302] flex items-center justify-center mx-auto">
          <Eye className="w-8 h-8" />
        </div>
        <p className="mt-4 text-xs font-bold tracking-[0.12em] text-[#46A302]">护眼小憩</p>
        <h2 className="mt-1.5 font-display text-2xl font-bold text-[#1A222D]">
          已经专注学习 15 分钟啦！
        </h2>
        <p className="mt-2.5 text-sm leading-[1.85] text-[#5B6778]">
          看看 6 米外的窗外或绿植，轻轻眨眨眼、转转脖子，放松 20 秒再继续。
        </p>

        <div className="mt-6 rounded-2xl bg-[#F3FBE9] py-5 px-5 space-y-3">
          {secondsLeft > 0 ? (
            <div className="font-mono text-4xl font-bold text-[#3D8F00] tabular-nums">
              {secondsLeft}s
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-base font-bold text-[#3D8F00]">
              <Sparkles className="w-5 h-5" />
              眼睛休息好啦，真棒！
            </div>
          )}
          <div className="duo-progress-track h-2.5">
            <div
              className="duo-progress-fill bg-[#58CC02]"
              style={{ transform: `scaleX(${Math.max(0.04, progressPct / 100)})` }}
            />
          </div>
          <div className="text-xs font-medium text-[#5B6778]">20-20-20 护眼习惯</div>
        </div>

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onContinue}
            className="w-full sm:w-auto duo-btn-green px-6 py-2.5 text-sm"
          >
            {secondsLeft > 0 ? '先继续学习' : '休息好了，继续闯关'}
          </button>
          <button
            type="button"
            onClick={onDisableReminder}
            className="w-full sm:w-auto duo-btn-white px-4 py-2.5 text-xs text-[#5B6778]"
          >
            今日不再提醒
          </button>
        </div>
      </div>
    </div>
  );
}
