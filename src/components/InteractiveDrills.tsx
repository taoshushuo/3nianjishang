import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { shuffle } from '../data/questionBank';
import { QuestionItem } from '../types';
import { playSound } from '../utils/audio';

interface ProofreadCase {
  id: string;
  segments: string[];
  faultIndex: number;
  symbol: 'replace' | 'insert' | 'delete';
  fixOptions: string[];
  correctFix: string;
  correctedSentence: string;
  explanation: string;
}

const PROOFREAD_CASES: ProofreadCase[] = [
  {
    id: 'pr:1',
    segments: ['李老师', '以经', '走了。'],
    faultIndex: 1,
    symbol: 'replace',
    fixOptions: ['把“以”改为“已”', '在“以经”前增补“都”', '删除“走了”', '把“老师”改为“同学”'],
    correctFix: '把“以”改为“已”',
    correctedSentence: '李老师已经走了。',
    explanation: 'PDF 必考例句：“以经”是错别字，应使用改正符号把“以”改为“已”。',
  },
  {
    id: 'pr:2',
    segments: ['他穿着一件灰色的上衣，', '一顶蓝色的帽子。'],
    faultIndex: 1,
    symbol: 'insert',
    fixOptions: ['在“一顶”前增补“戴着”', '删去“蓝色的”', '把“穿着”改为“拿着”', '把“上衣”改为“裤子”'],
    correctFix: '在“一顶”前增补“戴着”',
    correctedSentence: '他穿着一件灰色的上衣，戴着一顶蓝色的帽子。',
    explanation: 'PDF 必考例句：帽子不能“穿着”，应使用增补符号在“一顶”前加上“戴着”。',
  },
  {
    id: 'pr:3',
    segments: ['菜园里种了很多蔬菜，', '有土豆、黄瓜、', '西瓜', '和西红柿。'],
    faultIndex: 2,
    symbol: 'delete',
    fixOptions: ['删去“西瓜”', '把“蔬菜”改为“植物”', '在“土豆”前增补“红红的”', '删去“黄瓜”'],
    correctFix: '删去“西瓜”',
    correctedSentence: '菜园里种了很多蔬菜，有土豆、黄瓜和西红柿。',
    explanation: 'PDF 必考例句：西瓜属于水果，不属于蔬菜（归类不当），应用删除符号删去“西瓜”。',
  },
  {
    id: 'pr:4',
    segments: ['秋天的雨，', '有一合', '五彩缤纷的颜料。'],
    faultIndex: 1,
    symbol: 'replace',
    fixOptions: ['把“合”改为“盒”', '删去“五彩缤纷的”', '增补“非常”', '把“颜料”改为“画笔”'],
    correctFix: '把“合”改为“盒”',
    correctedSentence: '秋天的雨，有一盒五彩缤纷的颜料。',
    explanation: '“一合颜料”是错别字，量词“盒”才是装颜料的盒子，用改正符号修改。',
  },
  {
    id: 'pr:5',
    segments: ['果园里种了许多果树，', '有苹果树、梨树、', '白菜', '和橘子树。'],
    faultIndex: 2,
    symbol: 'delete',
    fixOptions: ['删去“白菜”', '把“果树”改为“庄稼”', '在“白菜”前增补“大”', '删去“苹果树”'],
    correctFix: '删去“白菜”',
    correctedSentence: '果园里种了许多果树，有苹果树、梨树和橘子树。',
    explanation: '白菜是蔬菜不是果树，归类不当，应使用删除符号去掉“白菜”。',
  },
  {
    id: 'pr:6',
    segments: ['联欢会上，', '穿戴着', '整洁的校服和鲜艳的红领巾。'],
    faultIndex: 0,
    symbol: 'insert',
    fixOptions: ['在“穿戴着”前增补主语“同学们”', '删去“鲜艳的”', '把“校服”改为“衣裳”', '删去“联欢会上，”'],
    correctFix: '在“穿戴着”前增补主语“同学们”',
    correctedSentence: '联欢会上，同学们穿戴着整洁的校服和鲜艳的红领巾。',
    explanation: '原句缺少主语“谁穿戴着”，应使用增补符号补上主语“同学们”。',
  },
  {
    id: 'pr:7',
    segments: ['上课铃响了，', '大家', '陆续', '赶紧', '跑进教室。'],
    faultIndex: 2,
    symbol: 'delete',
    fixOptions: ['删去“陆续”或“赶紧”使语义不矛盾', '把“教室”改为“操场”', '增补“慢慢地”', '删去“大家”'],
    correctFix: '删去“陆续”或“赶紧”使语义不矛盾',
    correctedSentence: '上课铃响了，大家赶紧跑进教室。',
    explanation: '“陆续”和“赶紧”连用重复啰嗦且语境偏慢，删去“陆续”更通顺。',
  },
  {
    id: 'pr:8',
    segments: ['小刚', '克苦', '学习，', '成绩进步很快。'],
    faultIndex: 1,
    symbol: 'replace',
    fixOptions: ['把“克”改为“刻”', '删去“很快”', '在“学习”前增补“天天”', '把“成绩”改为“作业”'],
    correctFix: '把“克”改为“刻”',
    correctedSentence: '小刚刻苦学习，成绩进步很快。',
    explanation: '正确词语是“刻苦”，用改正符号把“克”改成“刻”。',
  },
];

