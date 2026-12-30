import { useCallback, useEffect, useState } from 'react';
import { Award, Eye, Type } from 'lucide-react';
import {
  AppView,
  ExamHistoryItem,
  KnowledgeCategory,
  MistakeRecord,
  PracticeMode,
  QuestionItem,
  UserProgress,
} from './types';
import {
  appendTodayStudyDate,
  EMPTY_CATEGORY_COUNTS,
  evaluateNewBadges,
  getFreshDaily,
  INITIAL_PROGRESS,
  loadProgress,
  saveProgress,
} from './utils/storage';
import { buildMockExam } from './data/questionBank';
import Header from './components/Header';
import HomeView from './components/HomeView';
import StudyView from './components/StudyView';
import PracticeView from './components/PracticeView';
import ExamView from './components/ExamView';
import MistakesView from './components/MistakesView';
import ConfirmDialog from './components/ConfirmDialog';
import ParentReportModal from './components/ParentReportModal';
import EyeCareModal from './components/EyeCareModal';
import OfflineIndicator from './components/OfflineIndicator';
import PWAInstallButton from './components/PWAInstallButton';
import { ScholarStudioModal } from './components/ScholarStudio';
import { getUnlockedStudioIds, SCHOLAR_ITEMS } from './data/scholarStudio';

