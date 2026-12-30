import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BarChart3, Calendar, Download, Printer, ShieldAlert, Upload, X } from 'lucide-react';
import { CATEGORY_LABELS, KnowledgeCategory, MistakeRecord, PracticeMode, UserProgress } from '../types';
import { buildPracticeSession } from '../data/questionBank';
import { exportProgressJson, getDateKey, getStudyDayStreak, getTodayKey, parseImportedProgress } from '../utils/storage';
import EmptyState from './EmptyState';
import PrintSheetModal from './PrintSheetModal';

interface ParentReportModalProps {
  open: boolean;
  progress: UserProgress;
  onClose: () => void;
  onStartPractice: (mode: PracticeMode) => void;
  onOpenMistakes: () => void;
  onImportProgress: (next: UserProgress) => void;
}

const SHORT_LABELS: Record<KnowledgeCategory, string> = {
  poetry: '古诗文',
  excerpts: '课文片段',
  polyphonic: '多音字',
  lookalike: '形近字',
  idioms: '四字词',
  sentences: '句子标点',
  reading: '阅读口语',
  spelling: '拼音写词',
};

const CAT_ORDER: KnowledgeCategory[] = [
  'poetry',
  'excerpts',
  'polyphonic',
  'lookalike',
  'idioms',
  'sentences',
  'reading',
  'spelling',
];