interface TileCase {
  id: string;
  category: 'poetry' | 'excerpts';
  source: string;
  clue: string;
  tokens: string[];
  distractors: string[];
  fullSentence: string;
  explanation: string;
}

const TILE_CASES: TileCase[] = [
  {
    id: 'tile:1',
    category: 'poetry',
    source: '《望洞庭》唐·刘禹锡',
    clue: '遥望洞庭山水翠，____',
    tokens: ['白银盘', '里', '一', '青螺', '。'],
    distractors: ['白玉盘', '绿螺'],
    fullSentence: '白银盘里一青螺。',
    explanation: '把月光下的洞庭湖比作白银盘，把湖中的君山比作青螺。',
  },
  {
    id: 'tile:2',
    category: 'poetry',
    source: '《山行》唐·杜牧',
    clue: '停车坐爱枫林晚，____',
    tokens: ['霜叶', '红于', '二月', '花', '。'],
    distractors: ['枫叶', '三月'],
    fullSentence: '霜叶红于二月花。',
    explanation: '“红于”是“比……红”的意思。',
  },
  {
    id: 'tile:3',
    category: 'poetry',
    source: '《夜书所见》宋·叶绍翁',
    clue: '知有儿童挑促织，____',
    tokens: ['夜深', '篱落', '一灯', '明', '。'],
    distractors: ['月黑', '渔灯'],
    fullSentence: '夜深篱落一灯明。',
    explanation: '“篱落”是篱笆的意思。',
  },
  {
    id: 'tile:4',
    category: 'poetry',
    source: '《早发白帝城》唐·李白',
    clue: '两岸猿声啼不住，____',
    tokens: ['轻舟', '已过', '万重', '山', '。'],
    distractors: ['孤帆', '千重'],
    fullSentence: '轻舟已过万重山。',
    explanation: '与“千里江陵一日还”呼应，写出船行极快。',
  },
  {
    id: 'tile:5',
    category: 'poetry',
    source: '《望天门山》唐·李白',
    clue: '两岸青山相对出，____',
    tokens: ['孤帆', '一片', '日边', '来', '。'],
    distractors: ['轻舟', '天边'],
    fullSentence: '孤帆一片日边来。',
    explanation: '天门山隔江相对而立，一只小船从太阳升起的方向驶来。',
  },
  {
    id: 'tile:6',
    category: 'poetry',
    source: '《饮湖上初晴后雨》宋·苏轼',
    clue: '欲把西湖比西子，____',
    tokens: ['淡妆', '浓抹', '总', '相宜', '。'],
    distractors: ['晴方好', '雨亦奇'],
    fullSentence: '淡妆浓抹总相宜。',
    explanation: '运用比喻，赞美西湖无论晴天雨天都美丽动人。',
  },
  {
    id: 'tile:7',
    category: 'poetry',
    source: '《司马光》文言文',
    clue: '众皆弃去，____',
    tokens: ['光', '持石', '击瓮', '破之', '，', '水迸', '，', '儿得活', '。'],
    distractors: ['水进', '弃去'],
    fullSentence: '光持石击瓮破之，水迸，儿得活。',
    explanation: '注意教材原文是“水迸（涌出）”，不要写成“水进”。',
  },
  {
    id: 'tile:8',
    category: 'poetry',
    source: '日积月累 · 意志主题《荀子》',
    clue: '锲而舍之，朽木不折；____',
    tokens: ['锲而不舍', '，', '金石', '可镂', '。'],
    distractors: ['其利断金', '泰山移'],
    fullSentence: '锲而不舍，金石可镂。',
    explanation: '一直坚持雕刻不放弃，连金属和石头都能刻出花纹。',
  },
  {
    id: 'tile:9',
    category: 'excerpts',
    source: '《秋天的雨》必默片段',
    clue: '黄黄的叶子像____',
    tokens: ['一把把', '小扇子', '，', '扇哪扇哪', '，', '扇走了', '夏天的炎热', '。'],
    distractors: ['一枚枚邮票', '秋天的凉爽'],
    fullSentence: '一把把小扇子，扇哪扇哪，扇走了夏天的炎热。',
    explanation: '银杏叶像小扇子，扇走炎热；枫叶像邮票，邮来凉爽。',
  },
  {
    id: 'tile:10',
    category: 'excerpts',
    source: '《大自然的声音》必默片段',
    clue: '当小雨滴汇聚起来，他们便一起唱着歌：____',
    tokens: ['小溪淙淙', '，', '流向河流', '；', '河流潺潺', '，', '流向大海', '。'],
    distractors: ['小溪潺潺', '河流淙淙'],
    fullSentence: '小溪淙淙，流向河流；河流潺潺，流向大海。',
    explanation: '注意顺序：小溪淙淙 → 河流潺潺 → 大海哗哗，汹涌澎湃！',
  },
];

