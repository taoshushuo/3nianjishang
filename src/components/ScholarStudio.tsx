import { useEffect } from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import { getUnlockedStudioIds, SCHOLAR_ITEMS } from '../data/scholarStudio';
import { UserProgress } from '../types';

interface ScholarStudioSceneProps {
  progress: UserProgress;
  compact?: boolean;
  onOpenCollection?: () => void;
}

export function ScholarStudioScene({
  progress,
  compact = false,
  onOpenCollection,
}: ScholarStudioSceneProps) {
  const unlockedIds = getUnlockedStudioIds(progress);
  const hidden = new Set(progress.hiddenStudioIds || []);
  const has = (id: string) => unlockedIds.includes(id) && !hidden.has(id);

  return (
    <div
      onClick={onOpenCollection}
      role={onOpenCollection ? 'button' : undefined}
      tabIndex={onOpenCollection ? 0 : undefined}
      onKeyDown={(e) => {
        if (onOpenCollection && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onOpenCollection();
        }
      }}
      className={`relative w-full flex-1 rounded-[20px] bg-[#F2F6FA] border-2 border-[#E3EAF2] border-b-4 overflow-hidden flex flex-col justify-between ${
        compact ? 'min-h-[220px] p-5 sm:p-6' : 'min-h-[260px] p-6'
      } ${onOpenCollection ? 'cursor-pointer hover:border-[#1CB0F6] transition-colors group' : ''}`}
    >
      <div className="flex items-center justify-between gap-2 z-10">
        <span className="text-sm font-bold text-[#1A222D] font-display tracking-wide">我的砚池书房</span>
        <span className="text-xs text-[#0B7BB8] font-bold tabular-nums group-hover:underline">
          已收藏 {unlockedIds.length} / {SCHOLAR_ITEMS.length} 件雅玩 →
        </span>
      </div>

      <svg
        viewBox="0 0 420 220"
        className="w-full h-auto max-h-[215px] mt-1"
        role="img"
        aria-label="古风书房与文房四宝陈设图"
      >
        {/* Warm studio wall */}
        <rect x="0" y="0" width="420" height="220" rx="10" fill="#F8FAFC" />

        {/* Moon window overlooking mountains & water */}
        <g>
          <circle cx="210" cy="86" r="64" fill="#E8F0FA" stroke="#CBD5E1" strokeWidth="2.5" />
          <clipPath id="moon-window-clip">
            <circle cx="210" cy="86" r="62" />
          </clipPath>
          <g clipPath="url(#moon-window-clip)">
            <circle cx="242" cy="54" r="14" fill="#FDE68A" opacity="0.85" />
            <path d="M142 126 Q180 86 218 112 Q248 82 280 116 L280 152 L142 152 Z" fill="#94A3B8" opacity="0.4" />
            <path d="M142 136 Q195 118 242 134 Q266 142 280 130 L280 152 L142 152 Z" fill="#1D4ED8" opacity="0.18" />
            {/* Bamboo outside window (unlockable) */}
            {has('studio:bamboo') && (
              <g stroke="#047857" strokeWidth="2" strokeLinecap="round">
                <line x1="168" y1="150" x2="174" y2="56" />
                <line x1="180" y1="150" x2="184" y2="74" />
                <path d="M174 74 Q190 66 196 72" fill="none" />
                <path d="M172 94 Q158 88 152 94" fill="none" />
                <path d="M184 98 Q198 92 204 98" fill="none" />
              </g>
            )}
          </g>
          {/* Window lattice */}
          <line x1="210" y1="24" x2="210" y2="148" stroke="#CBD5E1" strokeWidth="1" opacity="0.7" />
          <line x1="148" y1="86" x2="272" y2="86" stroke="#CBD5E1" strokeWidth="1" opacity="0.7" />
        </g>

        {/* Left Wall: Hanging Scroll (洞庭秋月卷) */}
        {has('studio:scroll') ? (
          <g transform="translate(26 24)">
            <rect x="0" y="6" width="54" height="84" rx="2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="-4" y="4" width="62" height="5" rx="2" fill="#92400E" />
            <rect x="-4" y="88" width="62" height="5" rx="2" fill="#92400E" />
            <circle cx="38" cy="24" r="7" fill="#FDE68A" />
            <path d="M4 68 Q22 44 34 58 Q44 48 50 64 L50 82 L4 82 Z" fill="#1D4ED8" opacity="0.22" />
            <text x="12" y="34" fontSize="9" fill="#526071" fontFamily="Noto Serif SC, serif">秋</text>
            <text x="12" y="46" fontSize="9" fill="#526071" fontFamily="Noto Serif SC, serif">月</text>
          </g>
        ) : (
          <rect x="26" y="30" width="54" height="80" rx="4" fill="none" stroke="#CBD5E1" strokeDasharray="4 4" />
        )}

        {/* Right Wall: Bookshelf (楠木藏书架) */}
        {has('studio:bookshelf') ? (
          <g transform="translate(324 30)">
            <rect x="0" y="0" width="74" height="104" rx="3" fill="#F1E7D8" stroke="#92400E" strokeWidth="1.6" />
            <line x1="2" y1="34" x2="72" y2="34" stroke="#92400E" strokeWidth="1.6" />
            <line x1="2" y1="68" x2="72" y2="68" stroke="#92400E" strokeWidth="1.6" />
            {/* Books */}
            <rect x="8" y="10" width="10" height="23" rx="1" fill="#1D4ED8" opacity="0.78" />
            <rect x="20" y="12" width="9" height="21" rx="1" fill="#047857" opacity="0.78" />
            <rect x="31" y="8" width="11" height="25" rx="1" fill="#B45309" opacity="0.75" />
            <rect x="46" y="44" width="10" height="23" rx="1" fill="#B91C1C" opacity="0.78" />
            <rect x="58" y="42" width="9" height="25" rx="1" fill="#1D4ED8" opacity="0.65" />
            <rect x="10" y="76" width="26" height="8" rx="1" fill="#526071" opacity="0.7" />
            <rect x="12" y="85" width="26" height="8" rx="1" fill="#047857" opacity="0.65" />
          </g>
        ) : (
          <rect x="328" y="34" width="66" height="96" rx="4" fill="none" stroke="#CBD5E1" strokeDasharray="4 4" />
        )}

        {/* Hanging Lantern (竹骨宫灯) */}
        {has('studio:lantern') && (
          <g transform="translate(110 8)">
            <line x1="16" y1="0" x2="16" y2="16" stroke="#92400E" strokeWidth="1.5" />
            <rect x="4" y="16" width="24" height="30" rx="8" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.5" />
            <circle cx="16" cy="31" r="6" fill="#F59E0B" opacity="0.45" />
            <line x1="16" y1="46" x2="16" y2="56" stroke="#B91C1C" strokeWidth="1.5" />
          </g>
        )}

        {/* Scholar Desk */}
        <rect x="24" y="148" width="372" height="16" rx="4" fill="#D6C2A5" stroke="#92400E" strokeWidth="1.5" />
        <rect x="44" y="164" width="16" height="52" fill="#C4AC8B" stroke="#92400E" strokeWidth="1.3" />
        <rect x="360" y="164" width="16" height="52" fill="#C4AC8B" stroke="#92400E" strokeWidth="1.3" />
        <rect x="60" y="164" width="300" height="12" fill="#E6D8C3" opacity="0.85" />

        {/* Desk Items */}
        {/* Rice Paper (宣城玉版纸) */}
        {has('studio:paper') && (
          <g transform="translate(152 137)">
            <rect x="0" y="0" width="96" height="14" rx="2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
            <line x1="16" y1="5" x2="80" y2="5" stroke="#CBD5E1" strokeWidth="1" />
            <line x1="22" y1="9" x2="72" y2="9" stroke="#CBD5E1" strokeWidth="1" />
          </g>
        )}

        {/* Inkstone (端溪青花砚) */}
        {has('studio:inkstone') && (
          <g transform="translate(262 134)">
            <rect x="0" y="2" width="34" height="14" rx="4" fill="#334155" stroke="#18202B" strokeWidth="1.2" />
            <ellipse cx="17" cy="9" rx="10" ry="4" fill="#0F172A" />
          </g>
        )}

        {/* Inkstick (徽州松烟墨) */}
        {has('studio:ink') && (
          <g transform="translate(274 128) rotate(-18)">
            <rect x="0" y="0" width="22" height="6" rx="1.5" fill="#18202B" />
            <line x1="5" y1="3" x2="17" y2="3" stroke="#F59E0B" strokeWidth="1" />
          </g>
        )}

        {/* Brush on Rack (湖州狼毫笔) */}
        {has('studio:brush') && (
          <g transform="translate(106 112)">
            <line x1="6" y1="36" x2="6" y2="6" stroke="#78350F" strokeWidth="2" />
            <line x1="34" y1="36" x2="34" y2="6" stroke="#78350F" strokeWidth="2" />
            <line x1="2" y1="8" x2="38" y2="8" stroke="#78350F" strokeWidth="2.2" />
            <line x1="15" y1="10" x2="15" y2="27" stroke="#B45309" strokeWidth="2.2" />
            <polygon points="15,32 13,26 17,26" fill="#18202B" />
            <line x1="25" y1="10" x2="25" y2="25" stroke="#92400E" strokeWidth="2" />
            <polygon points="25,30 23,24 27,24" fill="#18202B" />
          </g>
        )}

        {/* Red Seal (朱砂小闲章) */}
        {has('studio:seal') && (
          <g transform="translate(232 132)">
            <rect x="0" y="4" width="12" height="12" rx="2" fill="#B91C1C" />
            <circle cx="6" cy="3" r="3" fill="#D97706" />
          </g>
        )}

        {/* Orchid Pot (青瓷春兰) */}
        {has('studio:orchid') && (
          <g transform="translate(46 110)">
            <path d="M8 24 L28 24 L24 38 L12 38 Z" fill="#99F6E4" stroke="#047857" strokeWidth="1.3" />
            <path d="M18 24 Q10 10 4 14" fill="none" stroke="#047857" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M18 24 Q20 6 28 10" fill="none" stroke="#047857" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M18 24 Q26 14 34 18" fill="none" stroke="#047857" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="24" cy="11" r="2.2" fill="#1D4ED8" />
          </g>
        )}

        {/* Bronze Incense Burner (博山铜香炉) */}
        {has('studio:incense') && (
          <g transform="translate(310 120)">
            <ellipse cx="14" cy="24" rx="11" ry="5" fill="#B45309" />
            <path d="M6 22 Q14 8 22 22 Z" fill="#D97706" />
            <path d="M14 9 Q10 3 15 -2" fill="none" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
          </g>
        )}

        {/* Guqin (蕉叶古琴) */}
        {has('studio:guqin') && (
          <g transform="translate(128 182)">
            <rect x="0" y="0" width="164" height="14" rx="7" fill="#78350F" stroke="#451A03" strokeWidth="1.3" />
            <line x1="12" y1="5" x2="152" y2="5" stroke="#FDE68A" strokeWidth="0.9" opacity="0.8" />
            <line x1="12" y1="9" x2="152" y2="9" stroke="#FDE68A" strokeWidth="0.9" opacity="0.8" />
          </g>
        )}
      </svg>

      {unlockedIds.length === 0 && (
        <div className="mt-2 rounded-xl bg-white/85 px-3.5 py-2.5 text-center">
          <p className="text-xs font-semibold text-[#1A222D]">书案已备好，静候第一笔落纸</p>
          <p className="mt-0.5 text-[11px] text-[#5B6778]">
            完成第 1 次背诵或答题，即赠「湖州狼毫笔」装点书房
          </p>
        </div>
      )}
    </div>
  );
}

