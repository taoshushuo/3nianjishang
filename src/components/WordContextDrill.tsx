import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { LOOKALIKE_GROUPS, SPELLING_WORDS } from '../data/charactersAndWords';
import { LOOKALIKE_GUIDES } from '../data/studyGuides';
import { CHAR_EXAMPLES, WORD_EXAMPLES } from '../data/charWordExamples';
import { shuffle } from '../data/questionBank';
import type { KnowledgeCategory, QuestionItem } from '../types';
import { playSound, speakChinese } from '../utils/audio';

type DrillTab = 'mixed' | 'collocation' | 'sentence';

interface ContextQuestion {
  item: QuestionItem;
  kind: 'collocation' | 'lookalikeWord' | 'sentence';
  tianzigeChar?: string;
  fullTextToSpeak: string;
  hintText?: string;
}

function buildCollocationQuestions(): ContextQuestion[] {
  const result: ContextQuestion[] = [];
  const spellingSet = new Set(SPELLING_WORDS.map((s) => s.word));

  for (const group of LOOKALIKE_GROUPS) {
    const guide = LOOKALIKE_GUIDES[group.id];
    const chars = group.chars;

    // 1) 看字选词 / 辨形组词：给一个易混字，从形近组词中选出真正包含该字的词
    for (let i = 0; i < chars.length; i++) {
      const target = chars[i];
      const others = chars.filter((_, idx) => idx !== i);
      const targetEx = CHAR_EXAMPLES[target.char];
      const targetWords = targetEx?.words?.length ? targetEx.words : [target.word];
      const rightWord = targetWords.find((w) => w.includes(target.char)) || target.word;

      // Gather 3 distractor words from the sibling lookalike char(s)
      const distractorPool: string[] = [];
      for (const oth of others) {
        const othEx = CHAR_EXAMPLES[oth.char];
        const othWords = othEx?.words?.length ? othEx.words : [oth.word];
        for (const ow of othWords) {
          if (ow.includes(oth.char) && !ow.includes(target.char) && !distractorPool.includes(ow)) {
            distractorPool.push(ow);
          }
        }
      }
      if (distractorPool.length < 2) continue;

      const distractors = shuffle(distractorPool).slice(0, 3);
      while (distractors.length < 3) {
        const fallback = `${target.char}天`;
        if (!distractors.includes(fallback) && fallback !== rightWord) distractors.push(fallback);
        else break;
      }

      const options = shuffle([rightWord, ...distractors]);
      result.push({
        kind: 'lookalikeWord',
        tianzigeChar: target.char,
        fullTextToSpeak: targetEx?.sentence || `${target.char}，${rightWord}`,
        hintText: guide?.diff || `留意「${target.char}」的偏旁部首。`,
        item: {
          id: `wc:la:${group.id}:${target.char}`,
          category: 'lookalike' as KnowledgeCategory,
          type: 'choice',
          prompt: `下面哪个词语用了正确的「${target.char}」字？`,
          subLabel: '生字组词',
          options,
          answer: rightWord,
          explanation: `${guide?.diff || `正确搭配是「${rightWord}」。`}${
            targetEx?.sentence ? ` 例句：${targetEx.sentence}` : ''
          }`,
        },
      });
    }

    // 2) 语境选字组词：句子里挖空一个易混字，让学生结合语境挑选正确的字
    for (const c of chars) {
      const charEx = CHAR_EXAMPLES[c.char];
      if (!charEx || !charEx.sentence.includes(c.char)) continue;
      // Only use when there is at least one clean sibling lookalike char
      const siblingChars = chars.map((x) => x.char);
      const extraDistractors = ['的', '地', '得', '在', '再', '那', '哪', '像', '象', '以', '已'].filter(
        (d) => !siblingChars.includes(d)
      );
      const optChars = shuffle([...siblingChars, ...shuffle(extraDistractors).slice(0, Math.max(0, 4 - siblingChars.length))]).slice(0, 4);
      if (!optChars.includes(c.char)) optChars[0] = c.char;

      const idx = charEx.sentence.indexOf(c.char);
      const masked = `${charEx.sentence.slice(0, idx)}（　）${charEx.sentence.slice(idx + 1)}`;

      result.push({
        kind: 'collocation',
        tianzigeChar: undefined,
        fullTextToSpeak: charEx.sentence,
        hintText: guide?.diff || `常见组词：${charEx.words.slice(0, 2).join('、')}`,
        item: {
          id: `wc:char:${group.id}:${c.char}`,
          category: (spellingSet.has(c.word) ? 'spelling' : 'lookalike') as KnowledgeCategory,
          type: 'choice',
          prompt: '结合语境，括号里应填哪个字？',
          context: masked,
          subLabel: '语境选字',
          options: shuffle(optChars),
          answer: c.char,
          explanation: `正确字是「${c.char}」（${charEx.words.slice(0, 3).join('、')}）。完整句子：${charEx.sentence}`,
        },
      });
    }
  }

  return result;
}

