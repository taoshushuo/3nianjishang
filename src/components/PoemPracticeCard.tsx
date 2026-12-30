import { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Lightbulb,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { PoemEntry } from '../data/poemsAndTexts';
import { speakChinese, stopSpeaking } from '../utils/audio';

export type PoemPracticeMode = 'fill' | 'dictation';

export interface GradeCell {
  char: string;
  status: 'correct' | 'wrong' | 'missing' | 'extra';
  typed?: string;
}

export interface LineGrade {
  expectedClean: string;
  actualClean: string;
  correctCount: number;
  totalCount: number;
  accuracy: number;
  isPerfect: boolean;
  cells: GradeCell[];
}

export interface PoemScore {
  correctCount: number;
  totalCount: number;
  accuracy: number;
  isPerfect: boolean;
}

const PUNCT_REGEX = /[，。！？、；：“”‘’（）()《》.,!?;:"'\s]/g;

export function stripPunctuation(text: string): string {
  return text.replace(PUNCT_REGEX, '').trim();
}

/**
 * 字符级精确比对（采用 LCS 对齐，避免漏写/多写一个字导致整句全部判错）
 */
export function gradePoemText(expected: string, actual: string): LineGrade {
  const exp = stripPunctuation(expected);
  const act = stripPunctuation(actual);
  const m = exp.length;
  const n = act.length;

  // Empty expected safeguard
  if (m === 0) {
    return {
      expectedClean: '',
      actualClean: act,
      correctCount: 0,
      totalCount: 0,
      accuracy: 100,
      isPerfect: act.length === 0,
      cells: [],
    };
  }

  // LCS DP table
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (exp[i] === act[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  // Reconstruct aligned ops
  const raw: GradeCell[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (exp[i] === act[j]) {
      raw.push({ char: exp[i], status: 'correct' });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ char: exp[i], status: 'missing' });
      i++;
    } else {
      raw.push({ char: act[j], status: 'extra', typed: act[j] });
      j++;
    }
  }
  while (i < m) {
    raw.push({ char: exp[i], status: 'missing' });
    i++;
  }
  while (j < n) {
    raw.push({ char: act[j], status: 'extra', typed: act[j] });
    j++;
  }

  // Merge adjacent missing + extra into clean 'wrong' substitutions
  const cells: GradeCell[] = [];
  for (let k = 0; k < raw.length; k++) {
    const cur = raw[k];
    const next = raw[k + 1];
    if (cur.status === 'missing' && next && next.status === 'extra') {
      cells.push({ char: cur.char, status: 'wrong', typed: next.char });
      k++;
    } else if (cur.status === 'extra' && next && next.status === 'missing') {
      cells.push({ char: next.char, status: 'wrong', typed: cur.char });
      k++;
    } else {
      cells.push(cur);
    }
  }

  const correctCount = cells.filter((c) => c.status === 'correct').length;
  const extraCount = cells.filter((c) => c.status === 'extra').length;
  const penaltyDenom = m + extraCount;
  const accuracy = penaltyDenom > 0 ? Math.round((correctCount / penaltyDenom) * 100) : 0;
  const isPerfect = correctCount === m && extraCount === 0;

  return {
    expectedClean: exp,
    actualClean: act,
    correctCount,
    totalCount: m,
    accuracy,
    isPerfect,
    cells,
  };
}

interface PoemPracticeCardProps {
  poem: PoemEntry;
  mode: PoemPracticeMode;
  mastered: boolean;
  hideNotes: boolean;
  speechRate: 0.7 | 0.85 | 1.0;
  onToggleMastered: (id: string, label: string) => void;
  onScoreChange?: (poemId: string, score: PoemScore | null) => void;
}

export default function PoemPracticeCard({
  poem,
  mode,
  mastered,
  hideNotes,
  speechRate,
  onToggleMastered,
  onScoreChange,
}: PoemPracticeCardProps) {
  const [inputs, setInputs] = useState<string[]>(() => poem.lines.map(() => ''));
  const [checkedLines, setCheckedLines] = useState<boolean[]>(() => poem.lines.map(() => false));
  const [hintLevels, setHintLevels] = useState<number[]>(() => poem.lines.map(() => 0));
  const [showAnswers, setShowAnswers] = useState(false);
  const [speakingLineIdx, setSpeakingLineIdx] = useState<number | 'all' | null>(null);

  const targets = useMemo(
    () =>
      poem.lines.map((line, i) =>
        mode === 'fill' ? poem.keywordsToMask[i] || stripPunctuation(line) : stripPunctuation(line)
      ),
    [poem.lines, poem.keywordsToMask, mode]
  );

  const grades = useMemo(
    () => targets.map((target, i) => gradePoemText(target, inputs[i] || '')),
    [targets, inputs]
  );

  const checkedCount = checkedLines.filter(Boolean).length;
  const allChecked = checkedCount === poem.lines.length;

  const summary = useMemo<PoemScore | null>(() => {
    if (checkedCount === 0) return null;
    let correct = 0;
    let total = 0;
    let allPerfect = checkedCount === poem.lines.length;
    grades.forEach((g, i) => {
      if (checkedLines[i]) {
        correct += g.correctCount;
        total += g.totalCount + g.cells.filter((c) => c.status === 'extra').length;
        if (!g.isPerfect) allPerfect = false;
      }
    });
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { correctCount: correct, totalCount: total, accuracy, isPerfect: allPerfect && correct > 0 };
  }, [grades, checkedLines, checkedCount, poem.lines.length]);

  const emitScore = (nextChecked: boolean[], nextInputs: string[]) => {
    if (!onScoreChange) return;
    const nextCount = nextChecked.filter(Boolean).length;
    if (nextCount === 0) {
      onScoreChange(poem.id, null);
      return;
    }
    let correct = 0;
    let total = 0;
    let allPerfect = nextCount === poem.lines.length;
    targets.forEach((target, i) => {
      if (nextChecked[i]) {
        const g = gradePoemText(target, nextInputs[i] || '');
        correct += g.correctCount;
        total += g.totalCount + g.cells.filter((c) => c.status === 'extra').length;
        if (!g.isPerfect) allPerfect = false;
      }
    });
    onScoreChange(poem.id, {
      correctCount: correct,
      totalCount: total,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
      isPerfect: allPerfect && correct > 0,
    });
  };

  const handleInputChange = (idx: number, value: string) => {
    const nextInputs = inputs.map((v, i) => (i === idx ? value : v));
    setInputs(nextInputs);
    if (checkedLines[idx]) {
      const nextChecked = checkedLines.map((c, i) => (i === idx ? false : c));
      setCheckedLines(nextChecked);
      emitScore(nextChecked, nextInputs);
    }
  };

  const handleCheckLine = (idx: number) => {
    const nextChecked = checkedLines.map((c, i) => (i === idx ? true : c));
    setCheckedLines(nextChecked);
    emitScore(nextChecked, inputs);
  };

  const handleCheckAll = () => {
    const nextChecked = poem.lines.map(() => true);
    setCheckedLines(nextChecked);
    emitScore(nextChecked, inputs);
  };

  const handleHint = (idx: number) => {
    const target = targets[idx];
    const nextLevel = Math.min(target.length, (hintLevels[idx] || 0) + 1);
    setHintLevels((prev) => prev.map((v, i) => (i === idx ? nextLevel : v)));
    // Fill prefix hint into input gently if user hasn't typed that prefix yet
    const prefix = target.slice(0, nextLevel);
    const currentClean = stripPunctuation(inputs[idx] || '');
    if (!currentClean.startsWith(prefix)) {
      const nextInputs = inputs.map((v, i) => (i === idx ? prefix : v));
      setInputs(nextInputs);
      if (checkedLines[idx]) {
        const nextChecked = checkedLines.map((c, i) => (i === idx ? false : c));
        setCheckedLines(nextChecked);
        emitScore(nextChecked, nextInputs);
      }
    }
  };

  const handleReset = () => {
    const emptyInputs = poem.lines.map(() => '');
    const emptyChecked = poem.lines.map(() => false);
    setInputs(emptyInputs);
    setCheckedLines(emptyChecked);
    setHintLevels(poem.lines.map(() => 0));
    setShowAnswers(false);
    if (speakingLineIdx !== null) {
      stopSpeaking();
      setSpeakingLineIdx(null);
    }
    emitScore(emptyChecked, emptyInputs);
  };

  const handleSpeakLine = (idx: number) => {
    if (speakingLineIdx === idx) {
      stopSpeaking();
      setSpeakingLineIdx(null);
      return;
    }
    setSpeakingLineIdx(idx);
    speakChinese(poem.lines[idx], mode === 'dictation' ? Math.min(speechRate, 0.85) as 0.7 | 0.85 | 1.0 : speechRate, () => {
      setSpeakingLineIdx((cur) => (cur === idx ? null : cur));
    });
  };

  const handleSpeakAll = () => {
    if (speakingLineIdx === 'all') {
      stopSpeaking();
      setSpeakingLineIdx(null);
      return;
    }
    setSpeakingLineIdx('all');
    speakChinese(`${poem.title}。${poem.dynasty}，${poem.author}。${poem.lines.join('')}`, speechRate, () => {
      setSpeakingLineIdx((cur) => (cur === 'all' ? null : cur));
    });
  };

  const renderDiffCells = (grade: LineGrade) => (
    <div className="flex flex-wrap items-center gap-1 mt-2">
      {grade.cells.map((cell, idx) => {
        if (cell.status === 'correct') {
          return (
            <span
              key={idx}
              className="inline-flex items-center justify-center min-w-[1.6rem] h-7 px-1 rounded-lg bg-[#ECF8E0] text-[#2E7D00] font-display text-sm font-bold"
            >
              {cell.char}
            </span>
          );
        }
        if (cell.status === 'wrong') {
          return (
            <span
              key={idx}
              className="inline-flex items-center gap-0.5 px-1.5 h-7 rounded-lg bg-[#FFF0F0] text-[#DC2626] text-xs font-bold"
              title={`应为「${cell.char}」`}
            >
              <span className="line-through opacity-75">{cell.typed}</span>
              <span className="text-[#2E7D00] font-display text-sm">{cell.char}</span>
            </span>
          );
        }
        if (cell.status === 'missing') {
          return (
            <span
              key={idx}
              className="inline-flex items-center justify-center min-w-[1.6rem] h-7 px-1 rounded-lg bg-[#FFF4E5] text-[#D97706] font-display text-sm font-bold ring-1 ring-[#FF9600]/40"
              title="漏字"
            >
              {cell.char}
            </span>
          );
        }
        return (
          <span
            key={idx}
            className="inline-flex items-center justify-center min-w-[1.6rem] h-7 px-1 rounded-lg bg-[#F3F4F6] text-[#9CA3AF] text-xs font-bold line-through"
            title="多字"
          >
            {cell.char}
          </span>
        );
      })}
      <span
        className={`ml-1.5 text-xs font-bold tabular-nums ${
          grade.isPerfect ? 'text-[#2E7D00]' : 'text-[#DC2626]'
        }`}
      >
        {grade.isPerfect ? '全对' : `${grade.accuracy}%`}
      </span>
    </div>
  );

  return (
    <article
      className={`duo-card p-6 sm:p-8 flex flex-col justify-between transition-colors ${
        summary?.isPerfect
          ? '!border-[#58CC02] ring-2 ring-[#58CC02]/20'
          : mastered
          ? '!border-[#9AE061]'
          : ''
      }`}
    >
      <div>
        {/* Card header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-[#1A222D] tracking-[0.04em]">
                《{poem.title}》
              </h2>
              {summary && (
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-bold tabular-nums ${
                    summary.isPerfect
                      ? 'bg-[#ECF8E0] text-[#2E7D00]'
                      : summary.accuracy >= 80
                      ? 'bg-[#EDF8FF] text-[#0B7BB8]'
                      : 'bg-[#FFF4E5] text-[#D97706]'
                  }`}
                >
                  准确度 {summary.accuracy}%
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs font-medium text-[#667085]">
              {poem.dynasty} · {poem.author}
              {poem.rhetoric ? ` · 修辞：${poem.rhetoric}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleSpeakAll}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                speakingLineIdx === 'all'
                  ? 'bg-[#1CB0F6] text-white'
                  : 'bg-[#F3F6FA] text-[#4B5565] hover:text-[#0B7BB8] hover:bg-[#EDF8FF]'
              }`}
              title="朗读全诗"
            >
              {speakingLineIdx === 'all' ? <Square className="w-3 h-3" /> : <Volume2 className="w-3.5 h-3.5" />}
              {speakingLineIdx === 'all' ? '停止' : '听全诗'}
            </button>
          </div>
        </div>

        {/* Interactive lines */}
        <div className="mt-6 space-y-3.5">
          {poem.lines.map((line, idx) => {
            const target = targets[idx];
            const val = inputs[idx] || '';
            const isChecked = checkedLines[idx];
            const grade = grades[idx];
            const keyword = poem.keywordsToMask[idx] || '';
            const parts = mode === 'fill' ? line.split(keyword) : [];
            const linePunct = line.slice(-1).match(/[，。！？；]/)?.[0] || '';
            const isSpeaking = speakingLineIdx === idx;

            return (
              <div
                key={`${poem.id}:${mode}:${idx}`}
                className={`rounded-2xl px-4 py-3 transition-colors ${
                  isChecked
                    ? grade.isPerfect
                      ? 'bg-[#F2FBE9]'
                      : 'bg-[#FFF5F5]'
                    : 'bg-[#F7F9FB]'
                }`}
              >
                {mode === 'fill' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1 poem-cn text-[18px] sm:text-[20px]">
                      <span>{parts[0]}</span>
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => handleInputChange(idx, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCheckLine(idx);
                          }
                        }}
                        placeholder={`${'＿'.repeat(Math.min(4, target.length))}`}
                        aria-label={`第 ${idx + 1} 句填空`}
                        style={{ width: `${Math.max(4.6, target.length * 1.45 + 1.4)}em` }}
                        className={`px-2 py-0.5 text-center font-display text-[17px] sm:text-[19px] font-bold rounded-xl border-2 focus:outline-none transition-colors ${
                          isChecked
                            ? grade.isPerfect
                              ? 'bg-white border-[#58CC02] text-[#2E7D00]'
                              : 'bg-white border-[#FF4B4B] text-[#DC2626]'
                            : 'bg-white border-[#D6DFEB] text-[#1A222D] focus:border-[#1CB0F6]'
                        }`}
                      />
                      <span>{parts.slice(1).join(keyword)}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSpeakLine(idx)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          isSpeaking
                            ? 'bg-[#1CB0F6] text-white'
                            : 'text-[#667085] hover:bg-white hover:text-[#0B7BB8]'
                        }`}
                        aria-label={`朗读第 ${idx + 1} 句`}
                        title="听这一句"
                      >
                        {isSpeaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHint(idx)}
                        className="p-1.5 rounded-lg text-[#D97706] hover:bg-white transition-colors"
                        aria-label={`提示第 ${idx + 1} 句`}
                        title="提示一字"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCheckLine(idx)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-[#0B7BB8] hover:bg-[#EDF8FF] transition-colors"
                      >
                        核对
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#667085] tabular-nums">
                        第 {idx + 1} 句（{target.length} 字）
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSpeakLine(idx)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                            isSpeaking
                              ? 'bg-[#1CB0F6] text-white'
                              : 'bg-[#EDF8FF] text-[#0B7BB8] hover:bg-[#DCF2FF]'
                          }`}
                        >
                          {isSpeaking ? <Square className="w-2.5 h-2.5 fill-current" /> : <Volume2 className="w-3 h-3" />}
                          {isSpeaking ? '停止' : '听本句'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleHint(idx)}
                          className="p-1.5 rounded-lg text-[#D97706] hover:bg-white transition-colors"
                          aria-label={`提示第 ${idx + 1} 句`}
                          title="提示一字"
                        >
                          <Lightbulb className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => handleInputChange(idx, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCheckLine(idx);
                          }
                        }}
                        placeholder={`默写第 ${idx + 1} 句（可省略标点）`}
                        aria-label={`默写第 ${idx + 1} 句`}
                        className={`flex-1 min-w-0 px-3.5 py-2 font-display text-[17px] sm:text-[18px] tracking-[0.06em] rounded-xl border-2 focus:outline-none transition-colors ${
                          isChecked
                            ? grade.isPerfect
                              ? 'bg-white border-[#58CC02] text-[#2E7D00]'
                              : 'bg-white border-[#FF4B4B] text-[#DC2626]'
                            : 'bg-white border-[#D6DFEB] text-[#1A222D] focus:border-[#1CB0F6]'
                        }`}
                      />
                      {linePunct && (
                        <span className="font-display text-lg text-[#8A94A6] shrink-0">{linePunct}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCheckLine(idx)}
                        className="shrink-0 px-3 py-2 rounded-xl text-xs font-bold bg-white text-[#0B7BB8] border border-[#DCE6F2] hover:bg-[#EDF8FF] transition-colors"
                      >
                        核对
                      </button>
                    </div>
                  </div>
                )}

                {/* Per-line character diff */}
                {isChecked && renderDiffCells(grade)}

                {/* Optional reveal answer */}
                {showAnswers && (!isChecked || !grade.isPerfect) && (
                  <p className="mt-1.5 text-xs font-semibold text-[#2E7D00]">
                    参考答案：{mode === 'fill' ? target : line}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Action bar */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCheckAll}
            className="duo-btn-green px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            {allChecked ? '重新核对' : '一键核对全诗'}
          </button>
          <button
            type="button"
            onClick={() => setShowAnswers((v) => !v)}
            className="duo-btn-white px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            {showAnswers ? '隐藏答案' : '看答案'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="duo-btn-white px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            清空重写
          </button>
        </div>

        {/* Summary feedback banner when all checked */}
        {allChecked && summary && (
          <div
            className={`mt-4 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${
              summary.isPerfect
                ? 'bg-[#ECF8E0] text-[#2E7D00]'
                : 'bg-[#FFF4E5] text-[#B45309]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              {summary.isPerfect ? (
                <Check className="w-4 h-4" />
              ) : (
                <X className="w-4 h-4 text-[#DC2626]" />
              )}
              {summary.isPerfect
                ? '全诗一字不差，太棒了！'
                : `共对 ${summary.correctCount} / ${summary.totalCount} 字（准确度 ${summary.accuracy}%）`}
            </span>
            {summary.isPerfect && !mastered && (
              <button
                type="button"
                onClick={() => onToggleMastered(poem.id, `《${poem.title}》`)}
                className="px-3 py-1 rounded-lg bg-[#58CC02] text-white hover:bg-[#4DB802] transition-colors"
              >
                标记已背熟
              </button>
            )}
          </div>
        )}

        {/* Notes (keep respecting hideNotes) */}
        {!hideNotes && poem.notes.length > 0 && (
          <div className="mt-5 rounded-2xl bg-[#F7F9FB] px-5 py-3.5 space-y-1.5">
            {poem.notes.map((n) => (
              <p key={n.term} className="text-[13px] leading-[1.75] text-[#4B5565]">
                <span className="font-bold text-[#1A222D]">{n.term}：</span>
                {n.meaning}
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-end">
        <button
          type="button"
          onClick={() => onToggleMastered(poem.id, `《${poem.title}》`)}
          className={`px-4 py-2 text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors ${
            mastered
              ? 'bg-[#ECF8E0] text-[#2E7D00]'
              : 'bg-[#F3F6FA] text-[#2B3645] hover:bg-[#E7ECF3]'
          }`}
        >
          <Check className="w-3.5 h-3.5" />
          {mastered ? '已背熟' : '标记已背熟'}
        </button>
      </div>
    </article>
  );
}
