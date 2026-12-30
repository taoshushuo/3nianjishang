import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  ExamHistoryItem,
  KnowledgeCategory,
  MistakeRecord,
  QuestionItem,
} from '../types';
import { buildMockExam } from '../data/questionBank';
import { playSound, speakChinese } from '../utils/audio';
import { clearExamDraft, ExamDraft, loadExamDraft, saveExamDraft } from '../utils/storage';
import ConfirmDialog from './ConfirmDialog';
import EmptyState from './EmptyState';

interface ExamViewProps {
  autoStartCount?: 10 | 15 | 20 | 30 | 50 | null;
  customExam?: { title: string; questions: QuestionItem[] } | null;
  mistakes?: MistakeRecord[];
  soundEnabled: boolean;
  speechRate?: 0.7 | 0.85 | 1.0;
  history: ExamHistoryItem[];
  onConsumeAutoStart: () => void;
  onConsumeCustomExam?: () => void;
  onStartMistakeSprintExam?: (items: MistakeRecord[]) => void;
  onRunningChange?: (running: boolean) => void;
  onRetryWrongQuestions?: (items: QuestionItem[]) => void;
  onCompleteExam: (result: ExamHistoryItem, gradedItems: { question: QuestionItem; userAnswer: string; correct: boolean }[]) => void;
}

type ExamStage = 'setup' | 'running' | 'result';

