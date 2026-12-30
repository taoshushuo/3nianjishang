import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  Lightbulb,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  KnowledgeCategory,
  MistakeRecord,
  PracticeMode,
  QuestionItem,
} from '../types';
import {
  buildMatchingSet,
  buildPracticeSession,
  getCategoryQuestionCount,
  MatchPair,
  shuffle,
} from '../data/questionBank';
import { playSound, speakChinese } from '../utils/audio';
import DictationStudio from './DictationStudio';
import CharDictationMode from './CharDictationMode';
import { ProofreadDrill, TileBuilderDrill } from './InteractiveDrills';
import SentenceLabDrill from './SentenceLabDrill';
import WordContextDrill from './WordContextDrill';
import HandwritingPad from './HandwritingPad';
import EmptyState from './EmptyState';
import ConfirmDialog from './ConfirmDialog';
import MilestoneBurst from './MilestoneBurst';

interface PracticeViewProps {
  initialMode?: PracticeMode;
  customQuestions?: QuestionItem[] | null;
  customTitle?: string;
  spellingMistakes?: MistakeRecord[];
  soundEnabled: boolean;
  speechRate?: 0.7 | 0.85 | 1.0;
  streak: number;
  onToggleSound: () => void;
  onChangeSpeechRate?: (rate: 0.7 | 0.85 | 1.0) => void;
  onRecordAnswer: (question: QuestionItem, isCorrect: boolean, userAnswer: string, isMistakeRetry?: boolean) => void;
  onCompleteMatching: (mistakes: number) => void;
  onClearCustom: () => void;
}

const GAME_CARDS: {
  mode: PracticeMode;
  title: string;
  subtitle: string;
  category?: KnowledgeCategory;
}[] = [
  {
    mode: 'poetry',
    title: '飞花令诗词与古文',
    subtitle: '10 首古诗 · 10 句名言 · 《司马光》',
    category: 'poetry',
  },
  {
    mode: 'excerpts',
    title: '课文必默片段闯关',
    subtitle: '《秋天的雨》·《大自然的声音》',
    category: 'excerpts',
  },
  {
    mode: 'polyphonic',
    title: '多音字听音辨读',
    subtitle: '36 组必考多音字',
    category: 'polyphonic',
  },
  {
    mode: 'lookalike',
    title: '形近字火眼金睛',
    subtitle: '60 组易混形近字',
    category: 'lookalike',
  },
  {
    mode: 'idioms',
    title: '四字词与语文园地',
    subtitle: '四季词 · 偏旁 · 特殊结构 · 95 词',
    category: 'idioms',
  },
  {
    mode: 'matching',
    title: '知识连连看',
    subtitle: '人物品质 · 读书吧 · 词语 · 偏旁',
  },
  {
    mode: 'sentences',
    title: '句子·标点·病句诊所',
    subtitle: '标点 · 病句 · 仿写 · 顶真 · 扩缩句',
    category: 'sentences',
  },
  {
    mode: 'reading',
    title: '阅读·品质·口语交际',
    subtitle: '课文特点 · 10 人物 · 快乐读书吧',
    category: 'reading',
  },
  {
    mode: 'spelling',
    title: '看拼音写词语',
    subtitle: '82 个历年考过的听写词',
    category: 'spelling',
  },
];

type RoundSize = 10 | 20 | 30 | 'all';
type MatchTheme = 'mixed' | 'characters' | 'stories' | 'patterns' | 'radicals';

