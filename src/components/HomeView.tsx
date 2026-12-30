import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  EyeOff,
  FileText,
  Flame,
  Gamepad2,
  Lock,
  Mic,
  PenTool,
  Sparkles,
} from 'lucide-react';
import {
  AppView,
  KnowledgeCategory,
  PracticeMode,
  UserProgress,
} from '../types';
import {
  LOOKALIKE_GROUPS,
  POLYPHONIC_CHARS,
  SPELLING_WORDS,
} from '../data/charactersAndWords';
import { POEMS, PROVERBS, TEXT_EXCERPTS } from '../data/poemsAndTexts';
import { getUnlockedStudioIds, SCHOLAR_ITEMS } from '../data/scholarStudio';
import {
  BADGES,
  getDateKey,
  getDaysUntilDate,
  getFreshDaily,
  getRankInfo,
  getStudyDayStreak,
} from '../utils/storage';
import { ScholarStudioScene } from './ScholarStudio';
import EmptyState from './EmptyState';

interface HomeViewProps {
  progress: UserProgress;
  onNavigate: (view: AppView) => void;
  onStartPractice: (mode: PracticeMode) => void;
  onStartStudyTab: (tab: string, mode?: 'full' | 'cloze') => void;
  onOpenExam: (count: 10 | 15 | 20 | 30 | 50) => void;
  onOpenParentReport: () => void;
  onOpenStudio: () => void;
  onUpdateExamDate?: (date: string | undefined) => void;
}

interface ChapterCard {
  id: string;
  number: string;
  title: string;
  category: KnowledgeCategory;
  targetCorrect: number;
  studyTab: string;
  practiceMode: PracticeMode;
}

const CHAPTERS: ChapterCard[] = [
  {
    id: 'ch1',
    number: '01',
    title: '古诗文与日积月累',
    category: 'poetry',
    targetCorrect: 24,
    studyTab: 'poems',
    practiceMode: 'poetry',
  },
  {
    id: 'ch2',
    number: '02',
    title: '课文必默片段',
    category: 'excerpts',
    targetCorrect: 12,
    studyTab: 'excerpts',
    practiceMode: 'excerpts',
  },
  {
    id: 'ch3',
    number: '03',
    title: '多音字辨析',
    category: 'polyphonic',
    targetCorrect: 20,
    studyTab: 'polyphonic',
    practiceMode: 'polyphonic',
  },
  {
    id: 'ch4',
    number: '04',
    title: '形近字火眼金睛',
    category: 'lookalike',
    targetCorrect: 20,
    studyTab: 'lookalike',
    practiceMode: 'lookalike',
  },
  {
    id: 'ch5',
    number: '05',
    title: '四字词与语文园地',
    category: 'idioms',
    targetCorrect: 20,
    studyTab: 'idioms',
    practiceMode: 'idioms',
  },
  {
    id: 'ch6',
    number: '06',
    title: '句子·标点·病句',
    category: 'sentences',
    targetCorrect: 16,
    studyTab: 'reading',
    practiceMode: 'sentences',
  },
  {
    id: 'ch7',
    number: '07',
    title: '阅读·品质·口语交际',
    category: 'reading',
    targetCorrect: 16,
    studyTab: 'reading',
    practiceMode: 'reading',
  },
  {
    id: 'ch8',
    number: '08',
    title: '看拼音写词语',
    category: 'spelling',
    targetCorrect: 20,
    studyTab: 'spelling',
    practiceMode: 'spelling',
  },
];

const TOTAL_STUDY_ITEMS =
  POEMS.length +
  PROVERBS.length +
  1 + // 《司马光》
  TEXT_EXCERPTS.length +
  POLYPHONIC_CHARS.length +
  LOOKALIKE_GROUPS.length +
  SPELLING_WORDS.length;

