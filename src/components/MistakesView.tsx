import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Play, Printer, Trash2, Zap } from 'lucide-react';
import { CATEGORY_LABELS, KnowledgeCategory, MistakeRecord, PracticeMode, QuestionItem } from '../types';
import ConfirmDialog from './ConfirmDialog';
import PrintSheetModal from './PrintSheetModal';
import EmptyState from './EmptyState';
import MilestoneBurst from './MilestoneBurst';

interface MistakesViewProps {
  mistakes: MistakeRecord[];
  onRetryMistakes: (items: QuestionItem[]) => void;
  onStartMistakeSprintExam: (items: MistakeRecord[]) => void;
  onStartPractice?: (mode: PracticeMode) => void;
  onRemoveMistake: (questionId: string) => void;
  onClearAll: () => void;
}

type SortMode = 'recent' | 'frequent' | 'due';

function getReviewHint(item: MistakeRecord): { text: string; urgent: boolean } {
  const ageHours = (Date.now() - item.lastWrongAt) / (1000 * 60 * 60);
  if (item.wrongCount >= 2) {
    return { text: `高频易错 · 错 ${item.wrongCount} 次`, urgent: true };
  }
  if (ageHours >= 24) {
    return { text: `已隔 ${Math.floor(ageHours / 24)} 天 · 建议复盘`, urgent: true };
  }
  return { text: '今日新错 · 趁热巩固', urgent: false };
}

