import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { shuffle } from '../data/questionBank';
import { QuestionItem } from '../types';
import { playSound } from '../utils/audio';

interface SentenceLabCase {
  id: string;
  modeTag: string;
  prompt: string;
  source: string;
  tokens: string[];
  distractors: string[];
  fullSentence: string;
  explanation: string;
}

const SENTENCE_LAB_CASES: SentenceLabCase[] = [
  {
    id: 'sl:1',
    modeTag: '反问改陈述',
    prompt: '这样糊里糊涂地背，有什么用呢？',
    source: '改写成陈述句',
    tokens: ['这样糊里糊涂地背', '，', '没有', '什么用', '。'],
    distractors: ['很有', '呢', '？'],
    fullSentence: '这样糊里糊涂地背，没有什么用。',
    explanation: '反问改陈述：“有……吗/呢”改成“没有”，去掉语气词“呢”，问号改句号。',
  },
  {
    id: 'sl:2',
    modeTag: '反问改陈述',
    prompt: '你难道不知道狗是会叫的？',
    source: '改写成陈述句',
    tokens: ['你', '应该知道', '狗是会叫的', '。'],
    distractors: ['不知道', '难道', '？'],
    fullSentence: '你应该知道狗是会叫的。',
    explanation: '反问改陈述：删去“难道”“不”，表达肯定意思“你应该知道”，问号改句号。',
  },
  {
    id: 'sl:3',
    modeTag: '陈述改反问',
    prompt: '我不能离开自己的阵地。',
    source: '改写成反问句',
    tokens: ['我', '怎么能', '离开自己的阵地', '呢', '？'],
    distractors: ['不能', '啊', '。'],
    fullSentence: '我怎么能离开自己的阵地呢？',
    explanation: '陈述改反问：把“不能”改成“怎么能”，句末加上“呢？”，语气更强烈。',
  },
  {
    id: 'sl:4',
    modeTag: '缩句实战',
    prompt: '古老的铜钟，挂在大青树粗壮的枝干上。',
    source: '保留“谁干什么”主干',
    tokens: ['铜钟', '挂在', '枝干上', '。'],
    distractors: ['古老的', '大青树', '粗壮的'],
    fullSentence: '铜钟挂在枝干上。',
    explanation: '删去“的”字前的修饰词“古老的”“大青树粗壮的”，留下“铜钟挂在枝干上。”',
  },
  {
    id: 'sl:5',
    modeTag: '缩句实战',
    prompt: '练习啼叫的小狗洪亮地喔喔叫起来。',
    source: '删去修饰成分，留下主干',
    tokens: ['小狗', '叫起来', '。'],
    distractors: ['练习啼叫的', '洪亮地', '喔喔'],
    fullSentence: '小狗叫起来。',
    explanation: '删去“练习啼叫的”“洪亮地”和拟声词“喔喔”，主干是“小狗叫起来。”',
  },
  {
    id: 'sl:6',
    modeTag: '缩句实战',
    prompt: '秋天的雨藏着非常好闻的气味。',
    source: '保留“着”字和主干',
    tokens: ['雨', '藏着', '气味', '。'],
    distractors: ['秋天的', '非常', '好闻的'],
    fullSentence: '雨藏着气味。',
    explanation: '“着、了、过”必须保留！删去“秋天的”“非常好闻的”，留下“雨藏着气味。”',
  },
  {
    id: 'sl:7',
    modeTag: '缩句实战',
    prompt: '道路两旁的梧桐树掉下了一片片金黄金黄的叶子。',
    source: '保留“了”字和主干',
    tokens: ['梧桐树', '掉下了', '叶子', '。'],
    distractors: ['道路两旁的', '一片片', '金黄金黄的'],
    fullSentence: '梧桐树掉下了叶子。',
    explanation: '保留“了”字，删去地点词、数量词“一片片”和形容词“金黄金黄的”。',
  },
  {
    id: 'sl:8',
    modeTag: '仿写排比',
    prompt: '向……向……向……',
    source: '连贯排比仿写',
    tokens: ['花儿', '向小鸟问好', '，', '向太阳招手', '，', '向大树点头', '。'],
    distractors: ['向课本微笑', '然后'],
    fullSentence: '花儿向小鸟问好，向太阳招手，向大树点头。',
    explanation: '连用三个“向……”，用拟人手法写出花儿快乐有礼貌的样子。',
  },
  {
    id: 'sl:9',
    modeTag: '仿写关联词',
    prompt: '一面……一面……',
    source: '同时做两件事',
    tokens: ['妈妈', '一面', '炒菜', '，', '一面', '听歌', '。'],
    distractors: ['一边', '而且'],
    fullSentence: '妈妈一面炒菜，一面听歌。',
    explanation: '“一面……一面……”连接两个同时进行的动作。',
  },
  {
    id: 'sl:10',
    modeTag: '仿写排比',
    prompt: '它的叫声是那么逼真，那么好听，那么洪亮。',
    source: '用“那么……那么……那么……”仿写',
    tokens: ['那个面包', '是', '那么香甜', '，', '那么松软', '，', '那么好吃', '。'],
    distractors: ['非常', '而且'],
    fullSentence: '那个面包是那么香甜，那么松软，那么好吃。',
    explanation: '三个“那么”并列，依次从味道、手感和整体感受进行描写。',
  },
  {
    id: 'sl:11',
    modeTag: '顶真接龙',
    prompt: '弯弯的小桥下面是哗哗的河水，____',
    source: '句尾接句首（顶真手法）',
    tokens: ['哗哗的河水', '惊醒了', '树上的小鸟', '，', '树上的小鸟', '唱了起来', '。'],
    distractors: ['弯弯的小桥', '安静的森林'],
    fullSentence: '哗哗的河水惊醒了树上的小鸟，树上的小鸟唱了起来。',
    explanation: '顶真就像句子接龙：前一句末尾的词作为下一句开头的词。',
  },
  {
    id: 'sl:12',
    modeTag: '扩句实战',
    prompt: '落叶像小巴掌。',
    source: '加上数量词与颜色修饰',
    tokens: ['一片片', '金黄的', '落叶', '像', '金色的', '小巴掌', '。'],
    distractors: ['掉下了', '很大'],
    fullSentence: '一片片金黄的落叶像金色的小巴掌。',
    explanation: '扩句秘诀：加数量词（一片片）和形容词（金黄的、金色的），扩得出去缩得回来。',
  },
];

