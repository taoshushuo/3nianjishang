import { BadgeDef, DailyActivity, KnowledgeCategory, QuestionItem, RankTier, UserProgress } from '../types';

const STORAGE_KEY = 'yanchi_chinese_g3_v1';
const EXAM_DRAFT_KEY = 'yanchi_exam_draft_v1';

export function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return getDateKey(new Date());
}

export function appendTodayStudyDate(dates?: string[]): string[] {
  const today = getTodayKey();
  const list = Array.isArray(dates) ? dates : [];
  if (list.includes(today)) return list;
  return [...list, today].slice(-60);
}

export function getStudyDayStreak(dates?: string[]): number {
  const set = new Set(Array.isArray(dates) ? dates : []);
  if (set.size === 0) return 0;
  const cursor = new Date();
  if (!set.has(getDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while (set.has(getDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getFreshDaily(daily?: DailyActivity): DailyActivity {
  const today = getTodayKey();
  if (daily && daily.date === today) return daily;
  return { date: today, studyDone: 0, reviewDone: 0, practiceDone: 0, consolidateDone: 0 };
}

export const RANK_TIERS: RankTier[] = [
  { level: 1, title: '书童', minXp: 0, maxXp: 150 },
  { level: 2, title: '学士', minXp: 150, maxXp: 400 },
  { level: 3, title: '秀才', minXp: 400, maxXp: 750 },
  { level: 4, title: '举人', minXp: 750, maxXp: 1200 },
  { level: 5, title: '进士', minXp: 1200, maxXp: 1800 },
  { level: 6, title: '探花', minXp: 1800, maxXp: 2600 },
  { level: 7, title: '状元', minXp: 2600, maxXp: 4000 },
];

export const EMPTY_CATEGORY_COUNTS: Record<KnowledgeCategory, number> = {
  poetry: 0,
  excerpts: 0,
  polyphonic: 0,
  lookalike: 0,
  idioms: 0,
  sentences: 0,
  spelling: 0,
  reading: 0,
};

export const INITIAL_PROGRESS: UserProgress = {
  xp: 0,
  streak: 0,
  bestStreak: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  soundEnabled: true,
  eyeCareEnabled: true,
  speechRate: 0.85,
  hiddenStudioIds: [],
  masteredStudyIds: [],
  categoryCorrectCounts: { ...EMPTY_CATEGORY_COUNTS },
  categoryTotalCounts: { ...EMPTY_CATEGORY_COUNTS },
  studyDates: [],
  mistakes: [],
  examHistory: [],
  unlockedBadgeIds: [],
  perfectMatches: 0,
  daily: getFreshDaily(),
};

export const BADGES: BadgeDef[] = [
  {
    id: 'first_step',
    title: '初入砚池',
    description: '完成第 1 次背诵打卡或答题',
    check: (p) => p.totalAnswered >= 1 || p.masteredStudyIds.length >= 1,
  },
  {
    id: 'poem_master',
    title: '诗词小达人',
    description: '背熟 5 篇古诗文或答对 10 道古诗文题',
    check: (p) =>
      p.masteredStudyIds.filter((id) => id.startsWith('poem:') || id.startsWith('proverb:') || id === 'classical:sima').length >= 5 ||
      p.categoryCorrectCounts.poetry >= 10,
  },
  {
    id: 'polyphonic_pro',
    title: '辨音小能手',
    description: '答对 10 道多音字题目',
    check: (p) => p.categoryCorrectCounts.polyphonic >= 10,
  },
  {
    id: 'eagle_eye',
    title: '火眼金睛',
    description: '答对 10 道形近字题目',
    check: (p) => p.categoryCorrectCounts.lookalike >= 10,
  },
  {
    id: 'match_winner',
    title: '连线高手',
    description: '完成 2 局四字词/人物连连看',
    check: (p) => p.perfectMatches >= 2,
  },
  {
    id: 'sentence_doc',
    title: '标点病句医生',
    description: '答对 8 道句子与标点题目',
    check: (p) => p.categoryCorrectCounts.sentences >= 8,
  },
  {
    id: 'pinyin_star',
    title: '拼写小状元',
    description: '答对 10 道看拼音写词语',
    check: (p) => p.categoryCorrectCounts.spelling >= 10,
  },
  {
    id: 'combo_king',
    title: '连对风暴',
    description: '最高连续答对 10 题',
    check: (p) => p.bestStreak >= 10,
  },
  {
    id: 'exam_ace',
    title: '模拟考优等生',
    description: '在模拟测试中获得 90 分及以上',
    check: (p) => p.examHistory.some((item) => item.score >= 90),
  },
];

export function getRankInfo(xp: number): {
  current: RankTier;
  next: RankTier | null;
  progressPct: number;
} {
  let current = RANK_TIERS[0];
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (xp >= RANK_TIERS[i].minXp) {
      current = RANK_TIERS[i];
    }
  }
  const idx = RANK_TIERS.findIndex((r) => r.level === current.level);
  const next = idx < RANK_TIERS.length - 1 ? RANK_TIERS[idx + 1] : null;
  if (!next) {
    return { current, next: null, progressPct: 100 };
  }
  const range = next.minXp - current.minXp;
  const progressPct = Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / range) * 100)));
  return { current, next, progressPct };
}