export default function MistakesView({
  mistakes,
  onRetryMistakes,
  onStartMistakeSprintExam,
  onStartPractice,
  onRemoveMistake,
  onClearAll,
}: MistakesViewProps) {
  const [filter, setFilter] = useState<'all' | KnowledgeCategory>('all');
  const [sortMode, setSortMode] = useState<SortMode>('frequent');
  const [confirmClear, setConfirmClear] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const prevCountRef = useRef(mistakes.length);

  useEffect(() => {
    if (prevCountRef.current > 0 && mistakes.length === 0) {
      setBurstKey(Date.now());
    }
    prevCountRef.current = mistakes.length;
  }, [mistakes.length]);

  const filtered = useMemo(() => {
    const base = filter === 'all' ? [...mistakes] : mistakes.filter((m) => m.category === filter);
    if (sortMode === 'frequent') {
      base.sort((a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt);
    } else if (sortMode === 'due') {
      base.sort((a, b) => a.lastWrongAt - b.lastWrongAt);
    } else {
      base.sort((a, b) => b.lastWrongAt - a.lastWrongAt);
    }
    return base;
  }, [mistakes, filter, sortMode]);

  const startRetry = () => {
    const items: QuestionItem[] = filtered.map((m) => ({
      id: m.questionId,
      category: m.category,
      type: m.type,
      prompt: m.prompt,
      context: m.context,
      options: m.options,
      answer: m.answer,
      pinyinHint: m.pinyinHint,
      hint: m.hint,
      explanation: m.explanation,
    }));
    onRetryMistakes(items);
  };

  const oneStepLeftCount = mistakes.filter((m) => (m.consecutiveCorrect || 0) === 1).length;

  return (
    <div className="space-y-8 pop-in">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-[#46A302]">双连对巩固机制</p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-[34px] font-bold text-[#1A222D] tracking-tight">
            错题本
          </h1>
          {oneStepLeftCount > 0 && (
            <p className="mt-2 text-sm font-medium text-[#46A302] tabular-nums">
              当前有 {oneStepLeftCount} 题再答对 1 次即可彻底移出
            </p>
          )}
        </div>

        {mistakes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={startRetry}
              disabled={filtered.length === 0}
              className="duo-btn-green px-5 py-2.5 text-sm inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45"
            >
              <Play className="w-4 h-4 fill-current" />
              重练 {filtered.length} 题
            </button>
            <button
              type="button"
              onClick={() => onStartMistakeSprintExam(filtered)}
              disabled={filtered.length === 0}
              className="duo-btn-amber px-4 py-2.5 text-sm inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45"
            >
              <Zap className="w-4 h-4" />
              生成错题冲刺卷
            </button>
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              disabled={filtered.length === 0}
              className="duo-btn-white px-4 py-2.5 text-sm inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45"
            >
              <Printer className="w-4 h-4 text-[#5B6778]" />
              打印 A4 错题卷
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-3.5 py-2.5 text-sm font-bold text-[#DC2626] bg-[#FFF0F0] hover:bg-[#FFE4E4] rounded-2xl whitespace-nowrap transition-colors"
            >
              清空
            </button>
          </div>
        )}
      </div>

      {/* Filters & Sort */}
      {mistakes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-colors ${
                filter === 'all'
                  ? 'bg-[#58CC02] text-white'
                  : 'bg-white border-2 border-[#E5E9F0] text-[#5B6778] hover:border-[#CBD5E1]'
              }`}
            >
              全部（{mistakes.length}）
            </button>
            {(Object.keys(CATEGORY_LABELS) as KnowledgeCategory[]).map((cat) => {
              const count = mistakes.filter((m) => m.category === cat).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-colors ${
                    filter === cat
                      ? 'bg-[#58CC02] text-white'
                      : 'bg-white border-2 border-[#E5E9F0] text-[#5B6778] hover:border-[#CBD5E1]'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}（{count}）
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EBF0F5] rounded-2xl">
            {[
              { id: 'frequent' as SortMode, label: '易错排行' },
              { id: 'due' as SortMode, label: '间隔复盘' },
              { id: 'recent' as SortMode, label: '最新错题' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSortMode(s.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${
                  sortMode === s.id ? 'bg-white text-[#1A222D] shadow-sm' : 'text-[#5B6778]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="duo-card p-6 sm:p-10">
          {mistakes.length === 0 ? (
            <EmptyState
              variant="mistakes_clear"
              title="错题本空空如也，真棒！"
              description="你在闯关练习、语音听写或模拟测试中答错的题目都会自动收纳到这里，连对 2 次即可毕业移出。现在去挑战一轮新题目吧！"
              actionLabel={onStartPractice ? '去闯关练习' : undefined}
              onAction={onStartPractice ? () => onStartPractice('hub') : undefined}
              secondaryLabel={onStartPractice ? '开启语音报听写' : undefined}
              onSecondaryAction={onStartPractice ? () => onStartPractice('dictation') : undefined}
            />
          ) : (
            <EmptyState
              variant="mistakes_clear"
              compact
              title={`「${CATEGORY_LABELS[filter as KnowledgeCategory]}」错题已清空`}
              description="这个板块的错题已经全部消灭干净啦！可以切换查看其他板块的待巩固题目。"
              actionLabel="查看全部错题"
              onAction={() => setFilter('all')}
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const reviewHint = getReviewHint(item);
            const streakCount = item.consecutiveCorrect || 0;
            return (
              <article
                key={item.questionId}
                className="duo-card p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                    <span className="font-bold text-[#1899D6]">{CATEGORY_LABELS[item.category]}</span>
                    <span
                      className={
                        reviewHint.urgent
                          ? 'text-[#E58000] font-bold inline-flex items-center gap-1'
                          : 'text-[#8A94A6] font-medium'
                      }
                    >
                      {reviewHint.urgent && <Flame className="w-3.5 h-3.5 fill-[#FF9600] text-[#FF9600]" />}
                      {reviewHint.text}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#46A302] font-bold tabular-nums">
                      消灭进度 {streakCount}/2
                      <span className="inline-flex gap-1" aria-hidden="true">
                        <span className={`w-2.5 h-2.5 rounded-full ${streakCount >= 1 ? 'bg-[#58CC02]' : 'bg-[#DDE3EC]'}`} />
                        <span className={`w-2.5 h-2.5 rounded-full ${streakCount >= 2 ? 'bg-[#58CC02]' : 'bg-[#DDE3EC]'}`} />
                      </span>
                    </span>
                  </div>

                  <h2 className="mt-2.5 text-base sm:text-lg font-bold text-[#1A222D] leading-[1.65]">
                    {item.prompt}
                    {item.context && <span className="ml-2 font-display text-[#1899D6]">{item.context}</span>}
                    {item.pinyinHint && <span className="ml-2 font-mono text-[#1899D6]">{item.pinyinHint}</span>}
                  </h2>

                  <div className="mt-3 rounded-2xl bg-[#F7F9FB] px-4 py-3 flex flex-wrap gap-x-6 gap-y-1.5 text-xs font-bold">
                    <span className="text-[#DC2626]">上次错答：{item.wrongAnswer || '未作答'}</span>
                    <span className="text-[#3E8E00]">正确答案：{item.answer}</span>
                  </div>

                  <p className="mt-3 text-sm leading-[1.85] text-[#364152]">{item.explanation}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveMistake(item.questionId)}
                  className="px-3.5 py-2 text-xs font-bold text-[#8A94A6] hover:text-[#DC2626] hover:bg-[#FFF0F0] rounded-xl inline-flex items-center gap-1.5 self-start shrink-0 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  手动移出
                </button>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="清空全部错题？"
        description="此操作将移除错题本中的所有记录，不会影响你的积分和模拟测试成绩。"
        confirmText="确认清空"
        danger
        onConfirm={() => {
          onClearAll();
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />

      <PrintSheetModal
        open={printOpen}
        mode="mistakes"
        title="三年级上册语文 · 专属错题巩固卷"
        mistakes={filtered}
        onClose={() => setPrintOpen(false)}
      />
      <MilestoneBurst triggerKey={burstKey} label="错题全部清空！" />
    </div>
  );
}
