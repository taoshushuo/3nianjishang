import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Pause,
  Play,
  Printer,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  XCircle,
} from 'lucide-react';
import { HIGH_FREQ_WORDS, SPELLING_WORDS } from '../data/charactersAndWords';
import { shuffle } from '../data/questionBank';
import { MistakeRecord, QuestionItem } from '../types';
import { playSound, speakChinese, stopSpeaking } from '../utils/audio';
import PrintSheetModal, { PrintableWordItem } from './PrintSheetModal';
import EmptyState from './EmptyState';

interface DictationStudioProps {
  soundEnabled: boolean;
  speechRate?: 0.7 | 0.85 | 1.0;
  onChangeSpeechRate?: (rate: 0.7 | 0.85 | 1.0) => void;
  spellingMistakes: MistakeRecord[];
  onRecordAnswer: (question: QuestionItem, isCorrect: boolean, userAnswer: string, isMistakeRetry?: boolean) => void;
  onExit: () => void;
}

type PoolType = 'exam82' | 'high89' | 'all171' | 'mistakes';
type Stage = 'setup' | 'running' | 'grading' | 'done';

export default function DictationStudio({
  soundEnabled,
  speechRate = 0.85,
  onChangeSpeechRate,
  spellingMistakes,
  onRecordAnswer,
  onExit,
}: DictationStudioProps) {
  const [poolType, setPoolType] = useState<PoolType>('exam82');
  const [count, setCount] = useState<10 | 20 | 30 | 'all'>(20);
  const [intervalSec, setIntervalSec] = useState<5 | 8 | 12>(8);
  const [repeatTimes, setRepeatTimes] = useState<1 | 2>(2);
  const [stage, setStage] = useState<Stage>('setup');
  const [words, setWords] = useState<PrintableWordItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [countdown, setCountdown] = useState<number>(8);
  const [wrongSet, setWrongSet] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState<{ correct: number; wrong: number } | null>(null);
  const [printOpen, setPrintOpen] = useState(false);
  const repeatTimerRef = useRef<number | null>(null);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const poolWords = useMemo<PrintableWordItem[]>(() => {
    const examList: PrintableWordItem[] = SPELLING_WORDS.map((w) => ({ word: w.word, pinyin: w.pinyin }));
    const highList: PrintableWordItem[] = HIGH_FREQ_WORDS.map((w) => ({ word: w }));
    if (poolType === 'exam82') return examList;
    if (poolType === 'high89') return highList;
    if (poolType === 'mistakes') {
      const unique = new Map<string, PrintableWordItem>();
      spellingMistakes.forEach((m) => {
        unique.set(m.answer, { word: m.answer, pinyin: m.pinyinHint });
      });
      return Array.from(unique.values());
    }
    const seen = new Set<string>();
    const combined: PrintableWordItem[] = [];
    for (const item of [...examList, ...highList]) {
      if (!seen.has(item.word)) {
        seen.add(item.word);
        combined.push(item);
      }
    }
    return combined;
  }, [poolType, spellingMistakes]);

  const speakWordWithRepeat = (word: string) => {
    if (repeatTimerRef.current) {
      window.clearTimeout(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
    speakChinese(word, speechRate);
    if (repeatTimes === 2) {
      repeatTimerRef.current = window.setTimeout(() => {
        speakChinese(word, speechRate);
      }, 1700);
    }
  };

  useEffect(() => {
    return () => {
      if (repeatTimerRef.current) window.clearTimeout(repeatTimerRef.current);
      stopSpeaking();
    };
  }, []);

  // Trigger speech whenever current index changes during running
  useEffect(() => {
    if (stage !== 'running' || paused || !words[idx]) return;
    setCountdown(intervalSec);
    speakWordWithRepeat(words[idx].word);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, idx, paused]);

  // Countdown tick to auto-advance
  useEffect(() => {
    if (stage !== 'running' || paused) return;
    const timer = window.setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (idx + 1 < words.length) {
            setIdx((prev) => prev + 1);
            return intervalSec;
          } else {
            window.clearInterval(timer);
            setStage('grading');
            playSound('fanfare', soundEnabled);
            return 0;
          }
        }
        return c - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, paused, idx, words.length, intervalSec, soundEnabled]);

  const buildSelectedWords = (): PrintableWordItem[] => {
    const shuffled = shuffle(poolWords);
    return count === 'all' ? shuffled : shuffled.slice(0, Math.min(count, shuffled.length));
  };

  const handleStart = () => {
    const selected = buildSelectedWords();
    if (selected.length === 0) return;
    playSound('click', soundEnabled);
    setWords(selected);
    setIdx(0);
    setPaused(false);
    setWrongSet({});
    setSummary(null);
    setStage('running');
  };

  const handleOpenPrintFromSetup = () => {
    const selected = buildSelectedWords();
    if (selected.length === 0) return;
    setWords(selected);
    setPrintOpen(true);
  };

  const handleSubmitGrading = () => {
    let correct = 0;
    let wrong = 0;
    words.forEach((item) => {
      const isWrong = !!wrongSet[item.word];
      const q: QuestionItem = {
        id: `q:dict:${item.word}`,
        category: 'spelling',
        type: 'spelling',
        prompt: '看拼音/听写词语：',
        pinyinHint: item.pinyin || '语音报听写高频词',
        answer: item.word,
        hint: `第 1 个字是“${item.word[0]}”`,
        explanation: `规范写法：${item.word}${item.pinyin ? `（${item.pinyin}）` : ''}。`,
      };
      if (isWrong) {
        wrong += 1;
        onRecordAnswer(q, false, '纸笔听写写错', false);
      } else {
        correct += 1;
        onRecordAnswer(q, true, item.word, false);
      }
    });
    setSummary({ correct, wrong });
    setStage('done');
    playSound('fanfare', soundEnabled);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pop-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            onExit();
          }}
          className="duo-btn-white px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          返回闯关列表
        </button>
      </div>

      {stage === 'setup' && (
        <div className="duo-card p-6 sm:p-9 space-y-8">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-[#46A302]">纸笔实战教室</p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#1A222D]">语音报听写教室</h1>
          </div>

          {!speechSupported && (
            <div className="rounded-2xl bg-[#FFF9EB] px-5 py-4 text-sm leading-[1.8] text-[#9A5B00]">
              当前浏览器暂不支持自动语音朗读，你可以直接点击下方「打印 A4 听写田字格单」，由家长念词、孩子在纸上完成听写。
            </div>
          )}

          <div className="space-y-6">
            <div>
              <div className="text-xs font-bold text-[#5B6778] mb-3">1. 选择听写词库</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'exam82' as PoolType, label: '考过的词', desc: '82 词 · 带拼音' },
                  { id: 'high89' as PoolType, label: '高频词语', desc: '89 词 · 必默词' },
                  { id: 'all171' as PoolType, label: '全册混考', desc: '合并去重词库' },
                  {
                    id: 'mistakes' as PoolType,
                    label: '错词重听',
                    desc: spellingMistakes.length > 0 ? `${spellingMistakes.length} 个待巩固` : '暂无错词 · 真棒',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPoolType(opt.id)}
                    className={`p-4 rounded-2xl border-2 border-b-4 text-left transition-all active:translate-y-[1px] active:border-b-2 ${
                      poolType === opt.id
                        ? 'bg-[#EFF9FF] border-[#1CB0F6] text-[#0E7EB3]'
                        : 'bg-[#F7F9FB] border-[#E5E9F0] text-[#1A222D] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="text-sm font-bold">{opt.label}</div>
                    <div className="text-xs text-[#5B6778] mt-1">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {poolType === 'mistakes' && poolWords.length === 0 ? (
              <div className="rounded-3xl bg-[#F7F9FB] p-4 sm:p-6">
                <EmptyState
                  variant="dictation_empty"
                  compact
                  title="目前还没有待巩固的错词"
                  description="你在听写和看拼音写词语里表现很棒，暂时没有错词记录。可以先用「考过的 82 词」练练手！"
                  actionLabel="切换到「考过的 82 词」"
                  onAction={() => setPoolType('exam82')}
                />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <div className="text-xs font-bold text-[#5B6778] mb-2.5">2. 本次听写词数</div>
                    <div className="flex gap-1.5">
                      {([10, 20, 30, 'all'] as const).map((n) => (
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
                          {n === 'all' ? '全部' : `${n}词`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-[#5B6778] mb-2.5">3. 每词书写间隔</div>
                    <div className="flex gap-1.5">
                      {([5, 8, 12] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setIntervalSec(s)}
                          className={`flex-1 py-2.5 text-xs font-bold rounded-xl border-2 transition-colors ${
                            intervalSec === s
                              ? 'bg-[#1CB0F6] text-white border-[#1CB0F6]'
                              : 'bg-white text-[#5B6778] border-[#E5E9F0] hover:border-[#CBD5E1]'
                          }`}
                        >
                          {s} 秒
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
                            onChangeSpeechRate(speechRate === 0.7 ? 0.85 : speechRate === 0.85 ? 1.0 : 0.7)
                          }
                          className="px-3 py-2.5 text-xs font-bold rounded-xl bg-[#EFF9FF] text-[#0E7EB3] whitespace-nowrap"
                          title="点击切换播报语速"
                        >
                          {speechRate === 0.7 ? '慢速' : speechRate === 1.0 ? '标准' : '适中'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={handleStart}
                    disabled={poolWords.length === 0}
                    className="duo-btn-green px-6 py-3 text-sm inline-flex items-center gap-2 disabled:opacity-45"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    开始自动报听写（{count === 'all' ? poolWords.length : Math.min(count, poolWords.length)} 词）
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenPrintFromSetup}
                    disabled={poolWords.length === 0}
                    className="duo-btn-white px-5 py-3 text-sm inline-flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4 text-[#5B6778]" />
                    打印 A4 听写田字格单
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {stage === 'running' && words[idx] && (
        <div className="duo-card p-7 sm:p-11 text-center space-y-7">
          <div className="text-xs font-bold text-[#8A94A6] tabular-nums">
            正在播报第 <span className="text-[#1899D6]">{idx + 1}</span> / {words.length} 个词语
          </div>

          <div className="max-w-md mx-auto duo-progress-track h-3.5">
            <div
              className="h-full bg-[#58CC02] duo-progress-fill transition-all duration-300"
              style={{ width: `${Math.round(((idx + 1) / words.length) * 100)}%` }}
            />
          </div>

          <div className="py-5">
            <div className="w-20 h-20 rounded-3xl bg-[#EFF9FF] text-[#1899D6] flex items-center justify-center mx-auto">
              <Volume2 className="w-9 h-9" />
            </div>
            <h2 className="mt-5 font-display text-2xl sm:text-3xl font-bold text-[#1A222D]">
              请认真在纸上写下第 {idx + 1} 词
            </h2>
            <p className="mt-2.5 text-[15px] text-[#5B6778] tabular-nums">
              {paused ? '已暂停，点击继续恢复播报' : `${countdown} 秒后自动报下一个词`}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              className="duo-btn-white px-4 py-2.5 text-sm disabled:opacity-40 inline-flex items-center gap-1"
            >
              <SkipBack className="w-4 h-4" />
              上一个
            </button>
            <button
              type="button"
              onClick={() => speakWordWithRepeat(words[idx].word)}
              className="duo-btn-blue px-5 py-2.5 text-sm inline-flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" />
              重读一遍
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="duo-btn-green px-6 py-2.5 text-sm inline-flex items-center gap-1.5"
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              {paused ? '继续报词' : '暂停一下'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (idx + 1 < words.length) {
                  setIdx((i) => i + 1);
                } else {
                  stopSpeaking();
                  setStage('grading');
                }
              }}
              className="duo-btn-white px-4 py-2.5 text-sm inline-flex items-center gap-1"
            >
              {idx + 1 < words.length ? '下一个' : '结束去对答案'}
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {stage === 'grading' && (
        <div className="duo-card p-6 sm:p-9 space-y-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1A222D]">纸笔听写对照批改</h2>
            </div>
            <div className="text-xs font-bold text-[#5B6778] tabular-nums">
              已标错 <span className="text-[#DC2626]">{Object.values(wrongSet).filter(Boolean).length}</span> / {words.length} 词
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {words.map((item, i) => {
              const isWrong = !!wrongSet[item.word];
              return (
                <button
                  key={`${item.word}:${i}`}
                  type="button"
                  onClick={() =>
                    setWrongSet((prev) => ({ ...prev, [item.word]: !prev[item.word] }))
                  }
                  className={`p-4 rounded-2xl border-2 border-b-4 text-center transition-all active:translate-y-[1px] active:border-b-2 ${
                    isWrong
                      ? 'bg-[#FFF0F0] border-[#FF4B4B] text-[#DC2626]'
                      : 'bg-[#F7F9FB] border-[#E5E9F0] text-[#1A222D] hover:border-[#1CB0F6]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="font-mono text-[#8A94A6]">#{i + 1}</span>
                    <span className={isWrong ? 'text-[#DC2626] font-bold' : 'text-[#46A302] font-bold'}>
                      {isWrong ? '写错了' : '✓ 写对了'}
                    </span>
                  </div>
                  {item.pinyin && <div className="font-mono text-xs font-medium text-[#1899D6]">{item.pinyin}</div>}
                  <div className="mt-2 flex items-center justify-center gap-1">
                    {item.word.split('').map((ch, cIdx) => (
                      <span
                        key={cIdx}
                        className="tianzige w-10 h-10 rounded-lg border border-[#E11D48]/35 flex items-center justify-center font-display text-xl font-bold text-[#1A222D]"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              className="duo-btn-white px-5 py-3 text-sm inline-flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              打印本组听写单
            </button>
            <button
              type="button"
              onClick={handleSubmitGrading}
              className="duo-btn-green px-6 py-3 text-sm"
            >
              确认批改结果（错词自动进错题本）
            </button>
          </div>
        </div>
      )}

      {stage === 'done' && summary && (
        <div className="max-w-xl mx-auto duo-card p-8 sm:p-10 text-center space-y-5">
          <div
            className={`w-16 h-16 rounded-3xl flex items-center justify-center mx-auto ${
              summary.wrong === 0 ? 'bg-[#F0FBE5] text-[#46A302]' : 'bg-[#FFF9EB] text-[#E58000]'
            }`}
          >
            {summary.wrong === 0 ? <CheckCircle2 className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
          </div>
          <h2 className="font-display text-3xl font-bold text-[#1A222D]">
            {summary.wrong === 0 ? '纸笔听写全对！太棒啦！' : '听写批改完成！'}
          </h2>
          <p className="text-[15px] leading-[1.85] text-[#5B6778] tabular-nums">
            写对 <span className="font-bold text-[#46A302]">{summary.correct}</span> 词 · 写错{' '}
            <span className="font-bold text-[#DC2626]">{summary.wrong}</span> 词
            {summary.wrong > 0 ? '，错词已自动收入错题本，过两天再来听写一遍吧。' : ''}
          </p>
          <div className="pt-3 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="duo-btn-green px-6 py-3 text-sm inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              再听写一组
            </button>
            <button
              type="button"
              onClick={onExit}
              className="duo-btn-white px-6 py-3 text-sm"
            >
              返回闯关列表
            </button>
          </div>
        </div>
      )}

      <PrintSheetModal
        open={printOpen}
        mode="dictation"
        title="三年级上册语文 · 期末词语听写单"
        words={words}
        onClose={() => setPrintOpen(false)}
      />
    </div>
  );
}