const EYE_CARE_INTERVAL_SEC = 15 * 60; // 15 minutes

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [studyInitialTab, setStudyInitialTab] = useState<string>('poems');
  const [studyInitialMode, setStudyInitialMode] = useState<'full' | 'cloze'>('full');
  const [practiceInitialMode, setPracticeInitialMode] = useState<PracticeMode>('hub');
  const [retryQuestions, setRetryQuestions] = useState<QuestionItem[] | null>(null);
  const [examAutoStart, setExamAutoStart] = useState<10 | 15 | 20 | 30 | 50 | null>(null);
  const [customExam, setCustomExam] = useState<{ title: string; questions: QuestionItem[] } | null>(null);
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [parentReportOpen, setParentReportOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [eyeCareOpen, setEyeCareOpen] = useState(false);
  const [sessionSec, setSessionSec] = useState(0);
  const [examRunning, setExamRunning] = useState(false);
  const [pendingNav, setPendingNav] = useState<AppView | null>(null);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Sync large-font eye-care reading mode onto root html element
  useEffect(() => {
    document.documentElement.classList.toggle('large-font', progress.largeFont === true);
  }, [progress.largeFont]);

  // 15-minute eye-care break timer
  useEffect(() => {
    if (progress.eyeCareEnabled === false || eyeCareOpen) return;
    const timer = window.setInterval(() => {
      setSessionSec((s) => {
        if (s + 1 >= EYE_CARE_INTERVAL_SEC) {
          setEyeCareOpen(true);
          return 0;
        }
        return s + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [progress.eyeCareEnabled, eyeCareOpen]);

  const showToast = useCallback((text: string) => {
    setToast({ text, key: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const updateProgressWithBadges = useCallback(
    (updater: (prev: UserProgress) => UserProgress) => {
      setProgress((prev) => {
        const prevStudio = new Set(getUnlockedStudioIds(prev));
        const next = updater(prev);
        const newBadges = evaluateNewBadges(next);
        const finalNext =
          newBadges.length > 0
            ? {
                ...next,
                unlockedBadgeIds: [...next.unlockedBadgeIds, ...newBadges.map((b) => b.id)],
              }
            : next;

        const newlyUnlockedStudio = getUnlockedStudioIds(finalNext).filter((id) => !prevStudio.has(id));
        if (newlyUnlockedStudio.length > 0) {
          const itemNames = newlyUnlockedStudio
            .map((id) => SCHOLAR_ITEMS.find((it) => it.id === id)?.name)
            .filter(Boolean)
            .join('、');
          showToast(`书房新添雅玩：${itemNames}！`);
        } else if (newBadges.length > 0) {
          showToast(`解锁新徽章：${newBadges.map((b) => b.title).join('、')}`);
        }
        return finalNext;
      });
    },
    [showToast]
  );

  const handleToggleMastered = (id: string, label: string) => {
    updateProgressWithBadges((prev) => {
      const exists = prev.masteredStudyIds.includes(id);
      if (exists) {
        return {
          ...prev,
          masteredStudyIds: prev.masteredStudyIds.filter((x) => x !== id),
        };
      }
      const daily = getFreshDaily(prev.daily);
      showToast(`太棒了！已掌握 ${label}，+15 积分`);
      return {
        ...prev,
        xp: prev.xp + 15,
        masteredStudyIds: [...prev.masteredStudyIds, id],
        studyDates: appendTodayStudyDate(prev.studyDates),
        daily: { ...daily, studyDone: daily.studyDone + 1 },
      };
    });
  };

  const handleRecordReviewAction = useCallback(() => {
    setProgress((prev) => {
      const daily = getFreshDaily(prev.daily);
      return {
        ...prev,
        studyDates: appendTodayStudyDate(prev.studyDates),
        daily: { ...daily, reviewDone: daily.reviewDone + 1 },
      };
    });
  }, []);

  const handleRecordAnswer = (
    question: QuestionItem,
    isCorrect: boolean,
    userAnswer: string,
    isMistakeRetry = false
  ) => {
    let graduationToast: string | null = null;
    updateProgressWithBadges((prev) => {
      const nextStreak = isCorrect ? prev.streak + 1 : 0;
      const xpGain = isCorrect ? (question.type === 'spelling' ? 20 : 15) : 0;
      const daily = getFreshDaily(prev.daily);
      const prevTotals = { ...EMPTY_CATEGORY_COUNTS, ...(prev.categoryTotalCounts || {}) };

      let nextMistakes = [...prev.mistakes];
      if (isCorrect) {
        const existingIdx = nextMistakes.findIndex((m) => m.questionId === question.id);
        if (isMistakeRetry && existingIdx >= 0) {
          const nextConsecutive = (nextMistakes[existingIdx].consecutiveCorrect || 0) + 1;
          if (nextConsecutive >= 2) {
            nextMistakes.splice(existingIdx, 1);
            graduationToast = '太棒了！连续答对 2 次，彻底消灭 1 道错题！';
          } else {
            nextMistakes[existingIdx] = {
              ...nextMistakes[existingIdx],
              consecutiveCorrect: nextConsecutive,
            };
            graduationToast = '答对 1 次啦！再答对 1 次即可彻底移出错题本！';
          }
        }
      } else {
        const existingIdx = nextMistakes.findIndex((m) => m.questionId === question.id);
        if (existingIdx >= 0) {
          const old = nextMistakes[existingIdx];
          nextMistakes[existingIdx] = {
            ...old,
            wrongAnswer: userAnswer,
            wrongCount: old.wrongCount + 1,
            lastWrongAt: Date.now(),
            consecutiveCorrect: 0,
          };
        } else {
          nextMistakes.unshift({
            questionId: question.id,
            category: question.category,
            prompt: question.prompt,
            context: question.context,
            type: question.type,
            options: question.options,
            answer: question.answer,
            pinyinHint: question.pinyinHint,
            hint: question.hint,
            explanation: question.explanation,
            wrongAnswer: userAnswer,
            wrongCount: 1,
            lastWrongAt: Date.now(),
            consecutiveCorrect: 0,
          });
        }
      }

      return {
        ...prev,
        xp: prev.xp + xpGain,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
        categoryCorrectCounts: {
          ...prev.categoryCorrectCounts,
          [question.category]:
            (prev.categoryCorrectCounts[question.category] || 0) + (isCorrect ? 1 : 0),
        },
        categoryTotalCounts: {
          ...prevTotals,
          [question.category]: (prevTotals[question.category] || 0) + 1,
        },
        studyDates: appendTodayStudyDate(prev.studyDates),
        mistakes: nextMistakes,
        daily: {
          ...daily,
          practiceDone: daily.practiceDone + (isCorrect ? 1 : 0),
          consolidateDone: daily.consolidateDone + (isMistakeRetry && isCorrect ? 1 : 0),
        },
      };
    });
    if (graduationToast) showToast(graduationToast);
  };

  const handleCompleteMatching = (mistakes: number) => {
    const bonus = mistakes === 0 ? 40 : 25;
    showToast(`连连看通关！+${bonus} 积分`);
    updateProgressWithBadges((prev) => {
      const daily = getFreshDaily(prev.daily);
      const prevTotals = { ...EMPTY_CATEGORY_COUNTS, ...(prev.categoryTotalCounts || {}) };
      return {
        ...prev,
        xp: prev.xp + bonus,
        perfectMatches: prev.perfectMatches + 1,
        categoryCorrectCounts: {
          ...prev.categoryCorrectCounts,
          idioms: (prev.categoryCorrectCounts.idioms || 0) + 4,
        },
        categoryTotalCounts: {
          ...prevTotals,
          idioms: (prevTotals.idioms || 0) + 4,
        },
        studyDates: appendTodayStudyDate(prev.studyDates),
        daily: { ...daily, practiceDone: daily.practiceDone + 3 },
      };
    });
  };

  const handleCompleteExam = (
    result: ExamHistoryItem,
    gradedItems: { question: QuestionItem; userAnswer: string; correct: boolean }[]
  ) => {
    const xpGain = Math.max(30, result.correctCount * 10);
    showToast(`交卷完成，得分 ${result.score} 分，+${xpGain} 积分`);
    updateProgressWithBadges((prev) => {
      const daily = getFreshDaily(prev.daily);
      const nextMistakes = [...prev.mistakes];
      const nextCatCounts = { ...prev.categoryCorrectCounts };
      const nextCatTotals = { ...EMPTY_CATEGORY_COUNTS, ...(prev.categoryTotalCounts || {}) };

      for (const item of gradedItems) {
        nextCatTotals[item.question.category] = (nextCatTotals[item.question.category] || 0) + 1;
        if (item.correct) {
          nextCatCounts[item.question.category] =
            (nextCatCounts[item.question.category] || 0) + 1;
          // If the question was in the mistake book and answered correctly in an exam, advance its streak!
          const mIdx = nextMistakes.findIndex((m) => m.questionId === item.question.id);
          if (mIdx >= 0) {
            const nextConsecutive = (nextMistakes[mIdx].consecutiveCorrect || 0) + 1;
            if (nextConsecutive >= 2) {
              nextMistakes.splice(mIdx, 1);
            } else {
              nextMistakes[mIdx] = { ...nextMistakes[mIdx], consecutiveCorrect: nextConsecutive };
            }
          }
        } else {
          const idx = nextMistakes.findIndex((m) => m.questionId === item.question.id);
          if (idx >= 0) {
            nextMistakes[idx] = {
              ...nextMistakes[idx],
              wrongAnswer: item.userAnswer,
              wrongCount: nextMistakes[idx].wrongCount + 1,
              lastWrongAt: Date.now(),
              consecutiveCorrect: 0,
            };
          } else {
            nextMistakes.unshift({
              questionId: item.question.id,
              category: item.question.category,
              prompt: item.question.prompt,
              context: item.question.context,
              type: item.question.type,
              options: item.question.options,
              answer: item.question.answer,
              pinyinHint: item.question.pinyinHint,
              hint: item.question.hint,
              explanation: item.question.explanation,
              wrongAnswer: item.userAnswer,
              wrongCount: 1,
              lastWrongAt: Date.now(),
              consecutiveCorrect: 0,
            });
          }
        }
      }

      return {
        ...prev,
        xp: prev.xp + xpGain,
        totalAnswered: prev.totalAnswered + result.totalQuestions,
        totalCorrect: prev.totalCorrect + result.correctCount,
        categoryCorrectCounts: nextCatCounts,
        categoryTotalCounts: nextCatTotals,
        studyDates: appendTodayStudyDate(prev.studyDates),
        mistakes: nextMistakes,
        examHistory: [result, ...prev.examHistory].slice(0, 20),
        daily: { ...daily, consolidateDone: daily.consolidateDone + 1 },
      };
    });
  };

  const applyNavigate = (nextView: AppView) => {
    if (nextView === 'practice') {
      setPracticeInitialMode('hub');
      setRetryQuestions(null);
    }
    if (nextView === 'study') {
      setStudyInitialMode('full');
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (nextView: AppView) => {
    if (examRunning && view === 'exam' && nextView !== 'exam') {
      setPendingNav(nextView);
      return;
    }
    applyNavigate(nextView);
  };

  const handleStartStudyTab = (tab: string, mode: 'full' | 'cloze' = 'full') => {
    setStudyInitialTab(tab);
    setStudyInitialMode(mode);
    setView('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartPractice = (mode: PracticeMode) => {
    setRetryQuestions(null);
    setPracticeInitialMode(mode);
    setView('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenExam = (count: 10 | 15 | 20 | 30 | 50) => {
    setCustomExam(null);
    setExamAutoStart(count);
    setView('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartMistakeSprintExam = (items: MistakeRecord[]) => {
    const sorted = [...items].sort((a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt);
    const mistakeQs: QuestionItem[] = sorted.slice(0, 20).map((m) => ({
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

    const existingIds = new Set(mistakeQs.map((q) => q.id));
    let combined = [...mistakeQs];
    // Top up to 10 questions from weak categories if fewer than 10 mistakes
    if (combined.length < 10) {
      const primaryCat: KnowledgeCategory | undefined = sorted[0]?.category;
      const supplement = buildMockExam(15, primaryCat).filter((q) => !existingIds.has(q.id));
      combined = [...combined, ...supplement.slice(0, 10 - combined.length)];
    }

    setExamAutoStart(null);
    setCustomExam({
      title: `考前专属错题冲刺卷（${combined.length}题）`,
      questions: combined,
    });
    setView('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetryMistakes = (items: QuestionItem[]) => {
    setRetryQuestions(items);
    setPracticeInitialMode('hub');
    setView('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const spellingMistakes = progress.mistakes.filter((m) => m.category === 'spelling');

  return (
    <div id="app-shell" className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#1A222D]">
      <Header
        currentView={view}
        mistakeCount={progress.mistakes.length}
        onNavigate={handleNavigate}
        onQuickExam={() => {
          if (examRunning && view === 'exam') return;
          handleOpenExam(30);
        }}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 pt-7 pb-28 md:py-10">
        {view === 'home' && (
          <HomeView
            progress={progress}
            onNavigate={handleNavigate}
            onStartPractice={handleStartPractice}
            onStartStudyTab={handleStartStudyTab}
            onOpenExam={handleOpenExam}
            onOpenParentReport={() => setParentReportOpen(true)}
            onOpenStudio={() => setStudioOpen(true)}
            onUpdateExamDate={(date) =>
              setProgress((p) => ({ ...p, examTargetDate: date }))
            }
          />
        )}

        {view === 'study' && (
          <StudyView
            initialTab={studyInitialTab}
            initialMode={studyInitialMode}
            masteredIds={progress.masteredStudyIds}
            speechRate={progress.speechRate ?? 0.85}
            onChangeSpeechRate={(rate) => setProgress((p) => ({ ...p, speechRate: rate }))}
            onToggleMastered={handleToggleMastered}
            onReviewReveal={handleRecordReviewAction}
            onOpenDictation={() => handleStartPractice('dictation')}
          />
        )}

        {view === 'practice' && (
          <PracticeView
            initialMode={practiceInitialMode}
            customQuestions={retryQuestions}
            customTitle={retryQuestions ? '错题双连对重练' : undefined}
            spellingMistakes={spellingMistakes}
            soundEnabled={progress.soundEnabled}
            speechRate={progress.speechRate ?? 0.85}
            streak={progress.streak}
            onToggleSound={() =>
              setProgress((p) => ({ ...p, soundEnabled: !p.soundEnabled }))
            }
            onChangeSpeechRate={(rate) => setProgress((p) => ({ ...p, speechRate: rate }))}
            onRecordAnswer={handleRecordAnswer}
            onCompleteMatching={handleCompleteMatching}
            onClearCustom={() => setRetryQuestions(null)}
          />
        )}

        {view === 'exam' && (
          <ExamView
            autoStartCount={examAutoStart}
            customExam={customExam}
            mistakes={progress.mistakes}
            soundEnabled={progress.soundEnabled}
            speechRate={progress.speechRate ?? 0.85}
            history={progress.examHistory}
            onConsumeAutoStart={() => setExamAutoStart(null)}
            onConsumeCustomExam={() => setCustomExam(null)}
            onStartMistakeSprintExam={handleStartMistakeSprintExam}
            onRunningChange={setExamRunning}
            onRetryWrongQuestions={handleRetryMistakes}
            onCompleteExam={handleCompleteExam}
          />
        )}

        {view === 'mistakes' && (
          <MistakesView
            mistakes={progress.mistakes}
            onRetryMistakes={handleRetryMistakes}
            onStartMistakeSprintExam={handleStartMistakeSprintExam}
            onStartPractice={handleStartPractice}
            onRemoveMistake={(id) =>
              setProgress((p) => ({
                ...p,
                mistakes: p.mistakes.filter((m) => m.questionId !== id),
              }))
            }
            onClearAll={() =>
              setProgress((p) => ({ ...p, mistakes: [] }))
            }
          />
        )}
      </main>

      <footer className="no-print bg-white pb-16 md:pb-0">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#667085]">
          <span className="font-display font-bold text-[#1A222D]">砚池学堂</span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() =>
                setProgress((p) => ({ ...p, largeFont: !p.largeFont }))
              }
              className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
                progress.largeFont ? 'text-[#3D8F00]' : 'text-[#5B6778] hover:text-[#3D8F00]'
              }`}
              aria-pressed={progress.largeFont === true}
            >
              <Type className="w-3.5 h-3.5" />
              大字护眼：{progress.largeFont ? '已开' : '关'}
            </button>
            <PWAInstallButton />
            <button
              type="button"
              onClick={() =>
                setProgress((p) => ({ ...p, eyeCareEnabled: p.eyeCareEnabled === false }))
              }
              className="inline-flex items-center gap-1.5 text-[#5B6778] hover:text-[#3D8F00] transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              护眼提醒：{progress.eyeCareEnabled === false ? '已关' : `开（${Math.floor(sessionSec / 60)}分钟）`}
            </button>
            <button
              type="button"
              onClick={() => setEyeCareOpen(true)}
              className="text-[#3D8F00] font-semibold hover:underline transition-colors"
            >
              立即护眼小憩
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-[#8A94A6] hover:text-[#DC2626] transition-colors"
            >
              重置学习进度
            </button>
          </div>
        </div>
      </footer>

      <OfflineIndicator />

      {/* Toast Notification positioned safely above mobile bottom tab bar */}
      {toast && (
        <div
          key={toast.key}
          role="status"
          className="no-print fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 z-40 px-4 py-3 rounded-2xl bg-[#1A222D] border border-white/10 text-white text-sm font-bold shadow-xl inline-flex items-center gap-2.5 justify-center md:justify-start pop-in"
        >
          <Award className="w-4 h-4 text-[#FF9600] shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}

      <ParentReportModal
        open={parentReportOpen}
        progress={progress}
        onClose={() => setParentReportOpen(false)}
        onStartPractice={handleStartPractice}
        onOpenMistakes={() => handleNavigate('mistakes')}
        onImportProgress={(imported) => {
          setProgress(imported);
          showToast('学习进度备份已成功导入恢复！');
        }}
      />

      <ScholarStudioModal
        open={studioOpen}
        progress={progress}
        onToggleHidden={(id) =>
          setProgress((p) => {
            const hidden = p.hiddenStudioIds || [];
            const nextHidden = hidden.includes(id)
              ? hidden.filter((x) => x !== id)
              : [...hidden, id];
            return { ...p, hiddenStudioIds: nextHidden };
          })
        }
        onClose={() => setStudioOpen(false)}
      />

      <EyeCareModal
        open={eyeCareOpen}
        onContinue={() => {
          setEyeCareOpen(false);
          setSessionSec(0);
        }}
        onDisableReminder={() => {
          setEyeCareOpen(false);
          setProgress((p) => ({ ...p, eyeCareEnabled: false }));
          showToast('已关闭护眼提醒，可随时在页面底部重新开启');
        }}
      />

      <ConfirmDialog
        open={confirmReset}
        title="重置所有学习进度？"
        description="这会清空已累计的积分、背诵打卡、徽章、模拟考记录和错题本，且无法恢复。"
        confirmText="确认重置"
        danger
        onConfirm={() => {
          setProgress(INITIAL_PROGRESS);
          setConfirmReset(false);
          showToast('学习进度已重置');
        }}
        onCancel={() => setConfirmReset(false)}
      />

      <ConfirmDialog
        open={pendingNav !== null}
        title="暂离当前模拟考？"
        description="当前答卷进度已自动保存，稍后回到「模拟测试」可随时继续作答。"
        confirmText="保存并离开"
        cancelText="继续答题"
        onConfirm={() => {
          const target = pendingNav;
          setPendingNav(null);
          setExamRunning(false);
          if (target) applyNavigate(target);
        }}
        onCancel={() => setPendingNav(null)}
      />
    </div>
  );
}