export default function PracticeView({
  initialMode = 'hub',
  customQuestions = null,
  customTitle,
  spellingMistakes = [],
  soundEnabled,
  speechRate = 0.85,
  streak,
  onToggleSound,
  onChangeSpeechRate,
  onRecordAnswer,
  onCompleteMatching,
  onClearCustom,
}: PracticeViewProps) {
  const [mode, setMode] = useState<PracticeMode>(customQuestions ? 'poetry' : initialMode);
  const [roundSize, setRoundSize] = useState<RoundSize>(10);
  const [questions, setQuestions] = useState<QuestionItem[]>(customQuestions || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [spellingInput, setSpellingInput] = useState('');
  const [spellingInputMode, setSpellingInputMode] = useState<'handwrite' | 'keyboard'>('handwrite');
  const [handwriteRevealed, setHandwriteRevealed] = useState(false);
  const [hasHandwriteInk, setHasHandwriteInk] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ correct: boolean; userAnswer: string } | null>(null);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [roundXp, setRoundXp] = useState(0);
  const [finished, setFinished] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [burst, setBurst] = useState<{ key: number; label: string }>({ key: 0, label: '' });
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Matching game state
  const [matchTheme, setMatchTheme] = useState<MatchTheme>('mixed');
  const [matchPairs, setMatchPairs] = useState<MatchPair[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchWrongFlash, setMatchWrongFlash] = useState<{ left: string; right: string } | null>(null);
  const [matchMistakes, setMatchMistakes] = useState(0);

  const isCustomRetry = !!(customQuestions && customQuestions.length > 0);

  const poolCounts = useMemo(() => {
    const map: Record<string, number> = {};
    GAME_CARDS.forEach((c) => {
      if (c.category) map[c.mode] = getCategoryQuestionCount(c.category);
    });
    return map;
  }, []);

  useEffect(() => {
    if (customQuestions && customQuestions.length > 0) {
      setQuestions(customQuestions);
      setCurrentIndex(0);
      setSelectedOption(null);
      setSpellingInput('');
      setHandwriteRevealed(false);
      setHasHandwriteInk(false);
      setShowHint(false);
      setFeedback(null);
      setRoundCorrect(0);
      setRoundXp(0);
      setFinished(false);
      setMode('poetry');
      return;
    }
    if (initialMode !== 'hub') {
      startMode(initialMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode, customQuestions]);

  const rightOptions = useMemo(() => shuffle(matchPairs), [matchPairs]);

  const startMode = (nextMode: PracticeMode, theme: MatchTheme = 'mixed', sizeOverride?: RoundSize) => {
    playSound('click', soundEnabled);
    setMode(nextMode);
    setCurrentIndex(0);
    setSelectedOption(null);
    setSpellingInput('');
    setHandwriteRevealed(false);
    setHasHandwriteInk(false);
    setShowHint(false);
    setFeedback(null);
    setRoundCorrect(0);
    setRoundXp(0);
    setFinished(false);

    if (nextMode === 'matching') {
      setMatchTheme(theme);
      setMatchPairs(buildMatchingSet(theme));
      setSelectedLeft(null);
      setMatchedIds([]);
      setMatchWrongFlash(null);
      setMatchMistakes(0);
      return;
    }

    if (
      nextMode === 'dictation' ||
      nextMode === 'charDictation' ||
      nextMode === 'proofread' ||
      nextMode === 'tilebuilder' ||
      nextMode === 'sentenceLab' ||
      nextMode === 'wordContext'
    ) {
      return;
    }

    if (nextMode !== 'hub') {
      const cat = nextMode as KnowledgeCategory;
      const chosenSize = sizeOverride ?? roundSize;
      setQuestions(buildPracticeSession(cat, chosenSize));
    }
  };

  const exitToHub = () => {
    setConfirmExit(false);
    if (isCustomRetry) onClearCustom();
    setMode('hub');
    setFinished(false);
    setQuestions([]);
  };

  const requestExit = () => {
    const isActiveQuiz =
      mode !== 'hub' &&
      mode !== 'matching' &&
      mode !== 'dictation' &&
      mode !== 'charDictation' &&
      mode !== 'proofread' &&
      mode !== 'tilebuilder' &&
      mode !== 'sentenceLab' &&
      mode !== 'wordContext' &&
      !finished &&
      currentIndex > 0;
    if (isActiveQuiz) {
      setConfirmExit(true);
    } else {
      exitToHub();
    }
  };

  const currentQuestion = questions[currentIndex];

  const maybeCelebrateStreak = () => {
    const nextStreak = streak + 1;
    if (nextStreak === 5 || (nextStreak >= 10 && nextStreak % 10 === 0)) {
      setBurst({ key: Date.now(), label: `连对 ${nextStreak} 题！` });
    }
  };

  const handleSubmitChoice = (option: string) => {
    if (feedback || !currentQuestion) return;
    const correct = option === currentQuestion.answer;
    setSelectedOption(option);
    setFeedback({ correct, userAnswer: option });
    if (correct) {
      playSound('correct', soundEnabled);
      setRoundCorrect((c) => c + 1);
      setRoundXp((x) => x + 15);
      maybeCelebrateStreak();
    } else {
      playSound('wrong', soundEnabled);
    }
    onRecordAnswer(currentQuestion, correct, option, isCustomRetry);
  };

  const handleSubmitSpelling = () => {
    if (feedback || !currentQuestion) return;
    const cleaned = spellingInput.trim();
    if (!cleaned) return;
    const correct = cleaned === currentQuestion.answer;
    setFeedback({ correct, userAnswer: cleaned });
    if (correct) {
      playSound('correct', soundEnabled);
      setRoundCorrect((c) => c + 1);
      setRoundXp((x) => x + 20);
      maybeCelebrateStreak();
    } else {
      playSound('wrong', soundEnabled);
    }
    onRecordAnswer(currentQuestion, correct, cleaned, isCustomRetry);
  };

  const handleJudgeHandwriting = (correct: boolean) => {
    if (feedback || !currentQuestion) return;
    const userAnswer = correct ? currentQuestion.answer : '手写有错字';
    setFeedback({ correct, userAnswer });
    if (correct) {
      playSound('correct', soundEnabled);
      setRoundCorrect((c) => c + 1);
      setRoundXp((x) => x + 20);
      maybeCelebrateStreak();
    } else {
      playSound('wrong', soundEnabled);
    }
    onRecordAnswer(currentQuestion, correct, userAnswer, isCustomRetry);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
      playSound('fanfare', soundEnabled);
      return;
    }
    setCurrentIndex((i) => i + 1);
    setSelectedOption(null);
    setSpellingInput('');
    setHandwriteRevealed(false);
    setHasHandwriteInk(false);
    setShowHint(false);
    setFeedback(null);
  };

  useEffect(() => {
    const isQuizActive =
      mode !== 'hub' &&
      mode !== 'matching' &&
      mode !== 'dictation' &&
      mode !== 'charDictation' &&
      mode !== 'proofread' &&
      mode !== 'tilebuilder' &&
      mode !== 'sentenceLab' &&
      mode !== 'wordContext' &&
      !finished &&
      !confirmExit &&
      !!currentQuestion;
    if (!isQuizActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (feedback) {
        if (e.key === 'Enter' || (!inInput && e.key === ' ')) {
          e.preventDefault();
          handleNext();
        }
        return;
      }

      if (inInput) return;

      if (currentQuestion.type === 'choice' && currentQuestion.options) {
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
        if (idx !== undefined && currentQuestion.options[idx]) {
          e.preventDefault();
          handleSubmitChoice(currentQuestion.options[idx]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, finished, confirmExit, currentQuestion, feedback, currentIndex, questions.length]);

  const handleMatchRight = (pairId: string) => {
    if (!selectedLeft || matchedIds.includes(pairId)) return;
    if (selectedLeft === pairId) {
      playSound('correct', soundEnabled);
      const nextMatched = [...matchedIds, pairId];
      setMatchedIds(nextMatched);
      setSelectedLeft(null);
      setRoundXp((x) => x + 15);
      if (nextMatched.length === matchPairs.length) {
        setFinished(true);
        playSound('fanfare', soundEnabled);
        onCompleteMatching(matchMistakes);
      }
    } else {
      playSound('wrong', soundEnabled);
      setMatchMistakes((m) => m + 1);
      setMatchWrongFlash({ left: selectedLeft, right: pairId });
      setTimeout(() => {
        setMatchWrongFlash(null);
        setSelectedLeft(null);
      }, 450);
    }
  };

  // HUB
  if (mode === 'hub') {
    const HANDS_ON_MODES: { mode: PracticeMode; tag: string; title: string; cta: string }[] = [
      {
        mode: 'charDictation',
        tag: '语音播报 · 田字格',
        title: '生字听写拼写',
        cta: '开始听写',
      },
      {
        mode: 'dictation',
        tag: '纸笔联动 · 可打印 A4',
        title: '语音报听写教室',
        cta: '进入报听写',
      },
      {
        mode: 'proofread',
        tag: '修改符号实战',
        title: '修改病句互动诊所',
        cta: '开始改病句',
      },
      {
        mode: 'tilebuilder',
        tag: '古诗与课文',
        title: '选字拼句',
        cta: '开始拼句子',
      },
      {
        mode: 'sentenceLab',
        tag: '仿写 · 扩缩 · 改句',
        title: '句型转换拼句',
        cta: '开始练句型',
      },
      {
        mode: 'wordContext',
        tag: '组词 · 语境填空',
        title: '生字组词与造句',
        cta: '开始闯关',
      },
    ];

    return (
      <div className="space-y-11 pop-in">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-[#46A302]">闯关练兵场</p>
            <h1 className="mt-1.5 font-display text-3xl sm:text-[34px] font-bold text-[#1A222D] tracking-tight">
              十五大关卡全覆盖
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#EBF0F5] rounded-2xl">
              {([10, 20, 30, 'all'] as RoundSize[]).map((sz) => (
                <button
                  key={String(sz)}
                  type="button"
                  onClick={() => setRoundSize(sz)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${
                    roundSize === sz
                      ? 'bg-white text-[#1A222D] shadow-sm'
                      : 'text-[#5B6778] hover:text-[#1A222D]'
                  }`}
                >
                  {sz === 'all' ? '全部通关' : `${sz} 题`}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onToggleSound}
              className="duo-btn-white px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#58CC02]" /> : <VolumeX className="w-4 h-4 text-[#8A94A6]" />}
              {soundEnabled ? '音效开' : '静音'}
            </button>
          </div>
        </div>

        {/* Featured 4 Real-Exam Hands-On Modes */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#1A222D]">实战动手专区</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {HANDS_ON_MODES.map((item) => (
              <button
                key={item.mode}
                type="button"
                onClick={() => startMode(item.mode)}
                className="duo-card-interactive bg-[#F4FBE9] border-[#58CC02]/35 hover:border-[#58CC02] p-5 text-left flex flex-col justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-[#46A302]">{item.tag}</div>
                  <h3 className="mt-2 font-display text-lg font-bold text-[#1A222D] group-hover:text-[#3E8E00] transition-colors">
                    {item.title}
                  </h3>
                </div>
                <div className="mt-5 flex items-center justify-between text-sm font-bold text-[#46A302]">
                  <span>{item.cta}</span>
                  <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Core 9 Full-Coverage Levels */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#1A222D]">九大知识闯关</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {GAME_CARDS.map((card, index) => {
              const totalInPool = poolCounts[card.mode];
              const sizeLabel =
                card.mode === 'matching'
                  ? '5 主题 · 每局 6 组'
                  : `题库 ${totalInPool} 题`;
              return (
                <button
                  key={card.mode}
                  type="button"
                  onClick={() => startMode(card.mode)}
                  className="duo-card-interactive p-6 text-left flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#8A94A6]">
                      <span className="font-mono font-bold tabular-nums text-[#1899D6]">
                        关卡 0{index + 1}
                      </span>
                      <span className="tabular-nums font-medium">{sizeLabel}</span>
                    </div>
                    <h3 className="mt-3 font-display text-xl font-bold text-[#1A222D] group-hover:text-[#1899D6] transition-colors">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#5B6778] leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center justify-between text-sm font-bold text-[#1899D6]">
                    <span>
                      {card.mode === 'matching'
                        ? '开始配对消除'
                        : roundSize === 'all'
                        ? `挑战全部 ${totalInPool} 题`
                        : `挑战 ${Math.min(roundSize, totalInPool)} 题`}
                    </span>
                    <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  if (mode === 'dictation') {
    return (
      <DictationStudio
        soundEnabled={soundEnabled}
        speechRate={speechRate}
        onChangeSpeechRate={onChangeSpeechRate}
        spellingMistakes={spellingMistakes}
        onRecordAnswer={onRecordAnswer}
        onExit={exitToHub}
      />
    );
  }

  if (mode === 'charDictation') {
    return (
      <CharDictationMode
        soundEnabled={soundEnabled}
        speechRate={speechRate}
        onChangeSpeechRate={onChangeSpeechRate}
        spellingMistakes={spellingMistakes}
        onRecordAnswer={onRecordAnswer}
        onExit={exitToHub}
      />
    );
  }

  if (mode === 'proofread') {
    return (
      <ProofreadDrill
        soundEnabled={soundEnabled}
        onRecordAnswer={onRecordAnswer}
        onExit={exitToHub}
      />
    );
  }

  if (mode === 'tilebuilder') {
    return (
      <TileBuilderDrill
        soundEnabled={soundEnabled}
        onRecordAnswer={onRecordAnswer}
        onExit={exitToHub}
      />
    );
  }

  if (mode === 'sentenceLab') {
    return (
      <SentenceLabDrill
        soundEnabled={soundEnabled}
        onRecordAnswer={onRecordAnswer}
        onExit={exitToHub}
      />
    );
  }

  if (mode === 'wordContext') {
    return (
      <WordContextDrill
        soundEnabled={soundEnabled}
        speechRate={speechRate}
        onRecordAnswer={onRecordAnswer}
        onExit={exitToHub}
      />
    );
  }

  // FINISHED SUMMARY
  if (finished) {
    const total = mode === 'matching' ? matchPairs.length : questions.length;
    const scoreText =
      mode === 'matching'
        ? `失误 ${matchMistakes} 次`
        : `${roundCorrect} / ${total} 题正确`;
    return (
      <div className="max-w-xl mx-auto duo-card p-8 sm:p-11 text-center pop-in">
        <div className="w-16 h-16 rounded-3xl bg-[#F0FBE5] text-[#46A302] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="mt-5 font-display text-3xl font-bold text-[#1A222D]">本轮闯关完成！</h2>
        <p className="mt-3 text-[15px] leading-[1.8] text-[#5B6778] tabular-nums">
          {scoreText} · 收获 <span className="font-bold text-[#46A302]">+{roundXp}</span> 成长积分
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          {!isCustomRetry && (
            <button
              type="button"
              onClick={() => startMode(mode, matchTheme)}
              className="duo-btn-green px-6 py-3 text-sm inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              再来一轮
            </button>
          )}
          <button
            type="button"
            onClick={exitToHub}
            className="duo-btn-white px-6 py-3 text-sm"
          >
            返回关卡列表
          </button>
        </div>
      </div>
    );
  }

  // MATCHING BOARD
  if (mode === 'matching') {
    return (
      <div className="space-y-6 pop-in">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={exitToHub}
            className="duo-btn-white px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            返回关卡
          </button>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EBF0F5] rounded-2xl overflow-x-auto">
            {[
              { id: 'mixed' as MatchTheme, label: '综合' },
              { id: 'characters' as MatchTheme, label: '人物品质' },
              { id: 'stories' as MatchTheme, label: '读书与课文' },
              { id: 'patterns' as MatchTheme, label: '词语与四季' },
              { id: 'radicals' as MatchTheme, label: '偏旁归类' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => startMode('matching', t.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${
                  matchTheme === t.id
                    ? 'bg-white text-[#1A222D] shadow-sm'
                    : 'text-[#5B6778] hover:text-[#1A222D]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="text-xs font-bold text-[#5B6778] tabular-nums">
            已配对 <span className="text-[#46A302]">{matchedIds.length}</span> / {matchPairs.length} · 失误 {matchMistakes}
          </div>
        </div>

        <div className="duo-card p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            <div className="space-y-3">
              {matchPairs.map((pair) => {
                const isMatched = matchedIds.includes(pair.id);
                const isSelected = selectedLeft === pair.id;
                const isWrong = matchWrongFlash?.left === pair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={isMatched}
                    onClick={() => {
                      playSound('click', soundEnabled);
                      setSelectedLeft(pair.id);
                    }}
                    className={`w-full min-h-[56px] px-4 py-3.5 text-left rounded-2xl border-2 border-b-4 text-[15px] sm:text-base font-semibold transition-all active:translate-y-[2px] active:border-b-2 flex items-center justify-between gap-2 ${
                      isMatched
                        ? 'bg-[#F0FBE5] border-[#58CC02]/40 border-b-2 text-[#3E8E00] opacity-70'
                        : isWrong
                        ? 'bg-[#FFF0F0] border-[#FF4B4B] text-[#DC2626] shake-x'
                        : isSelected
                        ? 'bg-[#EFF9FF] border-[#1CB0F6] text-[#0E7EB3]'
                        : 'bg-white border-[#E5E9F0] text-[#1A222D] hover:border-[#1CB0F6]/60'
                    }`}
                  >
                    <span className="font-display font-bold">{pair.left}</span>
                    <span className="text-xs font-medium text-[#8A94A6] shrink-0">
                      {isMatched ? '✓ 已匹配' : pair.groupLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              {rightOptions.map((pair) => {
                const isMatched = matchedIds.includes(pair.id);
                const isWrong = matchWrongFlash?.right === pair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={isMatched || !selectedLeft}
                    onClick={() => handleMatchRight(pair.id)}
                    className={`w-full min-h-[56px] px-4 py-3.5 text-left rounded-2xl border-2 border-b-4 text-[15px] sm:text-base font-medium transition-all active:translate-y-[2px] active:border-b-2 flex items-center justify-between gap-2 ${
                      isMatched
                        ? 'bg-[#F0FBE5] border-[#58CC02]/40 border-b-2 text-[#3E8E00] opacity-70'
                        : isWrong
                        ? 'bg-[#FFF0F0] border-[#FF4B4B] text-[#DC2626] shake-x'
                        : selectedLeft
                        ? 'bg-white border-[#CBD5E1] text-[#1A222D] hover:border-[#1CB0F6] hover:bg-[#EFF9FF]'
                        : 'bg-[#F7F9FB] border-[#E5E9F0] border-b-2 text-[#8A94A6]'
                    }`}
                  >
                    <span className="leading-relaxed">{pair.right}</span>
                    {isMatched && <span className="text-xs font-bold">✓</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // LOADING / EMPTY STATE
  if (!currentQuestion) {
    return (
      <div className="max-w-2xl mx-auto duo-card p-6 sm:p-10 pop-in">
        <EmptyState
          variant="loading"
          title="正在为你挑选本轮考题…"
          description="请稍等片刻，马上进入闯关答题。如果长时间未加载，可返回关卡列表重新进入。"
          actionLabel="返回关卡列表"
          onAction={exitToHub}
        />
      </div>
    );
  }

  const progressPct = Math.round(((currentIndex + (feedback ? 1 : 0)) / questions.length) * 100);
  const answerChars = currentQuestion.answer.split('');

  return (
    <div className="max-w-3xl mx-auto space-y-6 pop-in">
      {/* Top Progress Header (Duolingo style) */}
      <div className="flex items-center gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={requestExit}
          className="duo-btn-white p-2.5 text-[#5B6778] shrink-0"
          aria-label="返回关卡列表"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 duo-progress-track h-3.5">
          <div
            className="h-full bg-[#58CC02] duo-progress-fill transition-all duration-300"
            style={{ width: `${Math.max(4, progressPct)}%` }}
          />
        </div>

        <div className="flex items-center gap-3 text-xs font-bold text-[#5B6778] tabular-nums shrink-0">
          <span className="inline-flex items-center gap-1 text-[#E58000]">
            <Flame className="w-4 h-4 fill-[#FF9600] text-[#FF9600]" />
            {streak}
          </span>
          <span>
            {currentIndex + 1}/{questions.length}
          </span>
          <button
            type="button"
            onClick={onToggleSound}
            className="p-1.5 rounded-xl text-[#5B6778] hover:text-[#1A222D] hover:bg-[#EBF0F5] transition-colors"
            aria-label="切换音效"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Question Card (swipe left after feedback to advance on mobile) */}
      <div
        className="duo-card p-6 sm:p-9"
        onTouchStart={(e) => {
          if (e.touches.length !== 1) return;
          touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current || !feedback) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (dx < -65 && Math.abs(dy) < 50) {
            handleNext();
          }
        }}
      >
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#8A94A6]">
          <span className="text-[#1899D6]">
            {customTitle ? customTitle : CATEGORY_LABELS[currentQuestion.category]}
            {currentQuestion.subLabel ? ` · ${currentQuestion.subLabel}` : ''}
          </span>
          {currentQuestion.type === 'spelling' && (
            <button
              type="button"
              onClick={() => speakChinese(currentQuestion.answer, speechRate)}
              className="inline-flex items-center gap-1.5 text-[#1899D6] hover:text-[#0E7EB3] transition-colors"
            >
              <Volume2 className="w-4 h-4" />
              听词语读音
            </button>
          )}
        </div>

        <h2 className="mt-3.5 text-lg sm:text-[22px] font-bold text-[#1A222D] leading-[1.65]">
          {currentQuestion.prompt}
        </h2>

        {currentQuestion.context && (
          <div className="mt-5 rounded-2xl bg-[#F7F9FB] px-6 py-5 font-display text-xl sm:text-2xl font-bold text-[#1A222D] text-center leading-[1.9] tracking-[0.04em]">
            {currentQuestion.highlight
              ? currentQuestion.context.split('').map((ch, idx) => (
                  <span
                    key={idx}
                    className={
                      ch === currentQuestion.highlight
                        ? 'text-[#1899D6] underline decoration-2 underline-offset-4'
                        : ''
                    }
                  >
                    {ch}
                  </span>
                ))
              : currentQuestion.context}
          </div>
        )}

        {currentQuestion.type === 'choice' && currentQuestion.options && (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQuestion.options.map((opt, idx) => {
              const letter = ['A', 'B', 'C', 'D'][idx] || '';
              const isSelected = selectedOption === opt;
              const isRightAnswer = opt === currentQuestion.answer;
              let styleClass =
                'bg-white border-[#E5E9F0] text-[#1A222D] hover:border-[#1CB0F6] hover:bg-[#F5FBFF]';
              if (feedback) {
                if (isRightAnswer) {
                  styleClass = 'bg-[#F0FBE5] border-[#58CC02] text-[#3E8E00]';
                } else if (isSelected && !feedback.correct) {
                  styleClass = 'bg-[#FFF0F0] border-[#FF4B4B] text-[#DC2626]';
                } else {
                  styleClass = 'bg-[#F7F9FB] border-[#ECEFF4] border-b-2 text-[#94A3B8]';
                }
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={!!feedback}
                  onClick={() => handleSubmitChoice(opt)}
                  className={`min-h-[58px] px-4 py-3.5 rounded-2xl border-2 border-b-4 text-left text-[15px] sm:text-base font-semibold transition-all active:translate-y-[2px] active:border-b-2 flex items-center gap-3 ${styleClass}`}
                >
                  <span className="w-7 h-7 rounded-xl bg-black/[0.04] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {letter}
                  </span>
                  <span className="leading-[1.55]">{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {currentQuestion.type === 'spelling' && (
          <div className="mt-6 flex flex-col items-center">
            {/* Switch between Handwriting Pad (anti-IME) and Keyboard */}
            <div className="mb-5 flex items-center gap-1 p-1 bg-[#EBF0F5] rounded-2xl">
              <button
                type="button"
                disabled={!!feedback}
                onClick={() => {
                  setSpellingInputMode('handwrite');
                  setHandwriteRevealed(false);
                }}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all ${
                  spellingInputMode === 'handwrite' ? 'bg-white text-[#1A222D] shadow-sm' : 'text-[#5B6778]'
                }`}
              >
                手写田字格（防联想）
              </button>
              <button
                type="button"
                disabled={!!feedback}
                onClick={() => setSpellingInputMode('keyboard')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all ${
                  spellingInputMode === 'keyboard' ? 'bg-white text-[#1A222D] shadow-sm' : 'text-[#5B6778]'
                }`}
              >
                键盘打字
              </button>
            </div>

            <div className="font-mono text-2xl sm:text-3xl font-bold tracking-widest text-[#1899D6] mb-5">
              {currentQuestion.pinyinHint}
            </div>

            {spellingInputMode === 'handwrite' ? (
              <div className="w-full flex flex-col items-center gap-5">
                <HandwritingPad
                  word={currentQuestion.answer}
                  showFirstHint={showHint}
                  revealed={handwriteRevealed || !!feedback}
                  disabled={handwriteRevealed || !!feedback}
                  onHasAnyInkChange={setHasHandwriteInk}
                />

                {!feedback && !handwriteRevealed && (
                  <div className="w-full max-w-md flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B6778] hover:text-[#1899D6] transition-colors"
                    >
                      <Lightbulb className="w-4 h-4 text-[#FF9600]" />
                      {showHint ? '已显示第 1 字淡影提示' : '第 1 字描红提示'}
                    </button>
                    <button
                      type="button"
                      disabled={!hasHandwriteInk}
                      onClick={() => setHandwriteRevealed(true)}
                      className="duo-btn-green px-6 py-2.5 text-sm disabled:opacity-45"
                    >
                      写好了，对照标准字
                    </button>
                  </div>
                )}

                {!feedback && handwriteRevealed && (
                  <div className="w-full max-w-md flex flex-col sm:flex-row items-center justify-center gap-3 pt-1 pop-in">
                    <button
                      type="button"
                      onClick={() => handleJudgeHandwriting(true)}
                      className="w-full sm:flex-1 duo-btn-green py-3 px-4 text-sm inline-flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      每一笔都写对啦（+20分）
                    </button>
                    <button
                      type="button"
                      onClick={() => handleJudgeHandwriting(false)}
                      className="w-full sm:flex-1 py-3 px-4 text-sm font-bold text-[#DC2626] bg-[#FFF0F0] border-2 border-[#FF4B4B]/40 border-b-4 hover:bg-[#FFE4E4] rounded-2xl inline-flex items-center justify-center gap-1.5 transition-all active:translate-y-[2px] active:border-b-2"
                    >
                      <XCircle className="w-4 h-4" />
                      写错笔画，收进错题本
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-center gap-3">
                  {answerChars.map((_, idx) => {
                    const typedChar = spellingInput[idx] || '';
                    return (
                      <div
                        key={idx}
                        className={`tianzige w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 flex items-center justify-center font-display text-3xl sm:text-4xl font-bold ${
                          feedback
                            ? feedback.correct
                              ? 'border-[#58CC02] text-[#3E8E00]'
                              : 'border-[#FF4B4B] text-[#DC2626]'
                            : 'border-[#E11D48]/50 text-[#1A222D]'
                        }`}
                      >
                        {feedback && !feedback.correct ? currentQuestion.answer[idx] : typedChar}
                      </div>
                    );
                  })}
                </div>

                {!feedback && (
                  <div className="mt-6 w-full max-w-sm flex flex-col gap-3.5">
                    <input
                      type="text"
                      value={spellingInput}
                      onChange={(e) => setSpellingInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSubmitSpelling();
                      }}
                      placeholder={`请输入 ${answerChars.length} 个汉字`}
                      className="w-full px-4 py-3 text-center text-lg bg-[#F7F9FB] border-2 border-[#E5E9F0] rounded-2xl focus:outline-none focus:bg-white focus:border-[#1CB0F6] transition-colors"
                      autoFocus
                    />
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setShowHint(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B6778] hover:text-[#1899D6]"
                      >
                        <Lightbulb className="w-4 h-4 text-[#FF9600]" />
                        {showHint && currentQuestion.hint ? currentQuestion.hint : '显示提示'}
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmitSpelling}
                        disabled={!spellingInput.trim()}
                        className="duo-btn-green px-6 py-2.5 text-sm disabled:opacity-45"
                      >
                        提交答案
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {feedback && (
          <div
            className={`mt-7 sticky bottom-[76px] md:static z-20 rounded-2xl border-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg md:shadow-none ${
              feedback.correct
                ? 'bg-[#F0FBE5] border-[#58CC02]/40 celebrate-pop'
                : 'bg-[#FFF0F0] border-[#FF4B4B]/40 shake-x'
            }`}
          >
            <div className="flex items-start gap-3">
              {feedback.correct ? (
                <CheckCircle2 className="w-6 h-6 text-[#46A302] shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-6 h-6 text-[#DC2626] shrink-0 mt-0.5" />
              )}
              <div>
                <div
                  className={`text-base font-bold ${
                    feedback.correct ? 'text-[#3E8E00]' : 'text-[#DC2626]'
                  }`}
                >
                  {feedback.correct
                    ? streak >= 3
                      ? `太棒啦！连对 ${streak} 题，+${currentQuestion.type === 'spelling' ? 20 : 15} 积分`
                      : `答对啦！真厉害，+${currentQuestion.type === 'spelling' ? 20 : 15} 积分`
                    : `差一点就对啦！正确答案是「${currentQuestion.answer}」`}
                </div>
                <p className="mt-1.5 text-sm leading-[1.85] text-[#364152]">
                  {currentQuestion.explanation}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="duo-btn-green px-6 py-3 text-sm whitespace-nowrap shrink-0 self-end sm:self-center"
            >
              {currentIndex + 1 >= questions.length ? '查看成绩' : '下一题'}
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmExit}
        title="确定退出本轮闯关？"
        description={`当前正在第 ${currentIndex + 1} / ${questions.length} 题，已答题目积分与错题已保存。`}
        confirmText="退出闯关"
        cancelText="继续答题"
        onConfirm={exitToHub}
        onCancel={() => setConfirmExit(false)}
      />
      <MilestoneBurst triggerKey={burst.key} label={burst.label} />
    </div>
  );
}
