import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Keyboard,
  Lightbulb,
  PenTool,
  Play,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  HIGH_FREQ_WORDS,
  LOOKALIKE_GROUPS,
  POLYPHONIC_CHARS,
  SPELLING_WORDS,
} from '../data/charactersAndWords';
import { shuffle } from '../data/questionBank';
import { MistakeRecord, QuestionItem } from '../types';
import { playSound, speakChinese, stopSpeaking } from '../utils/audio';
import ConfirmDialog from './ConfirmDialog';
import EmptyState from './EmptyState';
import HandwritingPad from './HandwritingPad';

interface CharDictationModeProps {
  soundEnabled: boolean;
  speechRate?: 0.7 | 0.85 | 1.0;
  onChangeSpeechRate?: (rate: 0.7 | 0.85 | 1.0) => void;
  spellingMistakes: MistakeRecord[];
  onRecordAnswer: (
    question: QuestionItem,
    isCorrect: boolean,
    userAnswer: string,
    isMistakeRetry?: boolean
  ) => void;
  onExit: () => void;
}

interface CharItem {
  id: string;
  char: string;
  pinyin?: string;
  contextWord: string;
  hint: string;
  sourceLabel: string;
}

type PoolType = 'exam' | 'lookalike' | 'polyphonic' | 'highfreq' | 'mistakes';
type InputMode = 'keyboard' | 'handwrite';
type Stage = 'setup' | 'running' | 'done';

function buildExamChars(): CharItem[] {
  const seen = new Set<string>();
  const list: CharItem[] = [];
  for (const sw of SPELLING_WORDS) {
    const chars = sw.word.split('');
    const syllables = sw.pinyin.split(/\s+/);
    chars.forEach((ch, idx) => {
      if (seen.has(ch)) return;
      seen.add(ch);
      list.push({
        id: `cd:exam:${ch}`,
        char: ch,
        pinyin: syllables[idx] || sw.pinyin,
        contextWord: sw.word,
        hint: `组词：${sw.word.replace(ch, '（　）')}`,
        sourceLabel: '考过的词',
      });
    });
  }
  return list;
}

function buildLookalikeChars(): CharItem[] {
  const seen = new Set<string>();
  const list: CharItem[] = [];
  for (const g of LOOKALIKE_GROUPS) {
    const peers = g.chars.map((c) => c.char).join(' / ');
    for (const c of g.chars) {
      if (seen.has(c.char)) continue;
      seen.add(c.char);
      list.push({
        id: `cd:la:${c.char}`,
        char: c.char,
        contextWord: c.word,
        hint: `形近组：${peers} · ${c.hint.replace('___', '（　）')}`,
        sourceLabel: '形近字',
      });
    }
  }
  return list;
}

function buildPolyphonicChars(): CharItem[] {
  const list: CharItem[] = [];
  for (const item of POLYPHONIC_CHARS) {
    const first = item.readings[0];
    const word = first.words[0] || item.char;
    const allReadings = item.readings.map((r) => `${r.pinyin}（${r.words[0] || ''}）`).join(' · ');
    list.push({
      id: `cd:poly:${item.char}`,
      char: item.char,
      pinyin: first.pinyin,
      contextWord: word,
      hint: `读音：${allReadings}`,
      sourceLabel: '多音字',
    });
  }
  return list;
}

function buildHighFreqChars(): CharItem[] {
  const seen = new Set<string>();
  const list: CharItem[] = [];
  for (const w of HIGH_FREQ_WORDS) {
    for (const ch of w.split('')) {
      if (seen.has(ch)) continue;
      seen.add(ch);
      list.push({
        id: `cd:hf:${ch}`,
        char: ch,
        contextWord: w,
        hint: `组词：${w.replace(ch, '（　）')}`,
        sourceLabel: '高频词',
      });
    }
  }
  return list;
}

function maskWord(word: string, target: string): string {
  return word.split('').map((c) => (c === target ? '□' : c)).join('');
}

