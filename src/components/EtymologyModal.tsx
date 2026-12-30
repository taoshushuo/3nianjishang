import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  PenLine,
  Volume2,
  X,
} from 'lucide-react';
import {
  CHAR_ETYMOLOGY_LIST,
  CHAR_ETYMOLOGY_MAP,
  type CharEtymology,
  type EtymologyCategory,
  type ScriptGlyph,
} from '../data/charEtymology';
import { speakChinese } from '../utils/audio';

const CATEGORY_STYLE: Record<EtymologyCategory, string> = {
  象形: 'bg-[#FFF4E5] text-[#B45309]',
  指事: 'bg-[#EDF8FF] text-[#0B7BB8]',
  会意: 'bg-[#ECF8E0] text-[#2E7D00]',
  形声: 'bg-[#F3E8FF] text-[#7E22CE]',
};

function AncientScriptSvg({
  glyph,
  variant,
  label,
}: {
  glyph: ScriptGlyph;
  variant: 'oracle' | 'bronze';
  label: string;
}) {
  const strokeColor = variant === 'oracle' ? '#4A3728' : '#2C2218';
  const strokeWidth = variant === 'oracle' ? 3.4 : 5.4;
  const lineCap = variant === 'oracle' ? 'square' : 'round';
  const lineJoin = variant === 'oracle' ? 'miter' : 'round';

  return (
    <svg
      viewBox="0 0 100 100"
      className="w-full h-full"
      role="img"
      aria-label={label}
    >
      {glyph.paths.map((d, idx) => (
        <path
          key={idx}
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap={lineCap}
          strokeLinejoin={lineJoin}
        />
      ))}
      {glyph.circles?.map((c, idx) => (
        <circle
          key={`c:${idx}`}
          cx={c.cx}
          cy={c.cy}
          r={c.r}
          fill={c.fill ? strokeColor : 'none'}
          stroke={strokeColor}
          strokeWidth={c.fill ? 0 : strokeWidth}
        />
      ))}
    </svg>
  );
}

/**
 * 紧凑内联字源演变条（用于 StrokeOrderModal 等弹窗内同步展示）
 */