interface ProofreadDrillProps {
  soundEnabled: boolean;
  onRecordAnswer: (question: QuestionItem, isCorrect: boolean, userAnswer: string, isMistakeRetry?: boolean) => void;
  onExit: () => void;
}

export function ProofreadDrill({ soundEnabled, onRecordAnswer, onExit }: ProofreadDrillProps) {
  const cases = useMemo(() => shuffle(PROOFREAD_CASES), []);
  const [idx, setIdx] = useState(0);
  const [pickedSeg, setPickedSeg] = useState<number | null>(null);
  const [pickedSymbol, setPickedSymbol] = useState<'replace' | 'insert' | 'delete' | null>(null);
  const [pickedFix, setPickedFix] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ correct: boolean } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const cur = cases[idx];
  const shuffledFixes = useMemo(() => shuffle(cur.fixOptions), [cur]);

  const symbolLabel: Record<'replace' | 'insert' | 'delete', string> = {
    replace: '改正符号',
    insert: '增补符号',
    delete: '删除符号',
  };

  const handleSubmit = () => {
    if (pickedSeg === null || !pickedSymbol || !pickedFix || submitted) return;
    const isCorrect =
      pickedSeg === cur.faultIndex &&
      pickedSymbol === cur.symbol &&
      pickedFix === cur.correctFix;
    setSubmitted({ correct: isCorrect });
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      playSound('correct', soundEnabled);
    } else {
      playSound('wrong', soundEnabled);
    }

    const q: QuestionItem = {
      id: `q:pr:${cur.id}`,
      category: 'sentences',
      type: 'choice',
      prompt: `修改病句：“${cur.segments.join('')}”应使用哪种修改方法？`,
      options: cur.fixOptions,
      answer: cur.correctFix,
      explanation: `${cur.explanation} 修改后：${cur.correctedSentence}`,
    };
    onRecordAnswer(q, isCorrect, `${symbolLabel[pickedSymbol]}：${pickedFix}`, false);
  };

  const handleNext = () => {
    if (idx + 1 >= cases.length) {
      setDone(true);
      playSound('fanfare', soundEnabled);
      return;
    }
    setIdx((i) => i + 1);
    setPickedSeg(null);
    setPickedSymbol(null);
    setPickedFix(null);
    setSubmitted(null);
  };

  useEffect(() => {
    if (done) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (submitted) {
          e.preventDefault();
          handleNext();
        } else if (pickedSeg !== null && pickedSymbol && pickedFix) {
          e.preventDefault();
          handleSubmit();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, submitted, pickedSeg, pickedSymbol, pickedFix, idx]);

  if (done) {
    return (
      <div className="max-w-xl mx-auto duo-card p-8 sm:p-11 text-center pop-in">
        <div className="w-16 h-16 rounded-3xl bg-[#F0FBE5] text-[#46A302] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="mt-5 font-display text-3xl font-bold text-[#1A222D]">病句诊所出诊完成！</h2>
        <p className="mt-2.5 text-[15px] text-[#5B6778] tabular-nums">
          共诊断 {cases.length} 句 · 准确治愈 <span className="font-bold text-[#46A302]">{correctCount}</span> 句
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={() => {
              setIdx(0);
              setPickedSeg(null);
              setPickedSymbol(null);
              setPickedFix(null);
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

      <div className="duo-card p-6 sm:p-9 space-y-7">
        <div>
          <div className="text-xs font-bold text-[#1899D6]">第 1 步 · 点选病句错处</div>
          <div className="mt-3 p-4 sm:p-5 rounded-2xl bg-[#F7F9FB] flex flex-wrap items-center gap-2">
            {cur.segments.map((seg, sIdx) => {
              const selected = pickedSeg === sIdx;
              const isTrueFault = sIdx === cur.faultIndex;
              let cls = 'bg-white border-[#E5E9F0] text-[#1A222D] hover:border-[#1CB0F6]';
              if (submitted) {
                if (isTrueFault) cls = 'bg-[#F0FBE5] border-[#58CC02] text-[#3E8E00] font-bold';
                else if (selected) cls = 'bg-[#FFF0F0] border-[#FF4B4B] text-[#DC2626]';
              } else if (selected) {
                cls = 'bg-[#EFF9FF] border-[#1CB0F6] text-[#0E7EB3]';
              }
              return (
                <button
                  key={`${seg}:${sIdx}`}
                  type="button"
                  disabled={!!submitted}
                  onClick={() => {
                    playSound('click', soundEnabled);
                    setPickedSeg(sIdx);
                  }}
                  className={`px-3.5 py-2.5 rounded-2xl border-2 border-b-4 font-display text-lg sm:text-xl transition-all active:translate-y-[2px] active:border-b-2 ${cls}`}
                >
                  {seg}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-xs font-bold text-[#1899D6]">第 2 步 · 选择修改符号</div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {(['replace', 'insert', 'delete'] as const).map((sym) => {
              const active = pickedSymbol === sym;
              return (
                <button
                  key={sym}
                  type="button"
                  disabled={!!submitted}
                  onClick={() => {
                    playSound('click', soundEnabled);
                    setPickedSymbol(sym);
                  }}
                  className={`p-3.5 rounded-2xl border-2 border-b-4 flex flex-col items-center gap-2 transition-all active:translate-y-[2px] active:border-b-2 ${
                    active
                      ? 'bg-[#EFF9FF] border-[#1CB0F6] text-[#0E7EB3]'
                      : 'bg-white border-[#E5E9F0] text-[#1A222D] hover:border-[#CBD5E1]'
                  }`}
                >
                  {sym === 'replace' && (
                    <svg viewBox="0 0 88 34" className="w-16 h-7" aria-hidden="true">
                      <ellipse cx="22" cy="20" rx="13" ry="8" fill="none" stroke="#DC2626" strokeWidth="2" />
                      <path d="M35 18 Q51 8 65 15" fill="none" stroke="#DC2626" strokeWidth="2" />
                      <ellipse cx="69" cy="20" rx="10" ry="8" fill="none" stroke="#DC2626" strokeWidth="2" />
                    </svg>
                  )}
                  {sym === 'insert' && (
                    <svg viewBox="0 0 88 34" className="w-16 h-7" aria-hidden="true">
                      <path d="M12 26 Q28 26 36 14 Q44 26 60 26" fill="none" stroke="#1899D6" strokeWidth="2" />
                      <ellipse cx="52" cy="12" rx="13" ry="7" fill="none" stroke="#1899D6" strokeWidth="2" />
                    </svg>
                  )}
                  {sym === 'delete' && (
                    <svg viewBox="0 0 88 34" className="w-16 h-7" aria-hidden="true">
                      <ellipse cx="32" cy="20" rx="17" ry="8" fill="none" stroke="#46A302" strokeWidth="2" />
                      <path d="M49 20 Q63 20 67 10" fill="none" stroke="#46A302" strokeWidth="2" />
                      <circle cx="70" cy="8" r="3" fill="none" stroke="#46A302" strokeWidth="1.8" />
                    </svg>
                  )}
                  <span className="text-xs font-bold">{symbolLabel[sym]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-xs font-bold text-[#1899D6]">第 3 步 · 选择改法</div>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {shuffledFixes.map((fix) => {
              const active = pickedFix === fix;
              return (
                <button
                  key={fix}
                  type="button"
                  disabled={!!submitted}
                  onClick={() => {
                    playSound('click', soundEnabled);
                    setPickedFix(fix);
                  }}
                  className={`min-h-[54px] px-4 py-3 rounded-2xl border-2 border-b-4 text-left text-[15px] font-semibold transition-all active:translate-y-[2px] active:border-b-2 ${
                    active
                      ? 'bg-[#EFF9FF] border-[#1CB0F6] text-[#0E7EB3]'
                      : 'bg-white border-[#E5E9F0] text-[#1A222D] hover:border-[#1CB0F6]/60'
                  }`}
                >
                  {fix}
                </button>
              );
            })}
          </div>
        </div>

        {!submitted ? (
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              disabled={pickedSeg === null || !pickedSymbol || !pickedFix}
              onClick={handleSubmit}
              className="duo-btn-green px-7 py-3 text-sm"
            >
              提交诊断方案
            </button>
          </div>
        ) : (
          <div
            className={`rounded-2xl border-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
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
                    ? '小医生太棒啦！病句彻底治好，+15 积分'
                    : `应圈出「${cur.segments[cur.faultIndex]}」，用「${symbolLabel[cur.symbol]}」：${cur.correctFix}`}
                </div>
                <p className="mt-1.5 text-sm text-[#1A222D] font-bold">改后原句：{cur.correctedSentence}</p>
                <p className="mt-1 text-sm leading-[1.8] text-[#364152]">{cur.explanation}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="duo-btn-green px-6 py-3 text-sm whitespace-nowrap shrink-0 self-end sm:self-center"
            >
              {idx + 1 >= cases.length ? '查看总结' : '下一句'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface TileBuilderDrillProps {
  soundEnabled: boolean;
  onRecordAnswer: (question: QuestionItem, isCorrect: boolean, userAnswer: string, isMistakeRetry?: boolean) => void;
  onExit: () => void;
}

export function TileBuilderDrill({ soundEnabled, onRecordAnswer, onExit }: TileBuilderDrillProps) {
  const cases = useMemo(() => shuffle(TILE_CASES), []);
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
      id: `q:tile:${cur.id}`,
      category: cur.category,
      type: 'choice',
      prompt: `补全${cur.source}名句：`,
      context: cur.clue,
      options: shuffle([
        cur.fullSentence,
        ...cur.distractors.map((d) => cur.fullSentence.replace(cur.tokens[0], d)),
        cur.tokens.slice().reverse().join(''),
      ]).filter((v, i, a) => a.indexOf(v) === i),
      answer: cur.fullSentence,
      explanation: `${cur.source}原文：“${cur.fullSentence}” ${cur.explanation}`,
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
        <h2 className="mt-5 font-display text-3xl font-bold text-[#1A222D]">选字拼句通关！</h2>
        <p className="mt-2.5 text-[15px] text-[#5B6778] tabular-nums">
          共拼写 {cases.length} 句 · 拼对 <span className="font-bold text-[#46A302]">{correctCount}</span> 句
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

      <div className="duo-card p-6 sm:p-9 space-y-7">
        <div>
          <div className="text-xs font-bold text-[#1899D6]">{cur.source}</div>
          <h2 className="mt-2.5 font-display text-xl sm:text-2xl font-bold text-[#1A222D] leading-[1.6]">
            {cur.clue}
          </h2>
        </div>

        {/* Assembled drop zone */}
        <div className="min-h-[76px] p-4 rounded-2xl bg-[#F7F9FB] border-2 border-dashed border-[#CBD5E1] flex flex-wrap items-center gap-2.5">
          {chosenIndices.length === 0 ? (
            <span className="text-sm text-[#94A3B8]">点击下方字块拼句</span>
          ) : (
            chosenIndices.map((poolIdx, pos) => (
              <button
                key={`${poolIdx}:${pos}`}
                type="button"
                disabled={!!submitted}
                onClick={() => handleRemoveChosen(pos)}
                className={`px-3.5 py-2 rounded-2xl font-display text-lg font-bold border-2 border-b-4 transition-all active:translate-y-[2px] active:border-b-2 ${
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

        {/* Shuffled tile pool */}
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
              检查拼句
            </button>
          </div>
        ) : (
          <div
            className={`rounded-2xl border-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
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
                    ? '一字不差！拼句成功，+15 积分'
                    : `正确句子是「${cur.fullSentence}」`}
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
