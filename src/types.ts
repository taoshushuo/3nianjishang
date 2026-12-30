export type AppView = 'home' | 'study' | 'practice' | 'exam' | 'mistakes';

export type KnowledgeCategory =
  | 'poetry'
  | 'excerpts'
  | 'polyphonic'
  | 'lookalike'
  | 'idioms'
  | 'sentences'
  | 'spelling'
  | 'reading';

export type PracticeMode =
  | 'hub'
  | 'poetry'
  | 'excerpts'
  | 'polyphonic'
  | 'lookalike'
  | 'idioms'
  | 'matching'
  | 'sentences'
  | 'reading'
  | 'spelling'
  | 'dictation'
  | 'charDictation'
  | 'proofread'
  | 'tilebuilder'
  | 'sentenceLab'
  | 'wordContext';

export type QuestionType = 'choice' | 'spelling';

export interface QuestionItem {
  id: string;
  category: KnowledgeCategory;
  type: QuestionType;
  prompt: string;
  context?: string;
  highlight?: string;
  subLabel?: string;
  options?: string[];
  answer: string;
  pinyinHint?: string;
  hint?: string;
  explanation: string;
}

export interface MistakeRecord {
  questionId: string;
  category: KnowledgeCategory;
  prompt: string;
  context?: string;
  type: QuestionType;
  options?: string[];
  answer: string;
  pinyinHint?: string;
  hint?: string;
  explanation: string;
  wrongAnswer: string;
  wrongCount: number;
  lastWrongAt: number;
  consecutiveCorrect?: number;
}

export interface ExamHistoryItem {
  id: string;
  title: string;
  score: number;
  totalQuestions: number;
  correctCount: number;
  durationSec: number;
  completedAt: number;
  categoryStats: Record<KnowledgeCategory, { correct: number; total: number }>;
}

export interface RankTier {
  level: number;
  title: string;
  minXp: number;
  maxXp: number;
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  check: (progress: UserProgress) => boolean;
}

export interface DailyActivity {
  date: string;
  studyDone: number;
  reviewDone: number;
  practiceDone: number;
  consolidateDone: number;
}

export interface UserProgress {
  xp: number;
  streak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  soundEnabled: boolean;
  eyeCareEnabled?: boolean;
  largeFont?: boolean;
  examTargetDate?: string;
  speechRate?: 0.7 | 0.85 | 1.0;
  hiddenStudioIds?: string[];
  masteredStudyIds: string[];
  categoryCorrectCounts: Record<KnowledgeCategory, number>;
  categoryTotalCounts?: Record<KnowledgeCategory, number>;
  studyDates?: string[];
  mistakes: MistakeRecord[];
  examHistory: ExamHistoryItem[];
  unlockedBadgeIds: string[];
  perfectMatches: number;
  daily?: DailyActivity;
}

export const CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  poetry: '古诗文与日积月累',
  excerpts: '课文必默片段',
  polyphonic: '多音字辨析',
  lookalike: '形近字辨析',
  idioms: '四字词与语文园地',
  sentences: '句子与标点',
  spelling: '看拼音写词语',
  reading: '阅读·品质·口语交际',
};