function buildSentenceFillQuestions(): ContextQuestion[] {
  const entries = Object.entries(WORD_EXAMPLES);
  const byLen: Record<number, string[]> = {};
  for (const [word] of entries) {
    const len = word.length;
    if (!byLen[len]) byLen[len] = [];
    byLen[len].push(word);
  }

  const result: ContextQuestion[] = [];
  for (const [word, ex] of entries) {
    if (!ex.sentence.includes(word)) continue;
    const sameLenPool = (byLen[word.length] || []).filter((w) => w !== word);
    if (sameLenPool.length < 3) continue;

    // Prefer distractors sharing a character if available for sharper challenge
    const related = sameLenPool.filter((w) => [...word].some((ch) => w.includes(ch)));
    const distractors: string[] = [];
    for (const r of shuffle(related)) {
      if (distractors.length >= 2) break;
      distractors.push(r);
    }
    for (const w of shuffle(sameLenPool)) {
      if (distractors.length >= 3) break;
      if (!distractors.includes(w)) distractors.push(w);
    }

    const masked = ex.sentence.replace(word, '（　　）');
    result.push({
      kind: 'sentence',
      fullTextToSpeak: ex.sentence,
      hintText: `拓展词：${ex.relatedWords.slice(0, 3).join('、')}`,
      item: {
        id: `wc:sent:${word}`,
        category: 'spelling' as KnowledgeCategory,
        type: 'choice',
        prompt: '读句子，选出最合适的词语填入括号：',
        context: masked,
        subLabel: '造句填空',
        options: shuffle([word, ...distractors]),
        answer: word,
        explanation: `应填「${word}」。完整例句：${ex.sentence}`,
      },
    });
  }

  return result;
}

interface WordContextDrillProps {
  soundEnabled: boolean;
  speechRate?: 0.7 | 0.85 | 1.0;
  onRecordAnswer: (question: QuestionItem, isCorrect: boolean, userAnswer: string) => void;
  onExit: () => void;
}