function formatClock(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ExamView({
  autoStartCount = null,
  customExam = null,
  mistakes = [],
  soundEnabled,
  speechRate = 0.85,
  history,
  onConsumeAutoStart,
  onConsumeCustomExam,
  onStartMistakeSprintExam,
  onRunningChange,
  onRetryWrongQuestions,
  onCompleteExam,
}: ExamViewProps) {
  const [stage, setStage] = useState<ExamStage>('setup');
  const [title, setTitle] = useState('三年级上册期末综合模拟卷');
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(600);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [lastResult, setLastResult] = useState<ExamHistoryItem | null>(null);
  const [focusCategory, setFocusCategory] = useState<KnowledgeCategory>('poetry');
  const [focusCount, setFocusCount] = useState<10 | 20>(10);
  const [savedDraft, setSavedDraft] = useState<ExamDraft | null>(() => loadExamDraft());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const remainingSecRef = useRef(remainingSec);
  const elapsedSecRef = useRef(elapsedSec);
  remainingSecRef.current = remainingSec;
  elapsedSecRef.current = elapsedSec;

  useEffect(() => {
    onRunningChange?.(stage === 'running');
    return () => {
      onRunningChange?.(false);
    };
  }, [stage, onRunningChange]);

  // Persist exam draft on key state changes during running stage
  useEffect(() => {
    if (stage !== 'running' || questions.length === 0) return;
    const flaggedList = Object.keys(flaggedIds).filter((k) => flaggedIds[k]);
    const draft: ExamDraft = {
      title,
      questions,
      answers,
      flaggedIds: flaggedList,
      currentIdx,
      remainingSec: remainingSecRef.current,
      elapsedSec: elapsedSecRef.current,
      savedAt: Date.now(),
    };
    saveExamDraft(draft);
    setSavedDraft(draft);
  }, [stage, title, questions, answers, flaggedIds, currentIdx]);

  // Periodically snapshot remainingSec/elapsedSec every 3 seconds
  useEffect(() => {
    if (stage !== 'running' || questions.length === 0) return;
    const interval = window.setInterval(() => {
      const flaggedList = Object.keys(flaggedIds).filter((k) => flaggedIds[k]);
      saveExamDraft({
        title,
        questions,
        answers,
        flaggedIds: flaggedList,
        currentIdx,
        remainingSec: remainingSecRef.current,
        elapsedSec: elapsedSecRef.current,
        savedAt: Date.now(),
      });
    }, 3000);
    return () => window.clearInterval(interval);
  }, [stage, title, questions, answers, flaggedIds, currentIdx]);

  const resumeDraft = () => {
    if (!savedDraft) return;
    const flagMap: Record<string, boolean> = {};
    savedDraft.flaggedIds.forEach((id) => {
      flagMap[id] = true;
    });
    setTitle(savedDraft.title);
    setQuestions(savedDraft.questions);
    setAnswers(savedDraft.answers);
    setFlaggedIds(flagMap);
    setCurrentIdx(savedDraft.currentIdx);
    setRemainingSec(Math.max(30, savedDraft.remainingSec));
    setElapsedSec(savedDraft.elapsedSec);
    setPaused(false);
    setLastResult(null);
    setStage('running');
    playSound('click', soundEnabled);
  };

  const discardDraft = () => {
    clearExamDraft();
    setSavedDraft(null);
  };

  const startExam = (count: 10 | 15 | 20 | 30 | 50, focus?: KnowledgeCategory) => {
    const built = buildMockExam(count, focus);
    const examTitle = focus
      ? `专项突击卷 · ${CATEGORY_LABELS[focus]}（${built.length}题）`
      : count === 50
      ? '期末全真大卷（50题）'
      : count === 30
      ? '期末综合模拟测试卷（30题）'
      : count === 15
      ? '日常快速小测（15题）'
      : '期末综合模拟测试卷（20题）';
    setTitle(examTitle);
    setQuestions(built);
    setAnswers({});
    setFlaggedIds({});
    setCurrentIdx(0);
    setRemainingSec(
      count === 10 ? 360 : count === 15 ? 480 : count === 20 ? 720 : count === 30 ? 1080 : 1800
    );
    setElapsedSec(0);
    setPaused(false);
    setLastResult(null);
    setStage('running');
    playSound('click', soundEnabled);
  };

  useEffect(() => {
    if (autoStartCount) {
      startExam(autoStartCount);
      onConsumeAutoStart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartCount]);

  useEffect(() => {
    if (customExam && customExam.questions.length > 0) {
      setTitle(customExam.title);
      setQuestions(customExam.questions);
      setAnswers({});
      setFlaggedIds({});
      setCurrentIdx(0);
      setRemainingSec(Math.max(300, customExam.questions.length * 40));
      setElapsedSec(0);
      setPaused(false);
      setLastResult(null);
      setStage('running');
      playSound('click', soundEnabled);
      onConsumeCustomExam?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customExam]);

  useEffect(() => {
    if (stage !== 'running' || paused) return;
    const timer = window.setInterval(() => {
      setRemainingSec((r) => {
        if (r <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return r - 1;
      });
      setElapsedSec((e) => e + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, paused]);

  useEffect(() => {
    if (stage === 'running' && remainingSec === 0) {
      finalizeExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSec, stage]);

  useEffect(() => {
    if (stage !== 'running' || paused || confirmSubmit || confirmExit) return;
    const q = questions[currentIdx];
    if (!q) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
        return;
      }
      if (q.type === 'choice' && q.options) {
        const keyMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined && q.options[idx]) {
          e.preventDefault();
          setAnswers((prev) => ({ ...prev, [q.id]: q.options![idx] }));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, paused, confirmSubmit, confirmExit, questions, currentIdx]);

  const finalizeExam = () => {
    setConfirmSubmit(false);
    const catStats: Record<KnowledgeCategory, { correct: number; total: number }> = {
      poetry: { correct: 0, total: 0 },
      excerpts: { correct: 0, total: 0 },
      polyphonic: { correct: 0, total: 0 },
      lookalike: { correct: 0, total: 0 },
      idioms: { correct: 0, total: 0 },
      sentences: { correct: 0, total: 0 },
      spelling: { correct: 0, total: 0 },
      reading: { correct: 0, total: 0 },
    };

    let correctCount = 0;
    const graded = questions.map((q) => {
      const userAnswer = (answers[q.id] || '').trim();
      const correct = userAnswer === q.answer;
      catStats[q.category].total += 1;
      if (correct) {
        correctCount += 1;
        catStats[q.category].correct += 1;
      }
      return { question: q, userAnswer, correct };
    });

    const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
    const result: ExamHistoryItem = {
      id: `exam:${Date.now()}`,
      title,
      score,
      totalQuestions: questions.length,
      correctCount,
      durationSec: Math.max(1, elapsedSec),
      completedAt: Date.now(),
      categoryStats: catStats,
    };

    clearExamDraft();
    setSavedDraft(null);
    setLastResult(result);
    setStage('result');
    playSound(score >= 80 ? 'fanfare' : 'correct', soundEnabled);
    onCompleteExam(result, graded);
  };

  // SETUP SCREEN
  if (stage === 'setup') {
    return (
      <div className="space-y-10 pop-in">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-[#46A302]">期末考场演练</p>
            <h1 className="mt-1.5 font-display text-3xl sm:text-[34px] font-bold text-[#1A222D] tracking-tight">
              模拟测试
            </h1>
          </div>
        </div>

        {savedDraft && (
          <div className="rounded-3xl bg-[#FFF9EB] border-2 border-[#FF9600]/45 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#C26D00]">检测到未完成试卷</div>
              <h2 className="mt-1 font-display text-lg sm:text-xl font-bold text-[#1A222D] truncate">
                {savedDraft.title}
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#7C4A00] tabular-nums">
                已答 {Object.keys(savedDraft.answers).filter((k) => (savedDraft.answers[k] || '').trim().length > 0).length} / {savedDraft.questions.length} 题 · 剩 {formatClock(savedDraft.remainingSec)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={resumeDraft}
                className="duo-btn-amber px-5 py-2.5 text-sm"
              >
                继续作答
              </button>
              <button
                type="button"
                onClick={discardDraft}
                className="duo-btn-white px-4 py-2.5 text-xs text-[#667085]"
              >
                放弃草稿
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="duo-card p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-[#8A94A6]">轻快每日检测</p>
              <h2 className="mt-2 font-display text-xl font-bold text-[#1A222D]">日常小测</h2>
              <p className="mt-2 text-sm text-[#5B6778] tabular-nums">
                15 题 · 限时 8 分钟
              </p>
            </div>
            <button
              type="button"
              onClick={() => startExam(15)}
              className="mt-6 w-full duo-btn-white py-2.5 text-sm"
            >
              开始 15 题小测
            </button>
          </div>

          <div className="duo-card border-[#58CC02]/45 bg-[#F4FBE9]/60 p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-[#46A302]">推荐综合自测</p>
              <h2 className="mt-2 font-display text-xl font-bold text-[#1A222D]">期末模拟卷</h2>
              <p className="mt-2 text-sm text-[#364152] tabular-nums">
                30 题 · 限时 18 分钟
              </p>
            </div>
            <button
              type="button"
              onClick={() => startExam(30)}
              className="mt-6 w-full duo-btn-green py-2.5 text-sm"
            >
              开始 30 题模拟卷
            </button>
          </div>

          <div className="duo-card p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-[#1899D6]">考前深度冲刺</p>
              <h2 className="mt-2 font-display text-xl font-bold text-[#1A222D]">全真冲刺大卷</h2>
              <p className="mt-2 text-sm text-[#5B6778] tabular-nums">
                50 题 · 限时 30 分钟
              </p>
            </div>
            <button
              type="button"
              onClick={() => startExam(50)}
              className="mt-6 w-full duo-btn-blue py-2.5 text-sm"
            >
              开始 50 题大卷
            </button>
          </div>

          <div className="duo-card p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-[#8A94A6]">按板块定点突破</p>
              <h2 className="mt-2 font-display text-xl font-bold text-[#1A222D]">专项突击卷</h2>
              <select
                value={focusCategory}
                onChange={(e) => setFocusCategory(e.target.value as KnowledgeCategory)}
                className="mt-3 w-full px-3.5 py-2.5 text-sm font-medium bg-[#F7F9FB] border-2 border-[#E5E9F0] rounded-xl focus:outline-none focus:bg-white focus:border-[#1CB0F6]"
              >
                {(Object.keys(CATEGORY_LABELS) as KnowledgeCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
              <div className="mt-2.5 flex gap-2">
                {([10, 20] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setFocusCount(cnt)}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-xl border-2 transition-colors ${
                      focusCount === cnt
                        ? 'bg-[#EFF9FF] text-[#0E7EB3] border-[#1CB0F6]'
                        : 'bg-[#F7F9FB] text-[#5B6778] border-[#E5E9F0]'
                    }`}
                  >
                    {cnt} 题
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => startExam(focusCount, focusCategory)}
              className="mt-5 w-full duo-btn-white py-2.5 text-sm text-[#1899D6]"
            >
              开始专项测试
            </button>
          </div>
        </div>

        {/* Personalized Mistake Sprint Exam Card */}
        {mistakes.length > 0 && onStartMistakeSprintExam && (
          <div className="rounded-3xl bg-[#FFF9EB] border-2 border-[#FF9600]/35 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <div className="text-xs font-bold text-[#D97706]">考前精准提分 · 专属定制</div>
              <h2 className="mt-1.5 font-display text-xl font-bold text-[#1A222D]">
                专属错题冲刺卷（收录当前 {mistakes.length} 道易错题）
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onStartMistakeSprintExam(mistakes)}
              className="duo-btn-amber px-6 py-3 text-sm whitespace-nowrap shrink-0"
            >
              立即挑战错题冲刺卷
            </button>
          </div>
        )}

        {/* History or Graceful Empty State */}
        <section className="duo-card p-6 sm:p-8">
          <div className="flex items-baseline justify-between gap-2 mb-5">
            <h2 className="font-display text-xl font-bold text-[#1A222D]">历史测试成绩</h2>
            {history.length > 0 && (
              <span className="text-xs font-medium text-[#8A94A6] tabular-nums">
                累计完成 {history.length} 场模拟考
              </span>
            )}
          </div>

          {history.length === 0 ? (
            <EmptyState
              variant="exam_empty"
              compact
              title="还没有模拟考成绩记录"
              description="完成任意一套模拟测试卷，分数、答题用时和八大板块得分率都会完整记录在这里，陪你见证进步。"
              actionLabel="开始 30 题期末模拟卷"
              onAction={() => startExam(30)}
            />
          ) : (
            <div className="space-y-2.5">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-2xl bg-[#F7F9FB] px-5 py-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[15px] text-[#1A222D]">{h.title}</div>
                    <div className="mt-1 text-xs text-[#8A94A6] tabular-nums flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>{new Date(h.completedAt).toLocaleDateString('zh-CN')}</span>
                      <span>答对 {h.correctCount} / {h.totalQuestions} 题</span>
                      <span>用时 {formatClock(h.durationSec)}</span>
                    </div>
                  </div>
                  <div
                    className={`font-display text-2xl font-bold tabular-nums ${
                      h.score >= 90 ? 'text-[#46A302]' : h.score >= 70 ? 'text-[#1899D6]' : 'text-[#DC2626]'
                    }`}
                  >
                    {h.score} <span className="text-xs font-sans font-bold">分</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // RUNNING SCREEN
  if (stage === 'running') {
    const q = questions[currentIdx];
    const answeredCount = questions.filter((item) => (answers[item.id] || '').trim().length > 0).length;
    const answeredPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;
    const isFlagged = !!flaggedIds[q.id];

    return (
      <div className="space-y-5 pop-in">
        {/* Status bar */}
        <div className="duo-card px-5 py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm sm:text-base font-bold text-[#1A222D]">{title}</div>
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 text-sm tabular-nums">
              <span className="text-xs font-bold text-[#5B6778]">
                已答 <span className="text-[#1899D6]">{answeredCount}</span> / {questions.length}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-mono font-bold ${
                  remainingSec < 120 ? 'text-[#DC2626]' : 'text-[#1A222D]'
                }`}
              >
                <Clock className="w-4 h-4" />
                {formatClock(remainingSec)}
              </span>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="duo-btn-white px-3 py-1.5 text-xs inline-flex items-center gap-1"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {paused ? '继续' : '暂停'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                className="duo-btn-white px-3 py-1.5 text-xs text-[#667085]"
              >
                退出
              </button>
              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="duo-btn-green px-4 py-1.5 text-xs"
              >
                交卷评分
              </button>
            </div>
          </div>
          <div className="duo-progress-track h-2.5">
            <div
              className="h-full bg-[#58CC02] duo-progress-fill transition-all duration-300"
              style={{ width: `${Math.max(answeredCount > 0 ? 4 : 0, answeredPct)}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Question Card (supports horizontal touch swipe prev/next on mobile) */}
          <div
            className="lg:col-span-8 duo-card p-6 sm:p-9"
            onTouchStart={(e) => {
              if (e.touches.length !== 1) return;
              touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }}
            onTouchEnd={(e) => {
              if (!touchStartRef.current || paused) return;
              const t = e.changedTouches[0];
              const dx = t.clientX - touchStartRef.current.x;
              const dy = t.clientY - touchStartRef.current.y;
              touchStartRef.current = null;
              if (Math.abs(dx) > 65 && Math.abs(dy) < 50) {
                if (dx < 0 && currentIdx + 1 < questions.length) {
                  setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
                } else if (dx > 0 && currentIdx > 0) {
                  setCurrentIdx((i) => Math.max(0, i - 1));
                }
              }
            }}
          >
            {paused ? (
              <div className="py-16 text-center space-y-4">
                <div className="w-14 h-14 rounded-3xl bg-[#F7F9FB] text-[#5B6778] flex items-center justify-center mx-auto">
                  <Pause className="w-7 h-7" />
                </div>
                <p className="font-display text-2xl font-bold text-[#1A222D]">考试已暂停</p>
                <p className="text-sm text-[#5B6778]">喝口水休息一下，准备好随时继续答题。</p>
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="mt-2 duo-btn-green px-6 py-3 text-sm"
                >
                  继续答题
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#8A94A6]">
                  <span className="tabular-nums text-[#1899D6]">
                    第 {currentIdx + 1} 题 · {CATEGORY_LABELS[q.category]}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFlaggedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    className={`inline-flex items-center gap-1 font-bold transition-colors ${
                      isFlagged ? 'text-[#E58000]' : 'text-[#8A94A6] hover:text-[#1A222D]'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {isFlagged ? '已标记检查' : '标记待检查'}
                  </button>
                </div>

                <h2 className="mt-3.5 text-lg sm:text-[22px] font-bold text-[#1A222D] leading-[1.65]">
                  {q.prompt}
                </h2>

                {q.context && (
                  <div className="mt-5 rounded-2xl bg-[#F7F9FB] px-6 py-5 font-display text-xl sm:text-2xl font-bold text-[#1A222D] text-center leading-[1.9] tracking-[0.04em]">
                    {q.highlight
                      ? q.context.split('').map((ch, idx) => (
                          <span
                            key={idx}
                            className={ch === q.highlight ? 'text-[#1899D6] underline decoration-2 underline-offset-4' : ''}
                          >
                            {ch}
                          </span>
                        ))
                      : q.context}
                  </div>
                )}

                {q.type === 'choice' && q.options && (
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {q.options.map((opt, idx) => {
                      const selected = answers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                          }
                          className={`min-h-[56px] px-4 py-3.5 rounded-2xl border-2 border-b-4 text-left text-[15px] font-semibold transition-all active:translate-y-[2px] active:border-b-2 flex items-center gap-3 ${
                            selected
                              ? 'bg-[#EFF9FF] border-[#1CB0F6] text-[#0E7EB3]'
                              : 'bg-white border-[#E5E9F0] text-[#1A222D] hover:border-[#1CB0F6]/60'
                          }`}
                        >
                          <span className="w-7 h-7 rounded-xl bg-black/[0.04] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                            {['A', 'B', 'C', 'D'][idx]}
                          </span>
                          <span className="leading-[1.55]">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === 'spelling' && (
                  <div className="mt-6 flex flex-col items-center">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-2xl font-bold tracking-widest text-[#1899D6]">
                        {q.pinyinHint}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakChinese(q.answer, speechRate)}
                        className="p-2 rounded-xl text-[#1899D6] bg-[#EFF9FF] hover:bg-[#DFF3FF] transition-colors"
                        aria-label="朗读词语"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-4 flex items-center justify-center gap-3">
                      {q.answer.split('').map((_, idx) => (
                        <div
                          key={idx}
                          className="tianzige w-16 h-16 rounded-xl border-2 border-[#E11D48]/50 flex items-center justify-center font-display text-3xl font-bold text-[#1A222D]"
                        >
                          {(answers[q.id] || '')[idx] || ''}
                        </div>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={answers[q.id] || ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder={`请输入 ${q.answer.length} 个汉字`}
                      className="mt-5 w-full max-w-xs px-4 py-3 text-center text-base bg-[#F7F9FB] border-2 border-[#E5E9F0] rounded-2xl focus:outline-none focus:bg-white focus:border-[#1CB0F6]"
                    />
                  </div>
                )}

                <div className="mt-9 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="duo-btn-white px-5 py-2.5 text-sm disabled:opacity-40"
                  >
                    上一题
                  </button>
                  {currentIdx + 1 < questions.length ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                      className="duo-btn-blue px-6 py-2.5 text-sm"
                    >
                      下一题
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmSubmit(true)}
                      className="duo-btn-green px-6 py-2.5 text-sm"
                    >
                      完成并交卷
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Navigator */}
          <aside className="lg:col-span-4 duo-card p-6">
            <h3 className="text-sm font-bold text-[#1A222D] mb-4">答题卡</h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((item, idx) => {
                const filled = (answers[item.id] || '').trim().length > 0;
                const flag = !!flaggedIds[item.id];
                const active = idx === currentIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-xl text-sm font-mono font-bold tabular-nums border-2 transition-colors ${
                      active
                        ? 'border-[#1CB0F6] bg-[#EFF9FF] text-[#0E7EB3]'
                        : flag
                        ? 'border-[#FF9600] bg-[#FFF9EB] text-[#D97706]'
                        : filled
                        ? 'border-[#58CC02]/45 bg-[#F0FBE5] text-[#3E8E00]'
                        : 'border-[#E5E9F0] bg-[#F7F9FB] text-[#5B6778] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-[#5B6778]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#58CC02]" />
                已答
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF9600]" />
                待检查
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]" />
                未答
              </span>
            </div>
          </aside>
        </div>

        <ConfirmDialog
          open={confirmSubmit}
          title="确认提交试卷？"
          description={
            answeredCount < questions.length
              ? `你还有 ${questions.length - answeredCount} 道题没有作答，确定现在交卷评分吗？`
              : '所有题目都已作答完毕，提交后将立即生成成绩单与解析。'
          }
          confirmText="立即交卷"
          cancelText="继续检查"
          onConfirm={finalizeExam}
          onCancel={() => setConfirmSubmit(false)}
        />

        <ConfirmDialog
          open={confirmExit}
          title="退出当前模拟考？"
          description={`已作答 ${answeredCount} / ${questions.length} 题，答卷进度已自动保存，稍后可继续作答。`}
          confirmText="暂离保存"
          cancelText="继续答题"
          onConfirm={() => {
            setConfirmExit(false);
            setStage('setup');
          }}
          onCancel={() => setConfirmExit(false)}
        />
      </div>
    );
  }

  // RESULT SCREEN
  if (!lastResult) return null;
  const wrongQuestions = questions.filter((q) => (answers[q.id] || '').trim() !== q.answer);
  const gradeLabel =
    lastResult.score === 100
      ? '满分状元'
      : lastResult.score >= 90
      ? '表现优秀'
      : lastResult.score >= 75
      ? '稳步良好'
      : '继续加油';

  return (
    <div className="space-y-8 pop-in">
      <div className="duo-card p-6 sm:p-9 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold text-[#8A94A6]">{lastResult.title}</p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#1A222D]">
              <span
                className={
                  lastResult.score >= 90
                    ? 'text-[#46A302]'
                    : lastResult.score >= 75
                    ? 'text-[#1899D6]'
                    : 'text-[#DC2626]'
                }
              >
                {lastResult.score} 分
              </span>{' '}
              · {gradeLabel}
            </h1>
            <p className="mt-2.5 text-[15px] leading-[1.8] text-[#5B6778] tabular-nums">
              答对 {lastResult.correctCount} / {lastResult.totalQuestions} 题 · 用时 {formatClock(lastResult.durationSec)} · 错题已自动收进错题本
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {wrongQuestions.length > 0 && onRetryWrongQuestions && (
              <button
                type="button"
                onClick={() => onRetryWrongQuestions(wrongQuestions)}
                className="duo-btn-amber px-6 py-3 text-sm"
              >
                重练本次 {wrongQuestions.length} 道错题
              </button>
            )}
            <button
              type="button"
              onClick={() => startExam(lastResult.totalQuestions as 10 | 15 | 20 | 30 | 50)}
              className="duo-btn-green px-6 py-3 text-sm inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              重考一套新卷
            </button>
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="duo-btn-white px-5 py-3 text-sm"
            >
              返回测试首页
            </button>
          </div>
        </div>

        {/* Category breakdown bars */}
        <div className="rounded-2xl bg-[#F7F9FB] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[#1A222D] mb-4">各板块得分情况</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(Object.keys(lastResult.categoryStats) as KnowledgeCategory[])
              .filter((k) => lastResult.categoryStats[k].total > 0)
              .map((cat) => {
                const st = lastResult.categoryStats[cat];
                const pct = Math.round((st.correct / st.total) * 100);
                return (
                  <div key={cat} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#1A222D] font-bold">{CATEGORY_LABELS[cat]}</span>
                      <span className="tabular-nums font-bold text-[#5B6778]">
                        {st.correct}/{st.total}（{pct}%）
                      </span>
                    </div>
                    <div className="duo-progress-track h-2.5">
                      <div
                        className={`h-full duo-progress-fill ${
                          pct >= 80 ? 'bg-[#58CC02]' : pct >= 60 ? 'bg-[#1CB0F6]' : 'bg-[#FF4B4B]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Question Review (borderless tonal blocks) */}
      <section className="duo-card p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-[#1A222D] mb-5">逐题解析</h2>
        <div className="space-y-3.5">
          {questions.map((q, idx) => {
            const ua = (answers[q.id] || '').trim();
            const ok = ua === q.answer;
            return (
              <div
                key={q.id}
                className={`rounded-2xl p-5 flex items-start gap-3.5 ${
                  ok ? 'bg-[#F7F9FB]' : 'bg-[#FFF5F5]'
                }`}
              >
                {ok ? (
                  <CheckCircle2 className="w-5 h-5 text-[#46A302] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-bold text-[#1A222D] leading-[1.7]">
                    <span className="font-mono text-[#8A94A6] mr-2">{idx + 1}.</span>
                    {q.prompt}
                    {q.context && <span className="ml-2 font-display text-[#1899D6]">{q.context}</span>}
                    {q.pinyinHint && <span className="ml-2 font-mono text-[#1899D6]">{q.pinyinHint}</span>}
                  </div>
                  <div className="mt-2 text-xs font-bold flex flex-wrap gap-x-5 gap-y-1">
                    <span className={ok ? 'text-[#3E8E00]' : 'text-[#DC2626]'}>
                      你的答案：{ua || '未作答'}
                    </span>
                    {!ok && <span className="text-[#3E8E00]">正确答案：{q.answer}</span>}
                  </div>
                  <p className="mt-2 text-sm leading-[1.85] text-[#364152]">{q.explanation}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