export default function ParentReportModal({
  open,
  progress,
  onClose,
  onStartPractice,
  onOpenMistakes,
  onImportProgress,
}: ParentReportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupMsg, setBackupMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [selectedPrintCats, setSelectedPrintCats] = useState<KnowledgeCategory[]>([]);
  const [printTargetCount, setPrintTargetCount] = useState<10 | 15 | 20>(15);
  const [fillWithBank, setFillWithBank] = useState(true);
  const [printSheetOpen, setPrintSheetOpen] = useState(false);

  const stats = useMemo(() => {
    return CAT_ORDER.map((cat) => {
      const correct = progress.categoryCorrectCounts[cat] || 0;
      const total = Math.max(correct, progress.categoryTotalCounts?.[cat] || 0);
      const mistakeCount = progress.mistakes.filter((m) => m.category === cat).length;
      const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
      const radarScore = total === 0 ? 12 : Math.max(18, accuracy);
      return {
        cat,
        label: CATEGORY_LABELS[cat],
        short: SHORT_LABELS[cat],
        correct,
        total,
        mistakeCount,
        accuracy,
        radarScore,
      };
    });
  }, [progress]);

  const weakSpots = useMemo(() => {
    return [...stats]
      .sort((a, b) => {
        if (b.mistakeCount !== a.mistakeCount) return b.mistakeCount - a.mistakeCount;
        const scoreA = a.total === 0 ? -1 : a.accuracy;
        const scoreB = b.total === 0 ? -1 : b.accuracy;
        return scoreA - scoreB;
      })
      .slice(0, 2);
  }, [stats]);

  const last14Days = useMemo(() => {
    const activeSet = new Set(progress.studyDates || []);
    const arr: { key: string; dayNum: number; active: boolean; isToday: boolean }[] = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = getDateKey(d);
      arr.push({ key, dayNum: d.getDate(), active: activeSet.has(key), isToday: i === 0 });
    }
    return arr;
  }, [progress.studyDates]);

  useEffect(() => {
    if (!open) return;
    const mistakeCats = CAT_ORDER.filter((cat) => progress.mistakes.some((m) => m.category === cat));
    if (mistakeCats.length > 0) {
      setSelectedPrintCats(mistakeCats);
    } else {
      setSelectedPrintCats(weakSpots.map((w) => w.cat));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const customPrintableItems = useMemo<MistakeRecord[]>(() => {
    const activeCats = selectedPrintCats.length > 0 ? selectedPrintCats : CAT_ORDER;
    const pickedMistakes = progress.mistakes
      .filter((m) => activeCats.includes(m.category))
      .sort((a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt);

    if (!fillWithBank || pickedMistakes.length >= printTargetCount) {
      return pickedMistakes.slice(0, printTargetCount);
    }

    const usedIds = new Set(pickedMistakes.map((m) => m.questionId));
    const supplement: MistakeRecord[] = [];
    const perCat = Math.max(2, Math.ceil((printTargetCount - pickedMistakes.length) / activeCats.length));

    for (const cat of activeCats) {
      const qs = buildPracticeSession(cat, perCat);
      for (const q of qs) {
        if (usedIds.has(q.id)) continue;
        usedIds.add(q.id);
        supplement.push({
          questionId: q.id,
          category: q.category,
          prompt: q.prompt,
          context: q.context,
          type: q.type,
          options: q.options,
          answer: q.answer,
          pinyinHint: q.pinyinHint,
          hint: q.hint,
          explanation: q.explanation,
          wrongAnswer: '',
          wrongCount: 0,
          lastWrongAt: 0,
        });
        if (pickedMistakes.length + supplement.length >= printTargetCount) break;
      }
      if (pickedMistakes.length + supplement.length >= printTargetCount) break;
    }

    return [...pickedMistakes, ...supplement];
  }, [progress.mistakes, selectedPrintCats, fillWithBank, printTargetCount]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !printSheetOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, printSheetOpen, onClose]);

  if (!open) return null;

  const hasAnyAnswers = progress.totalAnswered > 0;
  const dayStreak = getStudyDayStreak(progress.studyDates);
  const cx = 140;
  const cy = 140;
  const maxR = 96;

  const getPoint = (axisIdx: number, pct: number) => {
    const angle = (Math.PI * 2 * axisIdx) / CAT_ORDER.length - Math.PI / 2;
    const r = (maxR * pct) / 100;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const dataPolygon = stats
    .map((s, i) => {
      const p = getPoint(i, s.radarScore);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A222D]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="家长学情诊断报告"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden pop-in">
        {/* Clean Header without harsh divider */}
        <div className="px-6 sm:px-8 py-5 bg-[#F7F9FB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F0FBE5] text-[#46A302] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#1A222D]">家长视角 · 学情诊断与备份</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#5B6778] hover:text-[#1A222D] hover:bg-white rounded-xl transition-colors"
            aria-label="关闭诊断报告"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto space-y-8">
          {!hasAnyAnswers ? (
            <div className="rounded-3xl bg-[#F7F9FB] p-6 sm:p-8">
              <EmptyState
                variant="report_empty"
                title="还没有答题诊断数据"
                description="完成任意 10 道闯关练习或一场模拟小测后，这里会自动生成八大板块能力雷达图、正确率明细与考前补弱清单。如果你在其他设备有备份，也可以直接在下方导入恢复。"
                actionLabel="立即开始闯关摸底"
                onAction={() => {
                  onClose();
                  onStartPractice('hub');
                }}
              />
            </div>
          ) : (
            <>
              {/* Top Radar + Weak spot recommendations */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
                <div className="lg:col-span-5 flex flex-col items-center">
                  <svg viewBox="0 0 280 280" className="w-64 h-64 sm:w-72 sm:h-72" aria-label="八大模块掌握度雷达图">
                    {[25, 50, 75, 100].map((level) => {
                      const pts = CAT_ORDER.map((_, i) => {
                        const p = getPoint(i, level);
                        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                      }).join(' ');
                      return (
                        <polygon
                          key={level}
                          points={pts}
                          fill="none"
                          stroke="#E5E9F0"
                          strokeWidth="1.2"
                        />
                      );
                    })}
                    {CAT_ORDER.map((cat, i) => {
                      const end = getPoint(i, 100);
                      const lbl = getPoint(i, 122);
                      return (
                        <g key={cat}>
                          <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#E5E9F0" strokeWidth="1" />
                          <text
                            x={lbl.x}
                            y={lbl.y}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fontSize="11.5"
                            fontWeight="600"
                            fill="#5B6778"
                          >
                            {SHORT_LABELS[cat]}
                          </text>
                        </g>
                      );
                    })}
                    <polygon
                      points={dataPolygon}
                      fill="rgba(88, 204, 2, 0.18)"
                      stroke="#58CC02"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {stats.map((s, i) => {
                      const p = getPoint(i, s.radarScore);
                      return <circle key={s.cat} cx={p.x} cy={p.y} r="4" fill="#46A302" />;
                    })}
                  </svg>
                </div>

                <div className="lg:col-span-7 space-y-5">
                  <div className="rounded-3xl bg-[#FFF9EB] p-5 space-y-3.5">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#9A5B00]">
                      <ShieldAlert className="w-4 h-4 text-[#FF9600]" />
                      <span>考前重点补弱建议</span>
                    </div>
                    <div className="space-y-3">
                      {weakSpots.map((w) => (
                        <div
                          key={w.cat}
                          className="bg-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs"
                        >
                          <div className="min-w-0">
                            <div className="text-[15px] font-bold text-[#1A222D]">{w.label}</div>
                            <div className="text-xs text-[#5B6778] mt-1 tabular-nums">
                              {w.total === 0
                                ? '尚未练习过该板块，建议先做 10 题摸底'
                                : `正确率 ${w.accuracy}%（${w.correct}/${w.total}）· 待消灭错题 ${w.mistakeCount} 道`}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onStartPractice(w.cat as PracticeMode);
                            }}
                            className="duo-btn-green px-4 py-2 text-xs inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            专项补弱
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 8-Module Breakdown (Borderless tonal rows) */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-[#1A222D]">八大模块明细数据</h3>
                  {progress.mistakes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMistakes();
                      }}
                      className="text-xs font-bold text-[#DC2626] hover:underline"
                    >
                      查看全部 {progress.mistakes.length} 道错题 →
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {stats.map((s) => (
                    <div
                      key={s.cat}
                      className="rounded-2xl bg-[#F7F9FB] px-4 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#1A222D]">{s.label}</div>
                        <div className="mt-1 text-xs text-[#5B6778] tabular-nums flex flex-wrap gap-x-3">
                          <span>{s.total > 0 ? `答对 ${s.correct}/${s.total}` : '暂未练习'}</span>
                          {s.mistakeCount > 0 && (
                            <span className="text-[#DC2626] font-bold">错题 {s.mistakeCount}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            s.total === 0
                              ? 'text-[#8A94A6]'
                              : s.accuracy >= 85
                              ? 'text-[#46A302]'
                              : s.accuracy >= 65
                              ? 'text-[#1899D6]'
                              : 'text-[#DC2626]'
                          }`}
                        >
                          {s.total > 0 ? `${s.accuracy}%` : '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onStartPractice(s.cat as PracticeMode);
                          }}
                          className="text-xs font-bold text-[#1899D6] hover:underline whitespace-nowrap"
                        >
                          去练习
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 14-day study calendar */}
          <div className="rounded-3xl bg-[#F7F9FB] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1A222D]">
                <Calendar className="w-4 h-4 text-[#46A302]" />
                <span>近 14 天学习打卡日历</span>
              </div>
              <span className="text-xs font-bold text-[#46A302] tabular-nums">
                连续坚持 {dayStreak} 天
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {last14Days.map((d) => (
                <div
                  key={d.key}
                  className={`h-10 rounded-xl flex flex-col items-center justify-center text-xs font-mono tabular-nums font-bold ${
                    d.active
                      ? 'bg-[#58CC02] text-white'
                      : d.isToday
                      ? 'bg-[#EFF9FF] text-[#0E7EB3] ring-2 ring-[#1CB0F6]/50'
                      : 'bg-white text-[#8A94A6]'
                  }`}
                  title={d.key}
                >
                  <span>{d.dayNum}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Weak-Point Printable A4 Worksheet Builder */}
          <div className="rounded-3xl bg-[#F4FBE9] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1A222D]">
                <Printer className="w-4 h-4 text-[#46A302]" />
                <span>生成 A4 专项错题卷</span>
              </div>
              <div className="flex items-center gap-1 p-1 bg-white rounded-2xl">
                {([10, 15, 20] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setPrintTargetCount(cnt)}
                    className={`px-3 py-1 text-xs font-bold rounded-xl transition-colors ${
                      printTargetCount === cnt ? 'bg-[#58CC02] text-white' : 'text-[#5B6778]'
                    }`}
                  >
                    {cnt} 题
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {stats.map((s) => {
                const checked = selectedPrintCats.includes(s.cat);
                return (
                  <button
                    key={s.cat}
                    type="button"
                    onClick={() =>
                      setSelectedPrintCats((prev) =>
                        prev.includes(s.cat) ? prev.filter((x) => x !== s.cat) : [...prev, s.cat]
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors tabular-nums ${
                      checked
                        ? 'bg-[#58CC02] text-white'
                        : 'bg-white text-[#5B6778] hover:bg-[#EAF6DC]'
                    }`}
                  >
                    {s.short}
                    {s.mistakeCount > 0 ? ` (${s.mistakeCount}错)` : ''}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#364152] cursor-pointer">
                <input
                  type="checkbox"
                  checked={fillWithBank}
                  onChange={(e) => setFillWithBank(e.target.checked)}
                  className="rounded accent-[#58CC02]"
                />
                错题不足时自动用同板块真题补足
              </label>
              <button
                type="button"
                disabled={selectedPrintCats.length === 0 || customPrintableItems.length === 0}
                onClick={() => setPrintSheetOpen(true)}
                className="duo-btn-green px-5 py-2.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45"
              >
                <Printer className="w-3.5 h-3.5" />
                预览打印（{customPrintableItems.length} 题）
              </button>
            </div>
          </div>

          {/* Local JSON Backup & Restore */}
          <div className="rounded-3xl bg-[#EFF9FF] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#1A222D]">本地进度备份与迁移</h3>
              {backupMsg && (
                <p className={`mt-2 text-xs font-bold ${backupMsg.ok ? 'text-[#3E8E00]' : 'text-[#DC2626]'}`}>
                  {backupMsg.text}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const json = exportProgressJson(progress);
                  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `砚池学堂备份-${getTodayKey()}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  setBackupMsg({ ok: true, text: '已导出学习进度备份文件，请妥善保存。' });
                }}
                className="duo-btn-blue px-4 py-2.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                导出进度备份
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="duo-btn-white px-4 py-2.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                导入恢复进度
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const parsed = parseImportedProgress(String(reader.result || ''));
                    if (!parsed) {
                      setBackupMsg({ ok: false, text: '文件格式不正确，请选择从砚池学堂导出的 .json 备份文件。' });
                    } else {
                      onImportProgress(parsed);
                      setBackupMsg({ ok: true, text: '进度已成功恢复！积分、错题本和书房藏品均已更新。' });
                    }
                  };
                  reader.readAsText(file);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        </div>
      </div>
      <PrintSheetModal
        open={printSheetOpen}
        mode="mistakes"
        title={`三年级上册语文 · 专项巩固卷（${customPrintableItems.length}题）`}
        mistakes={customPrintableItems}
        onClose={() => setPrintSheetOpen(false)}
      />
    </div>
  );
}