interface SentenceLabDrillProps {
  soundEnabled: boolean;
  onRecordAnswer: (question: QuestionItem, isCorrect: boolean, userAnswer: string, isMistakeRetry?: boolean) => void;
  onExit: () => void;
}

export default function SentenceLabDrill({ soundEnabled, onRecordAnswer, onExit }: SentenceLabDrillProps) {
  const cases = useMemo(() => shuffle(SENTENCE_LAB_CASES), []);
  const [idx, setIdx] = useState(0);
  const [chosenIndices, setChosenIndices] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState<{ correct: boolean } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const cur = cases[idx];
  const pool = useMemo(() => shuffle([...cur.tokens, ...cur.distractors]), [cur]);
  const assembled = chosenIndices.map((i) => pool[i]).join('');

  const handleTapPool = (poolIdx: number) => {
    if (submitted || chosenIndices.includes(poolIdx)) return;
    playSound('click', soundEnabled);
    setChosenIndices((prev) => [...prev, poolIdx]);
  };

  const handleRemoveChosen = (pos: number) => {
    if (submitted) return;
    setChosenIndices((prev) => prev.filter((_, i) => i !== pos));
  };

  const handleSubmit = () => {
    if (submitted || chosenIndices.length === 0) return;
    const isCorrect = assembled === cur.fullSentence;
    setSubmitted({ correct: isCorrect });
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      playSound('correct', soundEnabled);
    } else {
      playSound('wrong', soundEnabled);
    }

    const q: QuestionItem = {
      id: `q:sl:${cur.id}`,
      category: 'sentences',
      type: 'choice',
      prompt: `【${cur.modeTag}】${cur.prompt}（${cur.source}）`,
      options: shuffle([
        cur.fullSentence,
        cur.prompt,
        cur.tokens.slice(0, Math.max(2, cur.tokens.length - 1)).join('') + '。',
      ]).filter((v, i, a) => a.indexOf(v) === i),
      answer: cur.fullSentence,
      explanation: `${cur.explanation} 参考答案：“${cur.fullSentence}”`,
    };
    onRecordAnswer(q, isCorrect, assembled, false);
  };

  const handleNext = () => {
    if (idx + 1 >= cases.length) {
      setDone(true);
      playSound('fanfare', soundEnabled);
      return;
    }
    setIdx((i) => i + 1);
    setChosenIndices([]);
    setSubmitted(null);
  };

  useEffect(() => {
    if (done) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (submitted) {
          e.preventDefault();
          handleNext();
        } else if (chosenIndices.length > 0) {
          e.preventDefault();
          handleSubmit();
        }
      } else if (e.key === 'Backspace' && !submitted && chosenIndices.length > 0) {
        e.preventDefault();
        setChosenIndices((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, submitted, chosenIndices, idx]);

  if (done) {
    return (
      <div className="max-w-xl mx-auto duo-card p-8 sm:p-11 text-center pop-in">
        <div className="w-16 h-16 rounded-3xl bg-[#F0FBE5] text-[#46A302] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="mt-5 font-display text-3xl font-bold text-[#1A222D]">仿写与句型转换通关！</h2>
        <p className="mt-2.5 text-[15px] text-[#5B6778] tabular-nums">
          共完成 {cases.length} 句 · 拼对 <span className="font-bold text-[#46A302]">{correctCount}</span> 句
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={() => {
              setIdx(0);
              setChosenIndices([]);
              setSubmitted(null);
              setCorrectCount(0);
              setDone(false);
            }}
            className="duo-btn-green px-6 py-3 text-sm inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            再来一轮
          </button>
          <button
            type="button"
            onClick={onExit}
            className="duo-btn-white px-6 py-3 text-sm"
          >
            返回关卡
          </button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(((idx + (submitted ? 1 : 0)) / cases.length) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-6 pop-in">
      <div className="flex items-center gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={onExit}
          className="duo-btn-white p-2.5 text-[#5B6778] shrink-0"
          aria-label="返回关卡"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 duo-progress-track h-3.5">
          <div
            className="h-full bg-[#58CC02] duo-progress-fill transition-all duration-300"
            style={{ width: `${Math.max(6, progressPct)}%` }}
          />
        </div>
        <span className="text-xs font-bold text-[#5B6778] tabular-nums shrink-0">
          {idx + 1} / {cases.length}
        </span>
      </div>

      <div className="duo-card p-6 sm:p-9 space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded-xl bg-[#EDF8FF] text-[#0E7EB3]">
              {cur.modeTag}
            </span>
            <span className="text-[#667085]">{cur.source}</span>
          </div>
          <h2 className="mt-3 font-display text-xl sm:text-2xl font-bold text-[#1A222D] leading-[1.65]">
            {cur.prompt}
          </h2>
        </div>

        {/* Drop zone */}
        <div className="min-h-[80px] p-4 rounded-2xl bg-[#F7F9FB] border-2 border-dashed border-[#CBD5E1] flex flex-wrap items-center gap-2.5">
          {chosenIndices.length === 0 ? (
            <span className="text-sm text-[#94A3B8]">点击下方词块拼句</span>
          ) : (
            chosenIndices.map((poolIdx, pos) => (
              <button
                key={`${poolIdx}:${pos}`}
                type="button"
                disabled={!!submitted}
                onClick={() => handleRemoveChosen(pos)}
                className={`px-3.5 py-2 rounded-2xl font-display text-base sm:text-lg font-bold border-2 border-b-4 transition-all active:translate-y-[2px] active:border-b-2 ${
                  submitted
                    ? submitted.correct
                      ? 'bg-[#F0FBE5] border-[#58CC02] text-[#3E8E00]'
                      : 'bg-[#FFF0F0] border-[#FF4B4B] text-[#DC2626]'
                    : 'bg-white border-[#1CB0F6] text-[#0E7EB3] hover:bg-[#EFF9FF]'
                }`}
              >
                {pool[poolIdx]}
              </button>
            ))
          )}
        </div>

        {/* Shuffled word tile bank */}
        <div className="flex flex-wrap gap-2.5">
          {pool.map((token, pIdx) => {
            const used = chosenIndices.includes(pIdx);
            return (
              <button
                key={`${token}:${pIdx}`}
                type="button"
                disabled={used || !!submitted}
                onClick={() => handleTapPool(pIdx)}
                className={`px-4 py-2.5 rounded-2xl border-2 border-b-4 font-display text-base sm:text-lg font-bold transition-all active:translate-y-[2px] active:border-b-2 ${
                  used
                    ? 'bg-[#F1F4F8] border-[#E5E9F0] border-b-2 text-transparent select-none'
                    : 'bg-white border-[#E5E9F0] text-[#1A222D] hover:border-[#1CB0F6] hover:bg-[#F5FBFF]'
                }`}
              >
                {token}
              </button>
            );
          })}
        </div>

        {!submitted ? (
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={chosenIndices.length === 0}
              onClick={() => setChosenIndices([])}
              className="duo-btn-white px-4 py-2.5 text-xs disabled:opacity-40"
            >
              清空重拼
            </button>
            <button
              type="button"
              disabled={chosenIndices.length === 0}
              onClick={handleSubmit}
              className="duo-btn-green px-7 py-3 text-sm"
            >
              检查句子
            </button>
          </div>
        ) : (
          <div
            className={`sticky bottom-[76px] md:static z-20 rounded-2xl border-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg md:shadow-none ${
              submitted.correct
                ? 'bg-[#F0FBE5] border-[#58CC02]/40 celebrate-pop'
                : 'bg-[#FFF0F0] border-[#FF4B4B]/40 shake-x'
            }`}
          >
            <div className="flex items-start gap-3">
              {submitted.correct ? (
                <CheckCircle2 className="w-6 h-6 text-[#46A302] shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-6 h-6 text-[#DC2626] shrink-0 mt-0.5" />
              )}
              <div>
                <div className={`text-base font-bold ${submitted.correct ? 'text-[#3E8E00]' : 'text-[#DC2626]'}`}>
                  {submitted.correct
                    ? '拼句精准！+15 积分'
                    : `参考句子：「${cur.fullSentence}」`}
                </div>
                <p className="mt-1.5 text-sm leading-[1.8] text-[#364152]">{cur.explanation}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="duo-btn-green px-6 py-3 text-sm whitespace-nowrap shrink-0 self-end sm:self-center"
            >
              {idx + 1 >= cases.length ? '查看成绩' : '下一句'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
