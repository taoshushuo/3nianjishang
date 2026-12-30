import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { CATEGORY_LABELS, MistakeRecord } from '../types';

export interface PrintableWordItem {
  word: string;
  pinyin?: string;
}

interface PrintSheetModalProps {
  open: boolean;
  mode: 'dictation' | 'mistakes';
  title: string;
  words?: PrintableWordItem[];
  mistakes?: MistakeRecord[];
  onClose: () => void;
}

export default function PrintSheetModal({
  open,
  mode,
  title,
  words = [],
  mistakes = [],
  onClose,
}: PrintSheetModalProps) {
  const [showAnswers, setShowAnswers] = useState(false);
  const [showPinyin, setShowPinyin] = useState(true);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add('printing-sheet');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('printing-sheet');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const todayText = new Date().toLocaleDateString('zh-CN');

  const handlePrint = () => {
    window.print();
  };

  return createPortal(
    <div
      className="print-sheet-root fixed inset-0 z-50 bg-[#1A222D]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-4xl rounded-3xl border-2 border-[#E8ECF2] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden print:max-h-none print:shadow-none print:border-0 print:rounded-none pop-in">
        {/* Toolbar (hidden on print) */}
        <div className="no-print px-6 py-4 bg-[#F7F9FB] flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#1A222D]">A4 纸质练习单预览</h2>
          <div className="flex flex-wrap items-center gap-3.5">
            {mode === 'dictation' && (
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6778] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPinyin}
                  onChange={(e) => setShowPinyin(e.target.checked)}
                  className="rounded accent-[#58CC02]"
                />
                显示拼音
              </label>
            )}
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6778] cursor-pointer">
              <input
                type="checkbox"
                checked={showAnswers}
                onChange={(e) => setShowAnswers(e.target.checked)}
                className="rounded accent-[#58CC02]"
              />
              附带参考答案
            </label>
            <button
              type="button"
              onClick={handlePrint}
              className="duo-btn-blue px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              立即打印 / 存为 PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#5B6778] hover:text-[#1A222D] hover:bg-white rounded-xl transition-colors"
              aria-label="关闭打印预览"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet Content */}
        <div className="p-6 sm:p-10 overflow-y-auto print:overflow-visible print:p-0 space-y-6">
          <header className="border-b-2 border-[#1A222D] pb-4 text-center">
            <h1 className="font-display text-2xl font-bold text-[#1A222D]">{title}</h1>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-8 gap-y-1 text-xs text-[#5B6778]">
              <span>姓名：____________</span>
              <span>班级：三年级____班</span>
              <span>日期：{todayText}</span>
              <span>得分：______ / 100</span>
            </div>
          </header>

          {mode === 'dictation' && (
            <div className="space-y-6">
              <p className="text-xs text-[#5B6778]">
                共 {words.length} 词，请将词语工整写在田字格中。
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-6">
                {words.map((item, idx) => (
                  <div key={`${item.word}:${idx}`} className="break-inside-avoid">
                    <div className="flex items-baseline gap-1.5 mb-1.5">
                      <span className="font-mono text-xs text-[#667085]">{idx + 1}.</span>
                      <span className="font-mono text-sm font-medium text-[#1A222D]">
                        {showPinyin && item.pinyin ? item.pinyin : '听写词语'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {item.word.split('').map((_, cIdx) => (
                        <div
                          key={cIdx}
                          className="tianzige w-11 h-11 border border-[#1A222D]/50 rounded-[2px] flex items-center justify-center font-display text-xl text-[#1A222D]/25"
                        >
                          {showAnswers ? item.word[cIdx] : ''}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {showAnswers && (
                <section className="pt-5 border-t border-dashed border-[#CBD5E1] break-inside-avoid">
                  <h2 className="text-xs font-bold text-[#1A222D] mb-2">参考答案（家长核对用）</h2>
                  <p className="text-xs leading-7 text-[#5B6778]">
                    {words.map((w, i) => `${i + 1}.${w.word}`).join('　')}
                  </p>
                </section>
              )}
            </div>
          )}

          {mode === 'mistakes' && (
            <div className="space-y-5">
              <p className="text-xs text-[#5B6778]">
                共 {mistakes.length} 题，请独立完成。
              </p>
              <ol className="space-y-4">
                {mistakes.map((m, idx) => (
                  <li
                    key={m.questionId}
                    className="border-b border-[#ECEFF3] pb-3.5 break-inside-avoid"
                  >
                    <div className="text-sm font-medium text-[#1A222D]">
                      <span className="font-mono mr-1.5">{idx + 1}.</span>
                      <span className="text-xs text-[#667085] mr-1.5">[{CATEGORY_LABELS[m.category]}]</span>
                      {m.prompt}
                      {m.context && <span className="ml-2 font-display font-bold">{m.context}</span>}
                      {m.pinyinHint && <span className="ml-2 font-mono font-semibold">{m.pinyinHint}</span>}
                    </div>
                    {m.type === 'choice' && m.options && m.options.length > 0 ? (
                      <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 pl-5 text-xs text-[#1A222D]">
                        {m.options.map((opt, oIdx) => (
                          <div key={opt}>
                            {['A', 'B', 'C', 'D'][oIdx]}. {opt}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-2.5 pl-5 flex items-center gap-1.5">
                        {m.answer.split('').map((_, cIdx) => (
                          <div
                            key={cIdx}
                            className="tianzige w-10 h-10 border border-[#1A222D]/50 rounded-[2px]"
                          />
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ol>

              {showAnswers && (
                <section className="pt-5 border-t border-dashed border-[#CBD5E1] print:border-t-0 print:pt-0 print:break-before-page break-inside-avoid">
                  <h2 className="text-sm font-bold text-[#1A222D] mb-3">参考答案与解析（家长核对用）</h2>
                  <ol className="space-y-1 text-xs text-[#5B6778]">
                    {mistakes.map((m, idx) => (
                      <li key={`ans:${m.questionId}`}>
                        <span className="font-mono font-semibold text-[#1A222D]">{idx + 1}. {m.answer}</span>
                        <span className="ml-2">{m.explanation}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