export function EtymologyStrip({
  item,
  onExpand,
}: {
  item: CharEtymology;
  onExpand?: () => void;
}) {
  return (
    <div className="rounded-2xl bg-[#FBF6EB] px-4 py-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#7A5220]">字源演变</span>
          <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${CATEGORY_STYLE[item.category]}`}>
            {item.category}
          </span>
        </div>
        {onExpand && (
          <button
            type="button"
            onClick={onExpand}
            className="text-[11px] font-bold text-[#9A631A] hover:underline"
          >
            放大查看 →
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {item.oracle ? (
          <div className="flex items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-[#F4EAD2] p-1.5 ring-1 ring-[#D9C7A3]">
              <AncientScriptSvg glyph={item.oracle} variant="oracle" label={`${item.char} 甲骨文`} />
            </div>
            <span className="text-[10px] font-bold text-[#7A5220]">甲骨文</span>
          </div>
        ) : null}

        {item.oracle && item.bronze && (
          <ArrowRight className="w-3.5 h-3.5 text-[#B99E72]" />
        )}

        {item.bronze ? (
          <div className="flex items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-[#ECE2CA] p-1.5 ring-1 ring-[#C9B691]">
              <AncientScriptSvg glyph={item.bronze} variant="bronze" label={`${item.char} 金文`} />
            </div>
            <span className="text-[10px] font-bold text-[#5C462A]">金文</span>
          </div>
        ) : null}

        {(item.oracle || item.bronze) && (
          <ArrowRight className="w-3.5 h-3.5 text-[#B99E72]" />
        )}

        <div className="flex items-center gap-2">
          <div className="tianzige w-12 h-12 rounded-xl border border-[#B91C1C]/35 flex items-center justify-center font-display text-2xl font-bold text-[#1A222D]">
            {item.char}
          </div>
          <span className="text-[10px] font-bold text-[#5B6778]">楷书</span>
        </div>
      </div>

      <p className="text-[13px] leading-[1.7] text-[#4A3B28]">{item.origin}</p>
    </div>
  );
}

interface EtymologyModalProps {
  open: boolean;
  initialChar?: string;
  speechRate?: 0.7 | 0.85 | 1.0;
  onClose: () => void;
  onOpenStrokeOrder?: (char: string, pinyin: string) => void;
}

export default function EtymologyModal({
  open,
  initialChar,
  speechRate = 0.85,
  onClose,
  onOpenStrokeOrder,
}: EtymologyModalProps) {
  const [activeChar, setActiveChar] = useState<string>(
    initialChar && CHAR_ETYMOLOGY_MAP[initialChar] ? initialChar : CHAR_ETYMOLOGY_LIST[0].char
  );
  const [catFilter, setCatFilter] = useState<'全部' | EtymologyCategory>('全部');

  useEffect(() => {
    if (!open) return;
    if (initialChar && CHAR_ETYMOLOGY_MAP[initialChar]) {
      setActiveChar(initialChar);
      setCatFilter('全部');
    }
  }, [open, initialChar]);

  const filteredList =
    catFilter === '全部'
      ? CHAR_ETYMOLOGY_LIST
      : CHAR_ETYMOLOGY_LIST.filter((c) => c.category === catFilter);

  const currentIdx = Math.max(
    0,
    filteredList.findIndex((c) => c.char === activeChar)
  );
  const item = CHAR_ETYMOLOGY_MAP[activeChar] || filteredList[0] || CHAR_ETYMOLOGY_LIST[0];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        const prevIdx = (currentIdx - 1 + filteredList.length) % filteredList.length;
        setActiveChar(filteredList[prevIdx].char);
      } else if (e.key === 'ArrowRight') {
        const nextIdx = (currentIdx + 1) % filteredList.length;
        setActiveChar(filteredList[nextIdx].char);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, currentIdx, filteredList, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const goPrev = () => {
    const prevIdx = (currentIdx - 1 + filteredList.length) % filteredList.length;
    setActiveChar(filteredList[prevIdx].char);
  };

  const goNext = () => {
    const nextIdx = (currentIdx + 1) % filteredList.length;
    setActiveChar(filteredList[nextIdx].char);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#1A222D]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${item.char} 甲骨文与金文字源演变`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-3xl rounded-3xl border-2 border-[#E8ECF2] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden pop-in">
        {/* Header */}
        <div className="px-6 py-4 bg-[#FBF6EB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="font-display text-xl font-bold text-[#3D2C1B] truncate">
              甲骨文 · 金文字源演变
            </h2>
            <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold shrink-0 ${CATEGORY_STYLE[item.category]}`}>
              {item.category}字
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => speakChinese(`${item.char}。${item.sampleWord}。${item.origin}`, speechRate)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#0B7BB8] bg-[#EDF8FF] hover:bg-[#DCF2FF] inline-flex items-center gap-1 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" />
              朗读讲解
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[#6E5636] hover:text-[#3D2C1B] hover:bg-white transition-colors"
              aria-label="关闭字源弹窗"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-7 overflow-y-auto space-y-6">
          {/* Category filter & char selector rail */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#F3F0E8] rounded-xl">
                {(['全部', '象形', '指事', '会意', '形声'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCatFilter(cat);
                      const nextList =
                        cat === '全部'
                          ? CHAR_ETYMOLOGY_LIST
                          : CHAR_ETYMOLOGY_LIST.filter((c) => c.category === cat);
                      if (nextList.length > 0 && !nextList.some((c) => c.char === activeChar)) {
                        setActiveChar(nextList[0].char);
                      }
                    }}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                      catFilter === cat
                        ? 'bg-white text-[#3D2C1B] shadow-sm'
                        : 'text-[#7A6648] hover:text-[#3D2C1B]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <span className="text-xs font-medium text-[#7A6648] tabular-nums">
                {currentIdx + 1} / {filteredList.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {filteredList.map((c) => {
                const active = c.char === item.char;
                return (
                  <button
                    key={c.char}
                    type="button"
                    onClick={() => setActiveChar(c.char)}
                    className={`w-10 h-10 rounded-xl font-display text-lg font-bold border-2 shrink-0 transition-all ${
                      active
                        ? 'bg-[#FFF4E5] border-[#FF9600] text-[#9A5B00]'
                        : 'bg-white border-[#ECE6DA] text-[#3D2C1B] hover:border-[#D9B675]'
                    }`}
                  >
                    {c.char}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-stage evolution showcase: 甲骨文 → 金文 → 楷书 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
            {/* Stage 1: Oracle Bone Script */}
            <div className="rounded-2xl bg-[#F8F1E1] p-4 flex flex-col items-center text-center ring-1 ring-[#E2D2B1]">
              <div className="text-xs font-bold text-[#7A5220]">甲骨文</div>
              <div className="text-[11px] text-[#9D7B4E] mt-0.5">商代 · 约前 1300 年</div>
              <div className="mt-3 w-32 h-32 rounded-2xl bg-[#FCF8EE] p-3 flex items-center justify-center ring-1 ring-[#E6D9BE]">
                {item.oracle ? (
                  <AncientScriptSvg
                    glyph={item.oracle}
                    variant="oracle"
                    label={`${item.char} 商代甲骨文`}
                  />
                ) : (
                  <p className="text-xs leading-relaxed text-[#9D7B4E] px-1">
                    {item.oracleNote || '商代暂未见此合体字'}
                  </p>
                )}
              </div>
              <span className="mt-2.5 text-[11px] font-medium text-[#7A5220]">
                {item.oracle ? '刀刻龟甲兽骨 · 线条瘦挺' : '后起合体字'}
              </span>
            </div>

            {/* Stage 2: Bronze Script */}
            <div className="rounded-2xl bg-[#EFE8D8] p-4 flex flex-col items-center text-center ring-1 ring-[#D4C3A0]">
              <div className="text-xs font-bold text-[#5C462A]">金文</div>
              <div className="text-[11px] text-[#836C4B] mt-0.5">西周 · 约前 1000 年</div>
              <div className="mt-3 w-32 h-32 rounded-2xl bg-[#F7F2E7] p-3 flex items-center justify-center ring-1 ring-[#DDD0B5]">
                {item.bronze ? (
                  <AncientScriptSvg
                    glyph={item.bronze}
                    variant="bronze"
                    label={`${item.char} 西周金文`}
                  />
                ) : (
                  <p className="text-xs leading-relaxed text-[#836C4B] px-1">
                    {item.bronzeNote || '战国至秦汉定型'}
                  </p>
                )}
              </div>
              <span className="mt-2.5 text-[11px] font-medium text-[#5C462A]">
                {item.bronze ? '铸刻青铜礼器 · 笔势圆润' : '战国秦汉定型'}
              </span>
            </div>

            {/* Stage 3: Modern Regular Script */}
            <div className="rounded-2xl bg-[#F7F9FB] p-4 flex flex-col items-center text-center ring-1 ring-[#E2E8F0]">
              <div className="text-xs font-bold text-[#1A222D]">现代楷书</div>
              <div className="text-[11px] font-mono font-bold text-[#0B7BB8] mt-0.5">
                {item.pinyin}
              </div>
              <div className="tianzige mt-3 w-32 h-32 rounded-2xl border-2 border-[#B91C1C]/35 flex items-center justify-center font-display text-7xl font-bold text-[#1A222D]">
                {item.char}
              </div>
              <span className="mt-2.5 text-[11px] font-medium text-[#5B6778]">
                {item.sampleWord}
              </span>
            </div>
          </div>

          {/* 构字部件拆解 (for compound ideographs / phono-semantic chars) */}
          {item.parts && item.parts.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#F7F9FB] px-4 py-3">
              <span className="text-xs font-bold text-[#667085] mr-1">构字部件</span>
              {item.parts.map((part, idx) => (
                <div key={part.radical} className="inline-flex items-center gap-1.5">
                  {idx > 0 && <span className="text-[#94A3B8] font-bold">+</span>}
                  <span className="px-2.5 py-1 rounded-xl bg-white text-xs font-bold text-[#1A222D] ring-1 ring-[#E2E8F0]">
                    {part.radical}
                    <span className="ml-1.5 font-medium text-[#5B6778]">{part.role}</span>
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* 造字理据与演变 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#FFF9ED] p-4 space-y-1.5">
              <div className="text-xs font-bold text-[#B45309]">造字理据</div>
              <p className="text-[14px] leading-[1.8] text-[#3D2C1B]">{item.origin}</p>
            </div>
            <div className="rounded-2xl bg-[#EDF8FF] p-4 space-y-1.5">
              <div className="text-xs font-bold text-[#0B7BB8]">演变亮点</div>
              <p className="text-[14px] leading-[1.8] text-[#1E3A5F]">{item.evolutionNote}</p>
            </div>
          </div>

          {/* Bottom actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                className="duo-btn-white px-3.5 py-2 text-xs inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                上一个字
              </button>
              <button
                type="button"
                onClick={goNext}
                className="duo-btn-white px-3.5 py-2 text-xs inline-flex items-center gap-1"
              >
                下一个字
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {onOpenStrokeOrder && (
              <button
                type="button"
                onClick={() => onOpenStrokeOrder(item.char, item.pinyin)}
                className="duo-btn-green px-4 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <PenLine className="w-3.5 h-3.5" />
                查看「{item.char}」笔顺动画
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