export default function WordContextDrill({
  soundEnabled,
  speechRate = 0.85,
  onRecordAnswer,
  onExit,
}: WordContextDrillProps) {
  const [tab, setTab] = useState<DrillTab>('mixed');
  const [roundSize, setRoundSize] = useState<10 | 20>(10);
  const [seed, setSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const collocationPool = useMemo(() => buildCollocationQuestions(), []);
  const sentencePool = useMemo(() => buildSentenceFillQuestions(), []);

  const questions = useMemo(() => {
    let pool: ContextQuestion[] = [];
    if (tab === 'collocation') {
      pool = shuffle(collocationPool);
    } else if (tab === 'sentence') {
      pool = shuffle(sentencePool);
    } else {
      const half = Math.ceil(roundSize / 2);
      pool = shuffle([
        ...shuffle(collocationPool).slice(0, half),
        ...shuffle(sentencePool).slice(0, roundSize - half),
      ]);
    }
    return pool.slice(0, roundSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, roundSize, seed, collocationPool, sentencePool]);

  const current = questions[index];

  const restart = (nextTab: DrillTab = tab, nextSize: 10 | 20 = roundSize) => {
    setTab(nextTab);
    setRoundSize(nextSize);
    setSeed((s) => s + 1);
    setIndex(0);
    setSelected(null);
    setShowHint(false);
    setCorrectCount(0);
    setFinished(false);
  };

  const handleChoose = (opt: string) => {
    if (selected !== null || !current) return;
    setSelected(opt);
    const isCorrect = opt === current.item.answer;
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      playSound('correct', soundEnabled);
    } else {
      playSound('wrong', soundEnabled);
    }
    onRecordAnswer(current.item, isCorrect, opt);
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      playSound('fanfare', soundEnabled);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
      setShowHint(false);
    }
  };

  if (finished) {
    const accuracy = Math.round((correctCount / Math.max(1, questions.length)) * 100);
    return (
      <div className="max-w-xl mx-auto duo-card p-8 sm:p-10 text-center space-y-6 pop-in">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#ECF8E0] text-[#2E7D00] flex items-center justify-center font-display text-3xl font-bold">
          {accuracy >= 90 ? '优' : accuracy >= 70 ? '良' : '练'}
        </div>
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1A222D]">
            闯关完成！
          </h2>
          <p className="mt-2 text-sm text-[#5B6778] tabular-nums">
            答对 <strong className="text-[#2E7D00]">{correctCount}</strong> / {questions.length} 题 · 正确率{' '}
            <strong className="text-[#0B7BB8]">{accuracy}%</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => restart()}
            className="duo-btn-green px-6 py-2.5 text-sm inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            再闯一关
          </button>
          <button
            type="button"
            onClick={onExit}
            className="duo-btn-white px-6 py-2.5 text-sm"
          >
            返回关卡
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const isAnswered = selected !== null;
  const isCorrect = selected === current.item.answer;
  const progressPct = Math.round(((index + (isAnswered ? 1 : 0)) / questions.length) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pop-in">
      {/* Header & mode switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5B6778] hover:text-[#1A222D]"
        >
          <ArrowLeft className="w-4 h-4" />
          返回关卡
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#EBF0F5] rounded-xl">
            {([
              { id: 'mixed', label: '综合闯关' },
              { id: 'collocation', label: '组词辨析' },
              { id: 'sentence', label: '造句填空' },
            ] as { id: DrillTab; label: string }[]).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => restart(t.id, roundSize)}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                  tab === t.id ? 'bg-white text-[#1A222D] shadow-sm' : 'text-[#5B6778]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EBF0F5] rounded-xl">
            {([10, 20] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => restart(tab, sz)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg tabular-nums transition-colors ${
                  roundSize === sz ? 'bg-white text-[#1A222D] shadow-sm' : 'text-[#5B6778]'
                }`}
              >
                {sz}题
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-3 rounded-full bg-[#E5E9F0] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#58CC02] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="text-xs font-bold text-[#5B6778] tabular-nums shrink-0">
          {index + 1} / {questions.length}
        </span>
      </div>

      {/* Question Card */}
      <section className="duo-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-[#EDF8FF] text-[#0B7BB8] text-xs font-bold">
            {current.item.subLabel}
          </span>
          <div className="flex items-center gap-2">
            {current.hintText && !isAnswered && (
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-[#FFF4E5] text-[#B45309] text-xs font-bold inline-flex items-center gap-1 hover:bg-[#FFE8C7] transition-colors"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                提示
              </button>
            )}
            <button
              type="button"
              onClick={() => speakChinese(current.fullTextToSpeak, speechRate)}
              className="p-2 rounded-xl text-[#0B7BB8] bg-[#EDF8FF] hover:bg-[#DCF2FF] transition-colors"
              aria-label="朗读题目"
              title="朗读语境"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A222D]">
            {current.item.prompt}
          </h2>

          {current.tianzigeChar && (
            <div className="flex justify-center py-2">
              <div className="tianzige w-24 h-24 rounded-2xl border-2 border-[#B91C1C]/40 flex items-center justify-center font-display text-6xl font-bold text-[#1A222D]">
                {current.tianzigeChar}
              </div>
            </div>
          )}

          {current.item.context && (
            <p className="rounded-2xl bg-[#F7F9FB] px-5 py-4 text-[17px] sm:text-[19px] leading-[1.9] font-display text-[#1A222D]">
              {current.item.context}
            </p>
          )}

          {showHint && current.hintText && !isAnswered && (
            <p className="rounded-xl bg-[#FFF9ED] px-4 py-2.5 text-xs font-medium text-[#9A5B00]">
              提示：{current.hintText}
            </p>
          )}
        </div>

        {/* Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {current.item.options?.map((opt) => {
            const isPicked = selected === opt;
            const isRight = opt === current.item.answer;
            let cls =
              'bg-white border-[#E5E9F0] text-[#1A222D] hover:border-[#1CB0F6] hover:bg-[#F5FBFF]';
            if (isAnswered) {
              if (isRight) {
                cls = 'bg-[#ECF8E0] border-[#58CC02] text-[#2E7D00]';
              } else if (isPicked) {
                cls = 'bg-[#FFF0F0] border-[#FF4B4B] text-[#DC2626]';
              } else {
                cls = 'bg-[#F7F9FB] border-[#E8ECF2] text-[#9CA3AF]';
              }
            }
            return (
              <button
                key={opt}
                type="button"
                disabled={isAnswered}
                onClick={() => handleChoose(opt)}
                className={`p-4 rounded-2xl border-2 border-b-4 text-center font-display text-xl font-bold transition-all active:translate-y-[1px] disabled:cursor-default ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {/* Instant feedback */}
        {isAnswered && (
          <div
            className={`rounded-2xl p-4 sm:p-5 space-y-3 pop-in ${
              isCorrect ? 'bg-[#ECF8E0]' : 'bg-[#FFF0F0]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-[#2E7D00] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div
                    className={`text-sm font-bold ${
                      isCorrect ? 'text-[#2E7D00]' : 'text-[#DC2626]'
                    }`}
                  >
                    {isCorrect ? '回答正确！' : `正确答案是「${current.item.answer}」`}
                  </div>
                  <p className="text-[13px] leading-[1.7] text-[#364152]">
                    {current.item.explanation}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => speakChinese(current.fullTextToSpeak, speechRate)}
                className="p-2 rounded-xl bg-white text-[#0B7BB8] hover:bg-[#EDF8FF] shrink-0"
                aria-label="朗读完整例句"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="duo-btn-green px-5 py-2 text-xs"
              >
                {index + 1 >= questions.length ? '查看成绩' : '下一题 →'}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
