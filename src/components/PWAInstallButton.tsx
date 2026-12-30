import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  className?: string;
}

export default function PWAInstallButton({ className = '' }: PWAInstallButtonProps) {
  const { showButton, promptInstall, isIOS } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (!guideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideOpen]);

  if (!showButton) return null;

  const handleClick = async () => {
    const result = await promptInstall();
    if (result === 'ios' || result === 'unavailable') {
      setGuideOpen(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 text-[#5B6778] hover:text-[#3D8F00] font-semibold transition-colors ${className}`}
      >
        <Download className="w-3.5 h-3.5" />
        安装到主屏幕
      </button>

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1A222D]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="添加到主屏幕指引"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGuideOpen(false);
          }}
        >
          <div className="bg-white w-full max-w-sm rounded-3xl border-2 border-[#E8ECF2] shadow-2xl p-6 space-y-5 pop-in">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1A222D]">安装「砚池学堂」</h2>
                <p className="mt-1 text-xs font-medium text-[#5B6778]">离线可用 · 全屏护眼更专注</p>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="p-1.5 rounded-xl text-[#8A94A6] hover:text-[#1A222D] hover:bg-[#F7F9FB]"
                aria-label="关闭"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-[#364152]">
                <li className="flex items-center gap-3 rounded-2xl bg-[#F7F9FB] p-3.5">
                  <span className="w-6 h-6 rounded-full bg-[#1CB0F6] text-white text-xs font-bold flex items-center justify-center shrink-0">1</span>
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    点击浏览器底部的 <Share className="w-4 h-4 text-[#1899D6]" /> 分享按钮
                  </span>
                </li>
                <li className="flex items-center gap-3 rounded-2xl bg-[#F7F9FB] p-3.5">
                  <span className="w-6 h-6 rounded-full bg-[#58CC02] text-white text-xs font-bold flex items-center justify-center shrink-0">2</span>
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    下滑选择 <PlusSquare className="w-4 h-4 text-[#46A302]" />「添加到主屏幕」
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm text-[#364152]">
                <li className="flex items-center gap-3 rounded-2xl bg-[#F7F9FB] p-3.5">
                  <span className="w-6 h-6 rounded-full bg-[#1CB0F6] text-white text-xs font-bold flex items-center justify-center shrink-0">1</span>
                  <span>点击浏览器菜单栏（右上角「⋮」或地址栏安装图标）</span>
                </li>
                <li className="flex items-center gap-3 rounded-2xl bg-[#F7F9FB] p-3.5">
                  <span className="w-6 h-6 rounded-full bg-[#58CC02] text-white text-xs font-bold flex items-center justify-center shrink-0">2</span>
                  <span>选择「安装应用」或「添加到主屏幕」</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="w-full duo-btn-green py-2.5 text-sm"
            >
              知道了
            </button>
          </div>
        </div>
      )}
    </>
  );
}