function getBadgeProgress(
  badgeId: string,
  p: UserProgress
): { current: number; target: number } | null {
  switch (badgeId) {
    case 'first_step':
      return {
        current: Math.min(1, p.totalAnswered + p.masteredStudyIds.length),
        target: 1,
      };
    case 'poem_master': {
      const poemsDone = p.masteredStudyIds.filter(
        (id) =>
          id.startsWith('poem:') ||
          id.startsWith('proverb:') ||
          id === 'classical:sima'
      ).length;
      return {
        current: Math.min(10, Math.max(poemsDone * 2, p.categoryCorrectCounts.poetry || 0)),
        target: 10,
      };
    }
    case 'polyphonic_pro':
      return { current: Math.min(10, p.categoryCorrectCounts.polyphonic || 0), target: 10 };
    case 'eagle_eye':
      return { current: Math.min(10, p.categoryCorrectCounts.lookalike || 0), target: 10 };
    case 'match_winner':
      return { current: Math.min(2, p.perfectMatches || 0), target: 2 };
    case 'sentence_doc':
      return { current: Math.min(8, p.categoryCorrectCounts.sentences || 0), target: 8 };
    case 'pinyin_star':
      return { current: Math.min(10, p.categoryCorrectCounts.spelling || 0), target: 10 };
    case 'combo_king':
      return { current: Math.min(10, p.bestStreak || 0), target: 10 };
    case 'exam_ace':
      return {
        current: p.examHistory.length > 0 ? Math.min(90, Math.max(...p.examHistory.map((e) => e.score))) : 0,
        target: 90,
      };
    default:
      return null;
  }
}