interface ScholarStudioModalProps {
  open: boolean;
  progress: UserProgress;
  onToggleHidden: (id: string) => void;
  onClose: () => void;
}

export function ScholarStudioModal({
  open,
  progress,
  onToggleHidden,
  onClose,
}: ScholarStudioModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const unlockedIds = getUnlockedStudioIds(progress);
  const hiddenSet = new Set(progress.hiddenStudioIds || []);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A222D]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="砚池书房与文房藏馆"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-4xl rounded-3xl border-2 border-[#E8ECF2] shadow-2xl flex flex-col max-h-[92vh]">
        <div className="px-6 sm:px-8 pt-6 pb-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFF6E0] text-[#D97706] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A222D]">
                砚池书房 · 文房四宝藏馆
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#667085] hover:text-[#1A222D] hover:bg-[#F3F5F8] rounded-xl transition-colors"
            aria-label="关闭文房藏馆"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 sm:px-8 pb-8 pt-2 overflow-y-auto space-y-7">
          <ScholarStudioScene progress={progress} />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SCHOLAR_ITEMS.map((item) => {
              const unlocked = unlockedIds.includes(item.id);
              const displayed = unlocked && !hiddenSet.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl p-5 flex flex-col justify-between transition-colors ${
                    unlocked
                      ? 'bg-[#FFFDF5] ring-2 ring-[#FF9600]/25'
                      : 'bg-[#F7F9FB]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#667085]">{item.group}</span>
                      {unlocked ? (
                        <span className="text-[#3D8F00] font-bold inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          已收藏
                        </span>
                      ) : (
                        <span className="text-[#8A94A6] inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          未解锁
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-[#1A222D]">{item.name}</h3>
                    <p className="mt-2 text-xs leading-[1.8] text-[#5B6778]">{item.story}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-2">
                    <span className="text-xs text-[#667085]">{item.conditionText}</span>
                    {unlocked && (
                      <button
                        type="button"
                        onClick={() => onToggleHidden(item.id)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-xl shrink-0 transition-colors ${
                          displayed
                            ? 'bg-[#ECF8E0] text-[#2E7D00] hover:bg-[#DCF3C5]'
                            : 'bg-[#EEF1F6] text-[#5B6778] hover:bg-[#E2E8F0]'
                        }`}
                      >
                        {displayed ? '陈设中' : '已收起'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