function normalizeProgress(parsed: Partial<UserProgress>): UserProgress {
  const validRates = [0.7, 0.85, 1.0];
  const speechRate = validRates.includes(Number(parsed.speechRate))
    ? (Number(parsed.speechRate) as 0.7 | 0.85 | 1.0)
    : 0.85;
  return {
    ...INITIAL_PROGRESS,
    ...parsed,
    eyeCareEnabled: parsed.eyeCareEnabled !== false,
    largeFont: parsed.largeFont === true,
    examTargetDate:
      typeof parsed.examTargetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.examTargetDate)
        ? parsed.examTargetDate
        : undefined,
    speechRate,
    hiddenStudioIds: Array.isArray(parsed.hiddenStudioIds) ? parsed.hiddenStudioIds : [],
    categoryCorrectCounts: {
      ...EMPTY_CATEGORY_COUNTS,
      ...(parsed.categoryCorrectCounts || {}),
    },
    categoryTotalCounts: {
      ...EMPTY_CATEGORY_COUNTS,
      ...(parsed.categoryTotalCounts || parsed.categoryCorrectCounts || {}),
    },
    studyDates: Array.isArray(parsed.studyDates) ? parsed.studyDates : [],
    masteredStudyIds: Array.isArray(parsed.masteredStudyIds) ? parsed.masteredStudyIds : [],
    mistakes: Array.isArray(parsed.mistakes)
      ? parsed.mistakes.map((m) => ({ ...m, consecutiveCorrect: m.consecutiveCorrect ?? 0 }))
      : [],
    examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
    unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds) ? parsed.unlockedBadgeIds : [],
    daily: getFreshDaily(parsed.daily),
  };
}

export function loadProgress(): UserProgress {
  if (typeof window === 'undefined') return INITIAL_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return normalizeProgress(parsed);
  } catch {
    return INITIAL_PROGRESS;
  }
}

export function exportProgressJson(progress: UserProgress): string {
  return JSON.stringify(
    {
      app: 'yanchi_chinese_g3',
      version: 2,
      exportedAt: new Date().toISOString(),
      progress,
    },
    null,
    2
  );
}

export function parseImportedProgress(raw: string): UserProgress | null {
  try {
    const data = JSON.parse(raw) as { app?: string; progress?: Partial<UserProgress> } | Partial<UserProgress>;
    if (!data || typeof data !== 'object') return null;
    const candidate =
      'progress' in data && data.progress && typeof data.progress === 'object'
        ? data.progress
        : (data as Partial<UserProgress>);
    if (typeof candidate.xp !== 'number' && !Array.isArray(candidate.masteredStudyIds)) {
      return null;
    }
    return normalizeProgress(candidate);
  } catch {
    return null;
  }
}

export function saveProgress(progress: UserProgress) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function evaluateNewBadges(progress: UserProgress): BadgeDef[] {
  const newlyUnlocked: BadgeDef[] = [];
  for (const badge of BADGES) {
    if (!progress.unlockedBadgeIds.includes(badge.id) && badge.check(progress)) {
      newlyUnlocked.push(badge);
    }
  }
  return newlyUnlocked;
}

export interface ExamDraft {
  title: string;
  questions: QuestionItem[];
  answers: Record<string, string>;
  flaggedIds: string[];
  currentIdx: number;
  remainingSec: number;
  elapsedSec: number;
  savedAt: number;
}

export function saveExamDraft(draft: ExamDraft) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EXAM_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadExamDraft(): ExamDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(EXAM_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ExamDraft>;
    if (
      !parsed ||
      typeof parsed.title !== 'string' ||
      !Array.isArray(parsed.questions) ||
      parsed.questions.length === 0 ||
      typeof parsed.remainingSec !== 'number'
    ) {
      return null;
    }
    return {
      title: parsed.title,
      questions: parsed.questions,
      answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
      flaggedIds: Array.isArray(parsed.flaggedIds) ? parsed.flaggedIds : [],
      currentIdx: Math.min(Math.max(0, parsed.currentIdx ?? 0), parsed.questions.length - 1),
      remainingSec: Math.max(0, parsed.remainingSec),
      elapsedSec: Math.max(0, parsed.elapsedSec ?? 0),
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function clearExamDraft() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(EXAM_DRAFT_KEY);
  } catch {
    // Ignore
  }
}

export function getDaysUntilDate(targetDate?: string): number | null {
  if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return null;
  const [y, m, d] = targetDate.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}