export default function CharDictationMode({
  soundEnabled,
  speechRate = 0.85,
  onChangeSpeechRate,
  spellingMistakes,
  onRecordAnswer,
  onExit,
}: CharDictationModeProps) {
  const [poolType, setPoolType] = useState<PoolType>('exam');
  const [count, setCount] = useState<10 | 15 | 20 | 'all'>(10);
  const [inputMode, setInputMode] = useState<InputMode>('keyboard');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [readContext, setReadContext] = useState(true);
  const [repeatTimes, setRepeatTimes] = useState<1 | 2>(2);
  const [showPinyinHint, setShowPinyinHint] = useState(true);
  const [showWordClue, setShowWordClue] = useState(true);

  const [stage, setStage] = useState<Stage>('setup');
  const [items, setItems] = useState<CharItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [typedChar, setTypedChar] = useState('');
  const [handwriteRevealed, setHandwriteRevealed] = useState(false);
  const [hasHandwriteInk, setHasHandwriteInk] = useState(false);
  const [showFirstHint, setShowFirstHint] = useState(false);
  const [feedback, setFeedback] = useState<{ correct: boolean; userAnswer: string } | null>(null);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [missedItems, setMissedItems] = useState<CharItem[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const repeatTimerRef = useRef<number | null>(null);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const pools = useMemo(() => {
    const exam = buildExamChars();
    const lookalike = buildLookalikeChars();
    const polyphonic = buildPolyphonicChars();
    const highfreq = buildHighFreqChars();
    const seenM = new Set<string>();
    const mistakes: CharItem[] = [];
    for (const m of spellingMistakes) {
      const targetChars = m.answer.split('');
      const syllables = (m.pinyinHint || '').split(/\s+/);
      targetChars.forEach((ch, i) => {
        if (seenM.has(ch)) return;
        seenM.add(ch);
        mistakes.push({
          id: `cd:mistake:${ch}`,
          char: ch,
          pinyin: syllables.length === targetChars.length ? syllables[i] : m.pinyinHint,
          contextWord: m.answer,
          hint: `来自错词：${maskWord(m.answer, ch)}`,
          sourceLabel: '错题本',
        });
      });
    }
    return { exam, lookalike, polyphonic, highfreq, mistakes };
  }, [spellingMistakes]);

  const activePool = pools[poolType];
  const current = items[idx];

  const clearRepeatTimer = () => {
    if (repeatTimerRef.current !== null) {
      window.clearTimeout(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
  };

  const speakCurrent = (item: CharItem) => {
    clearRepeatTimer();
    if (!speechSupported) return;
    const phrase =
      readContext && item.contextWord && item.contextWord !== item.char
        ? `${item.char}，${item.contextWord}的${item.char}`
        : item.char;
    setIsSpeaking(true);
    speakChinese(phrase, speechRate, () => {
      if (repeatTimes === 2) {
        repeatTimerRef.current = window.setTimeout(() => {
          speakChinese(phrase, speechRate, () => {
            setIsSpeaking(false);
          });
        }, 700);
      } else {
        setIsSpeaking(false);
      }
    });
  };

  useEffect(() => {
    return () => {
      clearRepeatTimer();
      stopSpeaking();
    };
  }, []);

  // Auto-broadcast voice when entering a new character
  useEffect(() => {
    if (stage !== 'running' || !current) return;
    if (autoSpeak) {
      const t = window.setTimeout(() => speakCurrent(current), 120);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, idx, current?.id]);

  // Auto-focus keyboard input inside Tian-zi-ge
  useEffect(() => {
    if (stage === 'running' && inputMode === 'keyboard' && !feedback) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [stage, idx, inputMode, feedback]);

  const startRound = (customList?: CharItem[]) => {
    const source = customList ?? activePool;
    if (source.length === 0) return;
    const shuffled = shuffle(source);
    const chosen = customList
      ? shuffled
      : count === 'all'
      ? shuffled
      : shuffled.slice(0, Math.min(count, shuffled.length));

    playSound('click', soundEnabled);
    setItems(chosen);
    setIdx(0);
    setTypedChar('');
    setHandwriteRevealed(false);
    setHasHandwriteInk(false);
    setShowFirstHint(false);
    setFeedback(null);
    setRoundCorrect(0);
    setMissedItems([]);
    setStage('running');
  };

  const toQuestionItem = (item: CharItem): QuestionItem => ({
    id: `q:chardict:${item.char}`,
    category: 'spelling',
    type: 'spelling',
    prompt: `听写生字（${maskWord(item.contextWord, item.char)}）：`,
    pinyinHint: item.pinyin || item.sourceLabel,
    answer: item.char,
    hint: item.hint,
    explanation: `标准写法「${item.char}」${item.pinyin ? `（${item.pinyin}）` : ''}，组词：${item.contextWord}。`,
  });

  const commitResult = (item: CharItem, correct: boolean, userAnswer: string) => {
    setFeedback({ correct, userAnswer });
    if (correct) {
      playSound('correct', soundEnabled);
      setRoundCorrect((c) => c + 1);
    } else {
      playSound('wrong', soundEnabled);
      setMissedItems((prev) => (prev.some((x) => x.char === item.char) ? prev : [...prev, item]));
    }
    onRecordAnswer(toQuestionItem(item), correct, userAnswer, poolType === 'mistakes');
  };

  const handleSubmitKeyboard = () => {
    if (!current || feedback) return;
    const cleaned = typedChar.trim();
    if (!cleaned) return;
    commitResult(current, cleaned === current.char, cleaned);
  };

  const handleJudgeHandwrite = (correct: boolean) => {
    if (!current || feedback) return;
    commitResult(current, correct, correct ? current.char : '手写有误');
  };

  const handleNext = () => {
    clearRepeatTimer();
    stopSpeaking();
    setIsSpeaking(false);
    if (idx + 1 >= items.length) {
      setStage('done');
      playSound('fanfare', soundEnabled);
      return;
    }
    setIdx((i) => i + 1);
    setTypedChar('');
    setHandwriteRevealed(false);
    setHasHandwriteInk(false);
    setShowFirstHint(false);
    setFeedback(null);
  };

  useEffect(() => {
    if (stage !== 'running' || confirmExit || !current) return;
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
      if (!inInput && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        speakCurrent(current);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, confirmExit, current, feedback, idx, items.length, speechRate, readContext, repeatTimes]);

  const requestExit = () => {
    if (stage === 'running' && idx > 0) {
      setConfirmExit(true);
    } else {
      clearRepeatTimer();
      stopSpeaking();
      onExit();
    }
  };

  // SETUP SCREEN
  if (stage === 'setup') {
    const poolCards: { id: PoolType; label: string; meta: string }[] = [
      { id: 'exam', label: '考过生字', meta: `${pools.exam.length} 字 · 带拼音` },
      { id: 'lookalike', label: '形近辨字', meta: `${pools.lookalike.length} 字 · 易混字` },
      { id: 'polyphonic', label: '多音生字', meta: `${pools.polyphonic.length} 字 · 辩读音` },
      { id: 'highfreq', label: '高频生字', meta: `${pools.highfreq.length} 字 · 必会字` },
      {
        id: 'mistakes',
        label: '错字重练',
        meta: pools.mistakes.length > 0 ? `${pools.mistakes.length} 字待巩固` : '暂无错字',
      },
    ];

    return (
      <div className="max-w-4xl mx-auto space-y-6 pop-in">
        <button
          type="button"
          onClick={onExit}
          className="duo-btn-white px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          返回关卡列表
        </button>

        <div className="duo-card p-6 sm:p-9 space-y-8">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-[#46A302]">语音播报 · 田字格听写</p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#1A222D]">
              生字听写拼写
            </h1>
          </div>

          {!speechSupported && (
            <div className="rounded-2xl bg-[#FFF9EB] px-5 py-4 text-sm leading-[1.8] text-[#9A5B00]">
              当前浏览器不支持自动语音播报，已为你保留拼音与组词提示，仍可在田字格中完成拼写练习。
            </div>
          )}

          <div className="space-y-6">
            <div>
              <div className="text-xs font-bold text-[#5B6778] mb-3">1. 选择生字库</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {poolCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setPoolType(card.id)}
                    className={`p-3.5 rounded-2xl border-2 border-b-4 text-left transition-all active:translate-y-[1px] active:border-b-2 ${
                      poolType === card.id
                        ? 'bg-[#EFF9FF] border-[#1CB0F6] text-[#0E7EB3]'
                        : 'bg-[#F7F9FB] border-[#E5E9F0] text-[#1A222D] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="text-sm font-bold">{card.label}</div>
                    <div className="text-xs text-[#5B6778] mt-1 tabular-nums">{card.meta}</div>
                  </button>
                ))}
              </div>
            </div>

            {poolType === 'mistakes' && activePool.length === 0 ? (
              <div className="rounded-3xl bg-[#F7F9FB] p-4 sm:p-6">
                <EmptyState
                  variant="dictation_empty"
                  compact
                  title="目前还没有待巩固的错字"
                  description="你在听写和拼写练习里表现很棒，暂时没有错字记录。"
                  actionLabel="切换到「考过生字」"
                  onAction={() => setPoolType('exam')}
                />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <div className="text-xs font-bold text-[#5B6778] mb-2.5">2. 作答方式</div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setInputMode('keyboard')}
                        className={`flex-1 py-2.5 px-2 text-xs font-bold rounded-xl border-2 inline-flex items-center justify-center gap-1.5 transition-colors ${
                          inputMode === 'keyboard'
                            ? 'bg-[#1CB0F6] text-white border-[#1CB0F6]'
                            : 'bg-white text-[#5B6778] border-[#E5E9F0]'
                        }`}
                      >
                        <Keyboard className="w-3.5 h-3.5" />
                        键盘拼写
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('handwrite')}
                        className={`flex-1 py-2.5 px-2 text-xs font-bold rounded-xl border-2 inline-flex items-center justify-center gap-1.5 transition-colors ${
                          inputMode === 'handwrite'
                            ? 'bg-[#1CB0F6] text-white border-[#1CB0F6]'
                            : 'bg-white text-[#5B6778] border-[#E5E9F0]'
                        }`}
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        手写田字格
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-[#5B6778] mb-2.5">3. 本轮字数</div>
                    <div className="flex gap-1.5">
                      {([10, 15, 20, 'all'] as const).map((n) => (
                        <button
                          key={String(n)}
                          type="button"
                          onClick={() => setCount(n)}
                          className={`flex-1 py-2.5 text-xs font-bold rounded-xl border-2 transition-colors ${
                            count === n
                              ? 'bg-[#1CB0F6] text-white border-[#1CB0F6]'
                              : 'bg-white text-[#5B6778] border-[#E5E9F0] hover:border-[#CBD5E1]'
                          }`}
                        >
                          {n === 'all' ? '全部' : `${n}字`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-[#5B6778] mb-2.5">4. 朗读遍数与语速</div>
                    <div className="flex gap-1.5">
                      {([1, 2] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRepeatTimes(r)}
                          className={`flex-1 py-2.5 text-xs font-bold rounded-xl border-2 transition-colors ${
                            repeatTimes === r
                              ? 'bg-[#1CB0F6] text-white border-[#1CB0F6]'
                              : 'bg-white text-[#5B6778] border-[#E5E9F0] hover:border-[#CBD5E1]'
                          }`}
                        >
                          读 {r} 遍
                        </button>
                      ))}
                      {onChangeSpeechRate && (
                        <button
                          type="button"
                          onClick={() =>
                            onChangeSpeechRate(
                              speechRate === 0.7 ? 0.85 : speechRate === 0.85 ? 1.0 : 0.7
                            )
                          }
                          className="px-3 py-2.5 text-xs font-bold rounded-xl bg-[#EFF9FF] text-[#0E7EB3] whitespace-nowrap"
                          title="切换朗读语速"
                        >
                          {speechRate === 0.7 ? '慢速' : speechRate === 1.0 ? '标准' : '适中'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Broadcast toggles */}
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAutoSpeak((v) => !v)}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border-2 transition-colors ${
                      autoSpeak
                        ? 'bg-[#F0FBE5] border-[#58CC02]/45 text-[#2E7D00]'
                        : 'bg-[#F7F9FB] border-[#E5E9F0] text-[#5B6778]'
                    }`}
                  >
                    切题自动朗读：{autoSpeak ? '开' : '关'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadContext((v) => !v)}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border-2 transition-colors ${
                      readContext
                        ? 'bg-[#F0FBE5] border-[#58CC02]/45 text-[#2E7D00]'
                        : 'bg-[#F7F9FB] border-[#E5E9F0] text-[#5B6778]'
                    }`}
                  >
                    报读方式：{readContext ? '单字 + 组词' : '仅读单字'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPinyinHint((v) => !v)}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border-2 transition-colors ${
                      showPinyinHint
                        ? 'bg-[#EFF9FF] border-[#1CB0F6]/45 text-[#0E7EB3]'
                        : 'bg-[#F7F9FB] border-[#E5E9F0] text-[#5B6778]'
                    }`}
                  >
                    显示拼音：{showPinyinHint ? '开' : '关'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowWordClue((v) => !v)}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border-2 transition-colors ${
                      showWordClue
                        ? 'bg-[#EFF9FF] border-[#1CB0F6]/45 text-[#0E7EB3]'
                        : 'bg-[#F7F9FB] border-[#E5E9F0] text-[#5B6778]'
                    }`}
                  >
                    显示组词框：{showWordClue ? '开' : '关'}
                  </button>
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => startRound()}
                    disabled={activePool.length === 0}
                    className="duo-btn-green px-6 py-3 text-sm inline-flex items-center gap-2 disabled:opacity-45"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    开始生字听写（{count === 'all' ? activePool.length : Math.min(count, activePool.length)} 字）
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // DONE SCREEN
  if (stage === 'done') {
    const xpGain = roundCorrect * 15;
    return (
      <div className="max-w-2xl mx-auto space-y-6 pop-in">
        <div className="duo-card p-8 sm:p-10 text-center space-y-5">
          <div
            className={`w-16 h-16 rounded-3xl flex items-center justify-center mx-auto ${
              missedItems.length === 0 ? 'bg-[#F0FBE5] text-[#46A302]' : 'bg-[#FFF9EB] text-[#E58000]'
            }`}
          >
            {missedItems.length === 0 ? (
              <CheckCircle2 className="w-8 h-8" />
            ) : (
              <Volume2 className="w-8 h-8" />
            )}
          </div>
          <h2 className="font-display text-3xl font-bold text-[#1A222D]">
            {missedItems.length === 0 ? '本轮生字全部写对！' : '生字听写完成！'}
          </h2>
          <p className="text-[15px] leading-[1.85] text-[#5B6778] tabular-nums">
            答对 <span className="font-bold text-[#46A302]">{roundCorrect}</span> / {items.length} 字 · 收获{' '}
            <span className="font-bold text-[#46A302]">+{xpGain}</span> 成长积分
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {missedItems.length > 0 && (
              <button
                type="button"
                onClick={() => startRound(missedItems)}
                className="duo-btn-amber px-6 py-3 text-sm"
              >
                重练这 {missedItems.length} 个错字
              </button>
            )}
            <button
              type="button"
              onClick={() => startRound()}
              className="duo-btn-green px-6 py-3 text-sm inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              再来一轮
            </button>
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="duo-btn-white px-5 py-3 text-sm"
            >
              更换生字库
            </button>
          </div>
        </div>

        {missedItems.length > 0 && (
          <section className="duo-card p-6 sm:p-8 space-y-4">
            <h3 className="font-display text-xl font-bold text-[#1A222D]">本轮需巩固生字</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {missedItems.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => speakCurrent(it)}
                  className="p-4 rounded-2xl bg-[#FFF5F5] hover:bg-[#FFECEC] transition-colors flex flex-col items-center gap-2"
                >
                  <div className="tianzige w-14 h-14 rounded-xl border-2 border-[#FF4B4B]/45 flex items-center justify-center font-display text-3xl font-bold text-[#1A222D]">
                    {it.char}
                  </div>
                  {it.pinyin && (
                    <span className="font-mono text-xs font-bold text-[#0E7EB3]">{it.pinyin}</span>
                  )}
                  <span className="text-xs font-medium text-[#5B6778] inline-flex items-center gap-1">
                    {it.contextWord}
                    <Volume2 className="w-3 h-3 text-[#1899D6]" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // RUNNING SCREEN
  if (!current) return null;
  const progressPct = Math.round(((idx + (feedback ? 1 : 0)) / items.length) * 100);
  const maskedWord = maskWord(current.contextWord, current.char);

  return (
    <div className="max-w-3xl mx-auto space-y-6 pop-in">
      {/* Progress bar */}
      <div className="flex items-center gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={requestExit}
          className="duo-btn-white p-2.5 text-[#5B6778] shrink-0"
          aria-label="返回"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 duo-progress-track h-3.5">
          <div
            className="h-full bg-[#58CC02] duo-progress-fill transition-all duration-300"
            style={{ width: `${Math.max(4, progressPct)}%` }}
          />
        </div>

        <span className="text-xs font-bold text-[#5B6778] tabular-nums shrink-0">
          {idx + 1} / {items.length}
        </span>
      </div>

      {/* Main Card */}
      <div className="duo-card p-6 sm:p-9 space-y-7">
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-[#1899D6]">
            生字听写 · {current.sourceLabel}
          </span>
          <div className="flex items-center gap-2">
            {onChangeSpeechRate && (
              <button
                type="button"
                onClick={() =>
                  onChangeSpeechRate(
                    speechRate === 0.7 ? 0.85 : speechRate === 0.85 ? 1.0 : 0.7
                  )
                }
                className="px-2.5 py-1 text-xs font-bold rounded-xl bg-[#F3F6FA] text-[#5B6778] hover:text-[#1A222D] transition-colors"
              >
                {speechRate === 0.7 ? '慢速' : speechRate === 1.0 ? '标准' : '适中'}
              </button>
            )}
            <div className="flex items-center gap-1 p-1 bg-[#EBF0F5] rounded-xl">
              <button
                type="button"
                disabled={!!feedback}
                onClick={() => {
                  setInputMode('keyboard');
                  setHandwriteRevealed(false);
                }}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  inputMode === 'keyboard' ? 'bg-white text-[#1A222D] shadow-sm' : 'text-[#5B6778]'
                }`}
              >
                键盘
              </button>
              <button
                type="button"
                disabled={!!feedback}
                onClick={() => setInputMode('handwrite')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  inputMode === 'handwrite' ? 'bg-white text-[#1A222D] shadow-sm' : 'text-[#5B6778]'
                }`}
              >
                手写
              </button>
            </div>
          </div>
        </div>

        {/* Audio Broadcast Stage */}
        <div className="flex flex-col items-center text-center gap-4">
          <button
            type="button"
            onClick={() => speakCurrent(current)}
            className={`w-20 h-20 rounded-3xl border-2 border-b-4 flex items-center justify-center transition-all active:translate-y-[2px] active:border-b-2 ${
              isSpeaking
                ? 'bg-[#1CB0F6] border-[#1CB0F6] border-b-[#1493D1] text-white celebrate-pop'
                : 'bg-[#EFF9FF] border-[#1CB0F6]/40 border-b-[#1CB0F6]/60 text-[#1899D6] hover:bg-[#DFF3FF]'
            }`}
            aria-label="播报生字读音"
            title="点击重听（快捷键 R）"
          >
            <Volume2 className="w-9 h-9" />
          </button>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => speakCurrent(current)}
              className="text-xs font-bold text-[#1899D6] hover:text-[#0E7EB3] transition-colors"
            >
              {isSpeaking ? '正在播报…' : '点击重播语音'}
            </button>
            <span className="text-[#CBD5E1]">·</span>
            <button
              type="button"
              onClick={() => setShowPinyinHint((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#5B6778] hover:text-[#1A222D]"
            >
              {showPinyinHint ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPinyinHint ? '隐拼音' : '显拼音'}
            </button>
          </div>

          <div className="space-y-1.5">
            {showPinyinHint && current.pinyin && (
              <div className="font-mono text-2xl sm:text-3xl font-bold tracking-widest text-[#1899D6]">
                {current.pinyin}
              </div>
            )}
            {showWordClue && current.contextWord !== current.char && (
              <div className="font-display text-lg sm:text-xl font-bold text-[#364152] tracking-[0.08em]">
                {feedback ? current.contextWord : maskedWord}
              </div>
            )}
          </div>
        </div>

        {/* Tian-zi-ge Input / Handwriting Area */}
        <div className="flex flex-col items-center gap-5">
          {inputMode === 'keyboard' ? (
            <>
              <button
                type="button"
                onClick={() => inputRef.current?.focus()}
                className={`tianzige w-32 h-32 sm:w-36 sm:h-36 rounded-2xl border-2 flex items-center justify-center font-display text-6xl sm:text-7xl font-bold transition-colors shadow-xs ${
                  feedback
                    ? feedback.correct
                      ? 'border-[#58CC02] text-[#3E8E00]'
                      : 'border-[#FF4B4B] text-[#DC2626]'
                    : 'border-[#E11D48]/55 text-[#1A222D] focus-within:border-[#1CB0F6]'
                }`}
              >
                {feedback && !feedback.correct
                  ? current.char
                  : typedChar.slice(0, 1)}
              </button>

              {!feedback && (
                <div className="w-full max-w-xs flex flex-col gap-3">
                  <input
                    ref={inputRef}
                    type="text"
                    value={typedChar}
                    onChange={(e) => setTypedChar(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSubmitKeyboard();
                      }
                    }}
                    placeholder="在此输入 1 个汉字"
                    className="w-full px-4 py-3 text-center text-lg font-bold bg-[#F7F9FB] border-2 border-[#E5E9F0] rounded-2xl focus:outline-none focus:bg-white focus:border-[#1CB0F6] transition-colors"
                    autoFocus
                  />
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setShowFirstHint(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B6778] hover:text-[#1899D6]"
                    >
                      <Lightbulb className="w-4 h-4 text-[#FF9600]" />
                      {showFirstHint ? current.hint : '查看提示'}
                    </button>
                    <button
                      type="button"
                      disabled={!typedChar.trim()}
                      onClick={handleSubmitKeyboard}
                      className="duo-btn-green px-6 py-2.5 text-sm disabled:opacity-45"
                    >
                      提交
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="w-full flex flex-col items-center gap-5">
              <HandwritingPad
                word={current.char}
                showFirstHint={showFirstHint}
                revealed={handwriteRevealed || !!feedback}
                disabled={handwriteRevealed || !!feedback}
                onHasAnyInkChange={setHasHandwriteInk}
              />

              {!feedback && !handwriteRevealed && (
                <div className="w-full max-w-md flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setShowFirstHint(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B6778] hover:text-[#1899D6]"
                  >
                    <Lightbulb className="w-4 h-4 text-[#FF9600]" />
                    {showFirstHint ? '已显示描红淡影' : '描红提示'}
                  </button>
                  <button
                    type="button"
                    disabled={!hasHandwriteInk}
                    onClick={() => setHandwriteRevealed(true)}
                    className="duo-btn-green px-6 py-2.5 text-sm disabled:opacity-45"
                  >
                    对照标准字
                  </button>
                </div>
              )}

              {!feedback && handwriteRevealed && (
                <div className="w-full max-w-md flex flex-col sm:flex-row items-center gap-3 pop-in">
                  <button
                    type="button"
                    onClick={() => handleJudgeHandwrite(true)}
                    className="w-full sm:flex-1 duo-btn-green py-3 px-4 text-sm inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    写对啦（+15分）
                  </button>
                  <button
                    type="button"
                    onClick={() => handleJudgeHandwrite(false)}
                    className="w-full sm:flex-1 duo-btn-red py-3 px-4 text-sm inline-flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    写错了，收错题本
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`rounded-2xl border-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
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
                    ? '写对啦！+15 积分'
                    : `正确答案是「${current.char}」`}
                </div>
                <p className="mt-1 text-sm text-[#364152]">
                  {current.pinyin ? `${current.pinyin} · ` : ''}
                  组词：{current.contextWord}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="duo-btn-green px-6 py-3 text-sm whitespace-nowrap shrink-0 self-end sm:self-center"
            >
              {idx + 1 >= items.length ? '查看成绩' : '下一个'}
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmExit}
        title="确定退出生字听写？"
        description={`当前正在第 ${idx + 1} / ${items.length} 字，已答记录已保存。`}
        confirmText="退出听写"
        cancelText="继续练习"
        onConfirm={() => {
          setConfirmExit(false);
          clearRepeatTimer();
          stopSpeaking();
          onExit();
        }}
        onCancel={() => setConfirmExit(false)}
      />
    </div>
  );
}