export default function HomeView({
  progress,
  onNavigate,
  onStartPractice,
  onStartStudyTab,
  onOpenExam,
  onOpenParentReport,
  onOpenStudio,
  onUpdateExamDate,
}: HomeViewProps) {
  const rank = getRankInfo(progress.xp);
  const daily = getFreshDaily(progress.daily);
  const dayStreak = getStudyDayStreak(progress.studyDates);
  const unlockedStudioIds = getUnlockedStudioIds(progress);

  const last7Days = (() => {
    const active = new Set(progress.studyDates || []);
    const today = new Date();
    const weekNames = ['日', '一', '二', '三', '四', '五', '六'];
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - idx));
      const key = getDateKey(d);
      return {
        key,
        label: idx === 6 ? '今' : weekNames[d.getDay()],
        active: active.has(key),
        isToday: idx === 6,
      };
    });
  })();

  const accuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  // Overall chapter readiness percentage (real weighted progress)
  const chapterProgressList = CHAPTERS.map((ch) => {
    const done = progress.categoryCorrectCounts[ch.category] || 0;
    const pct = Math.min(100, Math.round((done / ch.targetCorrect) * 100));
    return { ...ch, done, pct };
  });
  const totalChapterTarget = CHAPTERS.reduce((sum, ch) => sum + ch.targetCorrect, 0);
  const totalChapterDone = chapterProgressList.reduce(
    (sum, ch) => sum + Math.min(ch.done, ch.targetCorrect),
    0
  );
  const overallMasteryPct = Math.round((totalChapterDone / totalChapterTarget) * 100);
  const clearedChapters = chapterProgressList.filter((ch) => ch.pct >= 100).length;

  // Final exam countdown sprint planner (auto-schedules daily focus chapters)
  const daysLeft = getDaysUntilDate(progress.examTargetDate);
  const remainingQuestions = Math.max(0, totalChapterTarget - totalChapterDone);
  const incompleteChapters = [...chapterProgressList]
    .filter((ch) => ch.pct < 100)
    .sort((a, b) => a.pct - b.pct);
  const sprintFocusChapters = incompleteChapters.slice(0, daysLeft !== null && daysLeft <= 7 ? 2 : 1);
  const dailySprintQuota =
    daysLeft !== null && daysLeft > 0
      ? Math.max(5, Math.min(40, Math.ceil(remainingQuestions / daysLeft)))
      : daysLeft === 0
      ? Math.min(30, remainingQuestions || 15)
      : 10;

  // Single unified "Today's Plan" (no duplicate loop vs quest lists!)
  const todayTasks = [
    {
      id: 'study',
      step: '01',
      title: '背诵打卡',
      current: Math.min(1, daily.studyDone),
      target: 1,
      unit: '篇',
      done: daily.studyDone >= 1,
      icon: BookOpen,
      onClick: () => onStartStudyTab('poems', 'full'),
    },
    {
      id: 'review',
      step: '02',
      title: '遮挡复习',
      current: Math.min(1, daily.reviewDone),
      target: 1,
      unit: '次',
      done: daily.reviewDone >= 1,
      icon: EyeOff,
      onClick: () => onStartStudyTab('poems', 'cloze'),
    },
    {
      id: 'practice',
      step: '03',
      title: '闯关答题',
      current: Math.min(5, daily.practiceDone),
      target: 5,
      unit: '题',
      done: daily.practiceDone >= 5,
      icon: Gamepad2,
      onClick: () => onNavigate('practice'),
    },
    {
      id: 'consolidate',
      step: '04',
      title: progress.mistakes.length > 0 ? '错题巩固' : '模拟自测',
      current: Math.min(1, daily.consolidateDone),
      target: 1,
      unit: '次',
      done: daily.consolidateDone >= 1,
      icon: ClipboardCheck,
      onClick: () =>
        progress.mistakes.length > 0 ? onNavigate('mistakes') : onOpenExam(15),
    },
  ];

  const completedToday = todayTasks.filter((t) => t.done).length;
  const remainingToday = todayTasks.length - completedToday;
  const todayPct = Math.round((completedToday / todayTasks.length) * 100);

  // Dynamic primary next action (never contradictory with the 4 steps)
  const nextAction = (() => {
    if (daily.studyDone < 1) {
      return {
        label: '下一步 · 01 背诵打卡',
        title:
          progress.masteredStudyIds.length === 0
            ? '学习第 1 首必背古诗'
            : '今日打卡 1 篇古诗 / 名言 / 课文',
        cta: '开始学习',
        onClick: () => onStartStudyTab('poems', 'full'),
      };
    }
    if (daily.reviewDone < 1) {
      return {
        label: '下一步 · 02 遮挡复习',
        title: '用挖空背诵检验记忆',
        cta: '开始复习',
        onClick: () => onStartStudyTab('poems', 'cloze'),
      };
    }
    if (daily.practiceDone < 5) {
      return {
        label: '下一步 · 03 闯关答题',
        title: `再答对 ${Math.max(1, 5 - daily.practiceDone)} 题完成今日目标`,
        cta: '去闯关',
        onClick: () => onNavigate('practice'),
      };
    }
    if (progress.mistakes.length > 0 && daily.consolidateDone < 1) {
      return {
        label: '下一步 · 04 错题巩固',
        title: `消灭 ${progress.mistakes.length} 道待巩固错题`,
        cta: '去巩固',
        onClick: () => onNavigate('mistakes'),
      };
    }
    if (daily.consolidateDone < 1) {
      return {
        label: '下一步 · 04 模拟自测',
        title: '做 15 题日常小测检验掌握度',
        cta: '开始小测',
        onClick: () => onOpenExam(15),
      };
    }
    return {
      label: '今日任务已全部完成',
      title:
        progress.mistakes.length > 0
          ? `还可以重练 ${progress.mistakes.length} 道错题`
          : '挑战 30 题期末综合模拟卷',
      cta: progress.mistakes.length > 0 ? '去消错题' : '开始模拟考',
      onClick: () =>
        progress.mistakes.length > 0 ? onNavigate('mistakes') : onOpenExam(30),
    };
  })();

  // Closest locked badge to surface as next achievement goal
  const nextBadge = (() => {
    const locked = BADGES.filter((b) => !progress.unlockedBadgeIds.includes(b.id));
    if (locked.length === 0) return null;
    return locked
      .map((b) => {
        const bp = getBadgeProgress(b.id, progress);
        const ratio = bp && bp.target > 0 ? bp.current / bp.target : 0;
        return { badge: b, bp, ratio };
      })
      .sort((a, b) => b.ratio - a.ratio)[0];
  })();

  const nextStudioItem =
    SCHOLAR_ITEMS.find((it) => !unlockedStudioIds.includes(it.id)) || null;

  const quickActions = [
    {
      id: 'qa-char',
      title: '生字听写拼写',
      meta: '语音播报 · 田字格',
      icon: Mic,
      onClick: () => onStartPractice('charDictation'),
    },
    {
      id: 'qa-dict',
      title: '语音报听写 / A4',
      meta: '171 词 · 可打印',
      icon: PenTool,
      onClick: () => onStartPractice('dictation'),
    },
    {
      id: 'qa-proof',
      title: '仿写与改病句',
      meta: '互动拼句 · 符号实战',
      icon: Sparkles,
      onClick: () => onStartPractice('sentenceLab'),
    },
    {
      id: 'qa-exam',
      title: '期末模拟测试',
      meta: '30 题 · 中断可续考',
      icon: FileText,
      onClick: () => onOpenExam(30),
    },
  ];

  return (
    <div className="space-y-10 sm:space-y-12 pop-in">
      {/* BAND 1 — 要干什么 (Left 8) + 核心进度速览 (Right 4) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Today's Action Center */}
        <div className="lg:col-span-8 duo-card p-6 sm:p-8 flex flex-col justify-between gap-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold tracking-[0.08em] text-[#5B6778]">
                三年级上册 · 今日计划
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {onUpdateExamDate && (
                  <label
                    className={`px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors ${
                      daysLeft !== null && daysLeft <= 7
                        ? 'bg-[#FFF3E0] text-[#C26D00]'
                        : 'bg-[#F3F5F8] text-[#4B5565] hover:bg-[#E8ECF2]'
                    }`}
                    title="设置期末考试日期"
                  >
                    <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap tabular-nums">
                      {daysLeft === null
                        ? '设定考试日'
                        : daysLeft > 0
                        ? `距期末 ${daysLeft} 天`
                        : daysLeft === 0
                        ? '今天考试'
                        : '已过考试日'}
                    </span>
                    <input
                      type="date"
                      value={progress.examTargetDate || ''}
                      onChange={(e) => onUpdateExamDate(e.target.value || undefined)}
                      className="sr-only"
                    />
                  </label>
                )}
                <button
                  type="button"
                  onClick={onOpenParentReport}
                  className="px-3 py-1.5 text-xs font-bold text-[#0B7BB8] bg-[#EDF8FF] hover:bg-[#DCF2FF] rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  家长报告
                </button>
              </div>
            </div>

            {daysLeft !== null && daysLeft >= 0 && remainingQuestions > 0 && sprintFocusChapters.length > 0 && (
              <div className="mt-3.5 rounded-2xl bg-[#FFF9EB] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-[#7C4A00] font-semibold tabular-nums">
                  冲刺排课：今日建议 <strong className="text-[#1A222D]">{dailySprintQuota} 题</strong> · 优先攻克{' '}
                  <strong className="text-[#1A222D]">
                    {sprintFocusChapters.map((c) => c.title).join('、')}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => onStartPractice(sprintFocusChapters[0].practiceMode)}
                  className="font-bold text-[#C26D00] hover:underline whitespace-nowrap"
                >
                  立即开练 →
                </button>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="font-display text-[28px] sm:text-[34px] font-bold leading-[1.25] text-[#1A222D] [text-wrap:balance]">
                {remainingToday > 0
                  ? `今天还有 ${remainingToday} 项待完成`
                  : '今日计划已全部达成'}
              </h1>
              <span className="text-sm font-bold text-[#3D8F00] tabular-nums whitespace-nowrap">
                {completedToday} / {todayTasks.length}
              </span>
            </div>

            <div className="mt-3 h-3 w-full duo-progress-track">
              <div
                className="duo-progress-fill bg-[#58CC02]"
                style={{ transform: `scaleX(${Math.max(completedToday > 0 ? 0.06 : 0, todayPct / 100)})` }}
              />
            </div>

            {/* Single Dominant Primary Action */}
            <div className="mt-6 rounded-2xl bg-[#F3FBE9] px-5 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#3D8F00]">{nextAction.label}</div>
                <div className="mt-1 text-base sm:text-lg font-bold text-[#1A222D]">
                  {nextAction.title}
                </div>
              </div>
              <button
                type="button"
                onClick={nextAction.onClick}
                className="duo-btn-green px-6 py-3 text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {nextAction.cta}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Unified 4-Step Checklist — Zero duplication */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {todayTasks.map((task) => {
              const Icon = task.icon;
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={task.onClick}
                  className={`p-4 rounded-2xl text-left transition-all active:translate-y-[1px] flex flex-col justify-between min-h-[104px] ${
                    task.done
                      ? 'bg-[#F0FBE5] hover:bg-[#E5F7D3]'
                      : 'bg-[#F7F9FB] hover:bg-[#EEF2F7]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#8A94A6] tabular-nums">
                      {task.step}
                    </span>
                    {task.done ? (
                      <CheckCircle2 className="w-4 h-4 text-[#46A302]" />
                    ) : (
                      <Icon className="w-4 h-4 text-[#1CB0F6]" />
                    )}
                  </div>
                  <div className="mt-3">
                    <div className="text-[15px] font-bold text-[#1A222D]">{task.title}</div>
                    <div
                      className={`mt-0.5 text-xs font-bold tabular-nums ${
                        task.done ? 'text-[#3D8F00]' : 'text-[#667085]'
                      }`}
                    >
                      {task.done ? '已完成' : `${task.current}/${task.target} ${task.unit}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Progress & Rank Snapshot Card */}
        <div className="lg:col-span-4 duo-card p-6 sm:p-8 flex flex-col justify-between gap-6">
          {/* Rank & XP */}
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#667085]">
              <span>当前段位</span>
              <span className="font-mono tabular-nums text-[#3D8F00]">Lv.{rank.current.level}</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="font-display text-3xl font-bold text-[#1A222D]">
                {rank.current.title}
              </span>
              <span className="text-sm font-bold text-[#1A222D] tabular-nums">
                {progress.xp} <span className="text-xs font-medium text-[#667085]">积分</span>
              </span>
            </div>
            <div className="mt-3 h-3 w-full duo-progress-track">
              <div
                className="duo-progress-fill bg-[#1CB0F6]"
                style={{ transform: `scaleX(${Math.max(0.05, rank.progressPct / 100)})` }}
              />
            </div>
            <div className="mt-2 text-xs font-medium text-[#667085] tabular-nums">
              {rank.next
                ? `差 ${Math.max(0, rank.next.minXp - progress.xp)} 分升至「${rank.next.title}」`
                : '已达最高段位「状元」'}
            </div>
          </div>

          {/* 3 Compact Key Numbers (single tonal well, zero nested borders) */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#F7F9FB] p-4 text-center">
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[#1A222D] tabular-nums">
                {overallMasteryPct}%
              </div>
              <div className="mt-1 text-[11px] font-semibold text-[#667085]">总备考度</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[#1A222D] tabular-nums">
                {progress.totalAnswered > 0 ? `${accuracy}%` : '—'}
              </div>
              <div className="mt-1 text-[11px] font-semibold text-[#667085]">正确率</div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mistakes')}
              className="rounded-xl hover:bg-white/90 transition-colors"
            >
              <div
                className={`text-xl sm:text-2xl font-bold tabular-nums ${
                  progress.mistakes.length > 0 ? 'text-[#DC2626]' : 'text-[#3D8F00]'
                }`}
              >
                {progress.mistakes.length}
              </div>
              <div className="mt-1 text-[11px] font-semibold text-[#667085]">待消错题</div>
            </button>
          </div>

          {/* 7-day Streak */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#1A222D]">
                <Calendar className="w-4 h-4 text-[#46A302]" />
                连续打卡 <span className="tabular-nums text-[#3D8F00]">{dayStreak}</span> 天
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[#D97706] tabular-nums">
                <Flame className="w-3.5 h-3.5 fill-[#FF9600] text-[#FF9600]" />
                最高连对 {progress.bestStreak}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {last7Days.map((d) => (
                <span
                  key={d.key}
                  title={d.key}
                  className={`h-8 rounded-xl text-xs font-bold inline-flex items-center justify-center transition-colors ${
                    d.active
                      ? 'bg-[#58CC02] text-white'
                      : d.isToday
                      ? 'bg-[#EDF8FF] text-[#0B7BB8] ring-2 ring-[#1CB0F6]/40'
                      : 'bg-[#F2F4F8] text-[#8A94A6]'
                  }`}
                >
                  {d.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2 — 高频直达 */}
      <section aria-label="快捷入口" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {quickActions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="duo-card-interactive p-4 sm:p-5 text-left flex items-center gap-3.5 group"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#EDF8FF] text-[#0E7EB3] group-hover:bg-[#1CB0F6] group-hover:text-white transition-colors flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-[15px] font-bold text-[#1A222D] truncate">
                  {item.title}
                </div>
                <div className="mt-0.5 text-xs text-[#667085] truncate">{item.meta}</div>
              </div>
            </button>
          );
        })}
      </section>

      {/* BAND 3 — 学习进度总览（八大章节 + 最近模拟考） */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#1A222D]">
              学习进度
            </h2>
            <span className="text-xs sm:text-sm font-medium text-[#667085] tabular-nums">
              已通关 {clearedChapters} / {CHAPTERS.length} 章 · 背诵打卡{' '}
              {progress.masteredStudyIds.length} / {TOTAL_STUDY_ITEMS}
            </span>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-56">
            <div className="flex-1 h-2.5 duo-progress-track">
              <div
                className="duo-progress-fill bg-[#58CC02]"
                style={{ transform: `scaleX(${Math.max(overallMasteryPct > 0 ? 0.04 : 0, overallMasteryPct / 100)})` }}
              />
            </div>
            <span className="text-xs font-bold text-[#3D8F00] tabular-nums shrink-0">
              {overallMasteryPct}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {chapterProgressList.map((ch) => {
            const statusText =
              ch.pct >= 100 ? '✓ 已通关' : ch.pct > 0 ? `${ch.pct}%` : '待开启';
            return (
              <div key={ch.id} className="duo-card p-5 sm:p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#8A94A6] tabular-nums">
                      第 {ch.number} 章
                    </span>
                    <span
                      className={`tabular-nums font-bold ${
                        ch.pct >= 100
                          ? 'text-[#3D8F00]'
                          : ch.pct > 0
                          ? 'text-[#0B7BB8]'
                          : 'text-[#8A94A6]'
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base sm:text-lg font-bold text-[#1A222D] leading-snug">
                    {ch.title}
                  </h3>
                  <div className="mt-3.5 h-2.5 w-full duo-progress-track">
                    <div
                      className={`duo-progress-fill ${
                        ch.pct >= 100 ? 'bg-[#58CC02]' : 'bg-[#1CB0F6]'
                      }`}
                      style={{
                        transform: `scaleX(${Math.max(ch.done > 0 ? 0.08 : 0, ch.pct / 100)})`,
                      }}
                    />
                  </div>
                  <div className="mt-1.5 text-[11px] font-medium text-[#8A94A6] tabular-nums">
                    已答对 {Math.min(ch.done, ch.targetCorrect)} / {ch.targetCorrect} 题
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onStartStudyTab(ch.studyTab, 'full')}
                    className="py-2 text-xs font-semibold text-[#4B5565] bg-[#F4F6F9] hover:bg-[#E8ECF2] rounded-xl whitespace-nowrap transition-colors"
                  >
                    学习
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartStudyTab(ch.studyTab, 'cloze')}
                    className="py-2 text-xs font-semibold text-[#4B5565] bg-[#F4F6F9] hover:bg-[#E8ECF2] rounded-xl whitespace-nowrap transition-colors"
                  >
                    复习
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartPractice(ch.practiceMode)}
                    className="py-2 text-xs font-bold text-[#2E7D00] bg-[#ECF8E0] hover:bg-[#DCF3C5] rounded-xl whitespace-nowrap transition-colors"
                  >
                    练习
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Mock Exams — compact horizontal band */}
        <div className="duo-card p-6 sm:p-7">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#1A222D]">
              最近模拟考
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('exam')}
              className="text-xs font-bold text-[#0B7BB8] hover:underline whitespace-nowrap"
            >
              进入考场 →
            </button>
          </div>

          {progress.examHistory.length === 0 ? (
            <EmptyState
              variant="exam_empty"
              compact
              title="还没有模拟考记录"
              description="完成一套综合模拟卷，分数与各板块得分率会显示在这里。"
              actionLabel="做 30 题模拟卷"
              onAction={() => onOpenExam(30)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {progress.examHistory.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3.5 rounded-2xl bg-[#F7F9FB] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#1A222D] truncate">{item.title}</div>
                    <div className="mt-1 text-xs text-[#667085] tabular-nums">
                      {new Date(item.completedAt).toLocaleDateString('zh-CN')} ·{' '}
                      {item.correctCount}/{item.totalQuestions} 对
                    </div>
                  </div>
                  <div
                    className={`font-display text-2xl font-bold tabular-nums shrink-0 ${
                      item.score >= 90
                        ? 'text-[#3D8F00]'
                        : item.score >= 70
                        ? 'text-[#0B7BB8]'
                        : 'text-[#DC2626]'
                    }`}
                  >
                    {item.score}
                    <span className="ml-0.5 text-xs font-sans font-bold">分</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* BAND 4 — 我的成就（砚池书房 + 成就徽章） */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#1A222D]">
            我的成就
          </h2>
          <span className="text-xs sm:text-sm font-medium text-[#667085] tabular-nums">
            徽章 {progress.unlockedBadgeIds.length} / {BADGES.length} · 书房雅玩{' '}
            {unlockedStudioIds.length} / {SCHOLAR_ITEMS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 flex flex-col gap-3">
            <ScholarStudioScene progress={progress} onOpenCollection={onOpenStudio} />
            {nextStudioItem && (
              <div className="rounded-2xl bg-[#FFF9EB] px-4 py-3 text-xs text-[#7C4A00] flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">
                  下件雅玩：<strong className="text-[#1A222D]">{nextStudioItem.name}</strong>
                </span>
                <span className="shrink-0 font-medium text-[#9A5B00]">
                  {nextStudioItem.conditionText}
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 duo-card p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl font-bold text-[#1A222D]">成就徽章墙</h3>
              {nextBadge && nextBadge.bp && (
                <span className="text-xs font-semibold text-[#9A5B00] tabular-nums">
                  最近目标：{nextBadge.badge.title}（{nextBadge.bp.current}/{nextBadge.bp.target}）
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {BADGES.map((badge) => {
                const unlocked = progress.unlockedBadgeIds.includes(badge.id);
                const bp = getBadgeProgress(badge.id, progress);
                return (
                  <div
                    key={badge.id}
                    className={`rounded-2xl p-4 flex flex-col justify-between transition-colors ${
                      unlocked
                        ? 'bg-[#FFF8E6] ring-1 ring-[#FF9600]/35'
                        : 'bg-[#F7F9FB]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {unlocked ? (
                            <Award className="w-4 h-4 text-[#D97706] shrink-0" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                          )}
                          <span
                            className={`text-sm font-bold truncate ${
                              unlocked ? 'text-[#1A222D]' : 'text-[#5B6778]'
                            }`}
                          >
                            {badge.title}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs leading-[1.65] text-[#667085]">
                        {badge.description}
                      </p>
                    </div>
                    {!unlocked && bp && (
                      <div className="mt-3 space-y-1">
                        <div className="h-1.5 w-full duo-progress-track">
                          <div
                            className="duo-progress-fill bg-[#FF9600]"
                            style={{
                              transform: `scaleX(${Math.max(bp.current > 0 ? 0.08 : 0, Math.min(1, bp.current / bp.target))})`,
                            }}
                          />
                        </div>
                        <div className="text-[11px] font-mono font-semibold text-[#8A94A6] tabular-nums">
                          {bp.current} / {bp.target}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
