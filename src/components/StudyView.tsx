import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Eye, EyeOff, Mic, PenLine, Play, ScrollText, Search, Square, Volume2, VolumeX, X } from 'lucide-react';
import {
  CHARACTER_TRAITS,
  EXTRA_EXAM_POINTS,
  FAIRY_TALE_SAMPLES,
  FAIRY_TALES,
  LESSON_FEATURES,
  ORAL_COMM_POINTS,
  POEMS,
  PROVERBS,
  SENTENCE_GUIDES,
  SIMA_GUANG,
  TEXT_EXCERPTS,
} from '../data/poemsAndTexts';
import {
  HIGH_FREQ_WORDS,
  IDIOM_CATEGORIES,
  LOOKALIKE_GROUPS,
  POLYPHONIC_CHARS,
  RADICAL_GROUPS,
  SEASON_WORDS,
  SPECIAL_PATTERNS,
  SPELLING_WORDS,
} from '../data/charactersAndWords';
import {
  FOUR_CHAR_CATEGORIES,
  FOUR_CHAR_MAP,
  LOOKALIKE_GUIDES,
  POLYPHONIC_GUIDES,
} from '../data/studyGuides';
import {
  getCharExample,
  getWordExample,
} from '../data/charWordExamples';
import {
  CHAR_ETYMOLOGY_LIST,
  getCharEtymology,
  getWordEtymologyChars,
} from '../data/charEtymology';
import { speakChinese, speakSequence, stopSpeaking } from '../utils/audio';
import EmptyState from './EmptyState';
import StrokeOrderModal from './StrokeOrderModal';
import EtymologyModal from './EtymologyModal';
import PoemPracticeCard, { type PoemScore } from './PoemPracticeCard';
import PoemReadAlongCard from './PoemReadAlongCard';
import type { PoemReadSummary } from '../utils/recitationScore';

interface StudyViewProps {
  initialTab?: string;
  initialMode?: 'full' | 'cloze';
  masteredIds: string[];
  speechRate?: 0.7 | 0.85 | 1.0;
  onChangeSpeechRate?: (rate: 0.7 | 0.85 | 1.0) => void;
  onToggleMastered: (id: string, label: string) => void;
  onReviewReveal?: () => void;
  onOpenDictation?: () => void;
}

const TABS = [
  { id: 'poems', label: '古诗十首' },
  { id: 'proverbs', label: '日积月累' },
  { id: 'sima', label: '司马光' },
  { id: 'excerpts', label: '课文片段' },
  { id: 'polyphonic', label: '多音字精讲' },
  { id: 'lookalike', label: '形近字精讲' },
  { id: 'idioms', label: '四字词分类' },
  { id: 'reading', label: '句子·品质·阅读' },
  { id: 'spelling', label: '必考词表' },
];

type ReciteMode = 'full' | 'cloze' | 'blind' | 'fill' | 'dictation' | 'readalong';

export default function StudyView({
  initialTab = 'poems',
  initialMode = 'full',
  masteredIds,
  speechRate = 0.85,
  onChangeSpeechRate,
  onToggleMastered,
  onReviewReveal,
  onOpenDictation,
}: StudyViewProps) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [reciteMode, setReciteMode] = useState<ReciteMode>(initialMode);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');
  const [idiomCat, setIdiomCat] = useState<string>('all');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [seqState, setSeqState] = useState<{
    id: string;
    index: number;
    phase: 'listen' | 'follow';
    followAlong: boolean;
  } | null>(null);
  const [hideNotes, setHideNotes] = useState(false);
  const [excerptLayout, setExcerptLayout] = useState<'sentence' | 'paragraph'>('sentence');
  const [strokeModal, setStrokeModal] = useState<{
    open: boolean;
    chars: string[];
    initialChar?: string;
    title?: string;
    pinyin?: string;
    exampleWords?: string[];
    exampleSentence?: string;
  }>({ open: false, chars: [] });
  const [etymologyModal, setEtymologyModal] = useState<{
    open: boolean;
    initialChar?: string;
  }>({ open: false });
  const [selectedHighFreq, setSelectedHighFreq] = useState<string | null>(null);
  const [selectedSpell, setSelectedSpell] = useState<{ word: string; pinyin: string } | null>(null);
  const [poemScores, setPoemScores] = useState<Record<string, PoemScore>>({});
  const [poemReadScores, setPoemReadScores] = useState<Record<string, PoemReadSummary>>({});
  const spellDetailRef = useRef<HTMLDivElement | null>(null);
  const countedReviewRef = useRef<Set<string>>(new Set());

  const openStrokeOrder = (
    chars: string[],
    initialChar?: string,
    title?: string,
    pinyin?: string,
    exampleWords?: string[],
    exampleSentence?: string
  ) => {
    stopAllAudio();
    setStrokeModal({ open: true, chars, initialChar, title, pinyin, exampleWords, exampleSentence });
  };

  const openEtymology = (initialChar?: string) => {
    stopAllAudio();
    setEtymologyModal({ open: true, initialChar });
  };

  const stopAllAudio = () => {
    stopSpeaking();
    setSpeakingId(null);
    setSeqState(null);
  };

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    setActiveTab(initialTab);
    setReciteMode(initialMode);
    setRevealedKeys({});
    setSelectedHighFreq(null);
    setSelectedSpell(null);
    setPoemScores({});
    setPoemReadScores({});
    stopAllAudio();
  }, [initialTab, initialMode]);

  useEffect(() => {
    if (selectedSpell && spellDetailRef.current) {
      spellDetailRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedSpell]);

  const toggleReveal = (key: string) => {
    const willShow = !revealedKeys[key];
    setRevealedKeys((prev) => ({ ...prev, [key]: willShow }));
    if (willShow && onReviewReveal && !countedReviewRef.current.has(key)) {
      countedReviewRef.current.add(key);
      onReviewReveal();
    }
  };

  const toggleExpand = (key: string) => {
    setExpandedCards((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      stopAllAudio();
      return;
    }
    setSeqState(null);
    setSpeakingId(id);
    speakChinese(text, speechRate, () => {
      setSpeakingId((cur) => (cur === id ? null : cur));
    });
  };

  const handleSequence = (id: string, items: string[], followAlong: boolean, pauseMs = 650) => {
    if (seqState?.id === id) {
      stopAllAudio();
      return;
    }
    setSpeakingId(null);
    speakSequence(items, {
      rate: speechRate,
      followAlong,
      pauseMs,
      onStep: (index, phase) => {
        setSeqState({ id, index, phase, followAlong });
      },
      onComplete: () => {
        setSeqState(null);
      },
    });
  };

  const filteredPoly = useMemo(() => {
    const q = query.trim();
    if (!q) return POLYPHONIC_CHARS;
    return POLYPHONIC_CHARS.filter((item) => {
      const charEx = getCharExample(item.char);
      return (
        item.char.includes(q) ||
        item.readings.some((r) => r.pinyin.includes(q) || r.words.some((w) => w.includes(q))) ||
        (POLYPHONIC_GUIDES[item.char]?.mnemonic || '').includes(q) ||
        (charEx?.sentence || '').includes(q)
      );
    });
  }, [query]);

  const filteredLookalike = useMemo(() => {
    const q = query.trim();
    if (!q) return LOOKALIKE_GROUPS;
    return LOOKALIKE_GROUPS.filter(
      (g) =>
        g.chars.some((c) => {
          const charEx = getCharExample(c.char);
          return (
            c.char.includes(q) ||
            c.word.includes(q) ||
            (charEx?.words.some((w) => w.includes(q)) ?? false) ||
            (charEx?.sentence.includes(q) ?? false)
          );
        }) ||
        (LOOKALIKE_GUIDES[g.id]?.diff || '').includes(q)
    );
  }, [query]);

  const filteredSpelling = useMemo(() => {
    const q = query.trim();
    if (!q) return SPELLING_WORDS;
    return SPELLING_WORDS.filter((w) => {
      const we = getWordExample(w.word);
      return (
        w.word.includes(q) ||
        w.pinyin.toLowerCase().includes(q.toLowerCase()) ||
        (we?.relatedWords.some((rw) => rw.includes(q)) ?? false) ||
        (we?.sentence.includes(q) ?? false)
      );
    });
  }, [query]);

  const filteredHighFreq = useMemo(() => {
    const q = query.trim();
    if (!q) return HIGH_FREQ_WORDS;
    return HIGH_FREQ_WORDS.filter((w) => {
      const we = getWordExample(w);
      return (
        w.includes(q) ||
        (we?.relatedWords.some((rw) => rw.includes(q)) ?? false) ||
        (we?.sentence.includes(q) ?? false)
      );
    });
  }, [query]);

  const modeOptions: { id: ReciteMode; label: string }[] = useMemo(() => {
    if (activeTab === 'poems') {
      return [
        { id: 'full', label: '全文朗读' },
        { id: 'cloze', label: '挖空背诵' },
        { id: 'blind', label: '盲背自测' },
        { id: 'fill', label: '字词填空' },
        { id: 'dictation', label: '逐句默写' },
        { id: 'readalong', label: '带读打分' },
      ];
    }
    if (activeTab === 'proverbs' || activeTab === 'sima' || activeTab === 'excerpts') {
      return [
        { id: 'full', label: '全文朗读' },
        { id: 'cloze', label: '挖空背诵' },
        { id: 'blind', label: '盲背自测' },
      ];
    }
    if (activeTab === 'polyphonic' || activeTab === 'lookalike') {
      return [
        { id: 'full', label: '精讲模式' },
        { id: 'cloze', label: '遮挡自测' },
      ];
    }
    if (activeTab === 'reading') {
      return [
        { id: 'full', label: '查看模式' },
        { id: 'cloze', label: '背诵遮答案' },
      ];
    }
    if (activeTab === 'spelling') {
      return [
        { id: 'full', label: '背词模式' },
        { id: 'cloze', label: '看拼音遮字' },
      ];
    }
    return [];
  }, [activeTab]);

  const renderPoemLine = (
    poemId: string,
    line: string,
    keyword: string,
    idx: number,
    activePhase?: 'listen' | 'follow'
  ) => {
    const key = `${poemId}:${idx}`;
    const isRevealed = !!revealedKeys[key];
    const phaseWrap =
      activePhase === 'listen'
        ? 'bg-[#EDF8FF] ring-1 ring-[#1CB0F6]/40 rounded-xl px-3.5 py-0.5 -mx-3.5'
        : activePhase === 'follow'
        ? 'bg-[#F0FBE5] ring-1 ring-[#58CC02]/45 rounded-xl px-3.5 py-0.5 -mx-3.5'
        : '';

    const phaseBadge =
      activePhase === 'listen' ? (
        <span className="ml-2 text-xs font-sans font-bold text-[#0B7BB8] whitespace-nowrap">
          听示范…
        </span>
      ) : activePhase === 'follow' ? (
        <span className="ml-2 text-xs font-sans font-bold text-[#3D8F00] whitespace-nowrap">
          请跟读这一句
        </span>
      ) : null;

    if (reciteMode === 'full' || isRevealed) {
      return (
        <div key={key} className={`flex items-center justify-between gap-2 transition-colors ${phaseWrap}`}>
          <button
            type="button"
            onClick={() => reciteMode !== 'full' && toggleReveal(key)}
            className="text-left poem-cn text-[19px] sm:text-[22px] hover:text-[#0B7BB8] transition-colors"
          >
            {line}
          </button>
          {phaseBadge}
        </div>
      );
    }

    if (reciteMode === 'blind') {
      return (
        <div key={key} className={`flex items-center justify-between gap-2 transition-colors ${phaseWrap}`}>
          <button
            type="button"
            onClick={() => toggleReveal(key)}
            className="w-full text-left font-display text-lg leading-10 text-[#667085] bg-[#F4F6FA] hover:bg-[#EBF0F7] rounded-xl px-3.5 transition-colors"
          >
            点击查看第 {idx + 1} 句
          </button>
          {phaseBadge}
        </div>
      );
    }

    const parts = line.split(keyword);
    return (
      <div key={key} className={`flex items-center justify-between gap-2 transition-colors ${phaseWrap}`}>
        <button
          type="button"
          onClick={() => toggleReveal(key)}
          className="text-left poem-cn text-[19px] sm:text-[22px] group"
        >
          {parts[0]}
          <span className="inline-block min-w-[3.6em] text-center border-b-2 border-[#1CB0F6] text-[#0B7BB8] text-sm font-sans font-semibold mx-1">
            点击显示
          </span>
          {parts.slice(1).join(keyword)}
        </button>
        {phaseBadge}
      </div>
    );
  };

  const renderExcerptParagraph = (excerptId: string, para: string, keyPhrases: string[], pIdx: number) => {
    if (reciteMode === 'full') {
      return (
        <p key={pIdx} className="font-display text-[17px] sm:text-[19px] leading-[2.05] tracking-[0.03em] text-[#1A222D] editorial-measure">
          {para}
        </p>
      );
    }

    let nodes: (string | { phrase: string; idx: number })[] = [para];
    keyPhrases.forEach((phrase, kIdx) => {
      const next: (string | { phrase: string; idx: number })[] = [];
      nodes.forEach((node) => {
        if (typeof node !== 'string') {
          next.push(node);
          return;
        }
        const split = node.split(phrase);
        split.forEach((seg, sIdx) => {
          if (seg) next.push(seg);
          if (sIdx < split.length - 1) {
            next.push({ phrase, idx: kIdx });
          }
        });
      });
      nodes = next;
    });

    return (
      <p key={pIdx} className="font-display text-[17px] sm:text-[19px] leading-[2.05] tracking-[0.03em] text-[#1A222D]">
        {nodes.map((node, nIdx) => {
          if (typeof node === 'string') return <span key={nIdx}>{node}</span>;
          const rKey = `${excerptId}:${pIdx}:${node.idx}:${nIdx}`;
          const shown = !!revealedKeys[rKey];
          return (
            <button
              key={rKey}
              type="button"
              onClick={() => toggleReveal(rKey)}
              className={`inline-block mx-0.5 px-2 py-0.5 rounded-lg transition-colors ${
                shown
                  ? 'bg-[#F0FBE5] text-[#2E7D00] font-semibold'
                  : 'bg-[#EDF8FF] border-b-2 border-[#1CB0F6] text-[#0B7BB8] text-sm font-sans font-bold'
              }`}
            >
              {shown ? node.phrase : '点击背出'}
            </button>
          );
        })}
      </p>
    );
  };

  return (
    <div className="space-y-8 pop-in">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-3xl sm:text-[34px] font-bold tracking-[0.02em] text-[#1A222D]">
            背诵学堂
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onChangeSpeechRate && (
            <div className="flex items-center gap-1 p-1 bg-white border-2 border-[#E8ECF2] rounded-xl">
              <span className="px-2 text-xs font-semibold text-[#667085]">语速</span>
              {([
                { rate: 0.7, label: '慢' },
                { rate: 0.85, label: '适中' },
                { rate: 1.0, label: '标准' },
              ] as const).map((item) => (
                <button
                  key={item.rate}
                  type="button"
                  onClick={() => onChangeSpeechRate(item.rate)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg whitespace-nowrap transition-colors ${
                    speechRate === item.rate
                      ? 'bg-[#1CB0F6] text-white'
                      : 'text-[#5B6778] hover:text-[#1A222D]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {modeOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EBF0F5] rounded-xl">
              {modeOptions.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    stopAllAudio();
                    setReciteMode(m.id);
                    setRevealedKeys({});
                    setPoemScores({});
                    setPoemReadScores({});
                  }}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    reciteMode === m.id
                      ? 'bg-white text-[#1A222D] shadow-sm'
                      : 'text-[#5B6778] hover:text-[#1A222D]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Category tabs — clean borderless tactile row */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                stopAllAudio();
                setActiveTab(t.id);
                setQuery('');
                setRevealedKeys({});
                setReciteMode('full');
              }}
              className={`px-4 py-2 text-sm font-bold rounded-xl whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-[#58CC02] text-white shadow-[0_2px_0_#46A302]'
                  : 'bg-white text-[#5B6778] border-2 border-[#E8ECF2] hover:border-[#CBD5E1] hover:text-[#1A222D]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Poems */}
      {activeTab === 'poems' && (() => {
        const isPoemPractice = reciteMode === 'fill' || reciteMode === 'dictation';
        const isReadAlong = reciteMode === 'readalong';
        const scoreValues = Object.values(poemScores);
        const totalCorrect = scoreValues.reduce((sum, s) => sum + s.correctCount, 0);
        const totalChars = scoreValues.reduce((sum, s) => sum + s.totalCount, 0);
        const overallAccuracy = totalChars > 0 ? Math.round((totalCorrect / totalChars) * 100) : 0;

        const readValues = Object.values(poemReadScores);
        const readAvgScore =
          readValues.length > 0
            ? Math.round(readValues.reduce((sum, s) => sum + s.avgScore, 0) / readValues.length)
            : 0;

        return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#5B6778]">
            <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
              <span>共 10 首必背古诗 · 已背熟 {POEMS.filter((p) => masteredIds.includes(p.id)).length} / 10</span>
              {isPoemPractice && scoreValues.length > 0 && (
                <span
                  className={`px-2.5 py-0.5 rounded-lg font-bold ${
                    overallAccuracy === 100
                      ? 'bg-[#ECF8E0] text-[#2E7D00]'
                      : overallAccuracy >= 80
                      ? 'bg-[#EDF8FF] text-[#0B7BB8]'
                      : 'bg-[#FFF4E5] text-[#D97706]'
                  }`}
                >
                  已测 {scoreValues.length}/10 首 · 总准确度 {overallAccuracy}%
                </span>
              )}
              {isReadAlong && readValues.length > 0 && (
                <span
                  className={`px-2.5 py-0.5 rounded-lg font-bold ${
                    readAvgScore >= 90
                      ? 'bg-[#ECF8E0] text-[#2E7D00]'
                      : readAvgScore >= 75
                      ? 'bg-[#EDF8FF] text-[#0B7BB8]'
                      : 'bg-[#FFF4E5] text-[#D97706]'
                  }`}
                >
                  已跟读 {readValues.length}/10 首 · 均分 {readAvgScore} 分
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {!isPoemPractice && !isReadAlong && (
                <button
                  type="button"
                  onClick={() =>
                    handleSequence(
                      'poems:all',
                      POEMS.map((p) => `${p.title}。${p.dynasty}，${p.author}。${p.lines.join('')}`),
                      false,
                      1100
                    )
                  }
                  className={`px-3.5 py-1.5 rounded-xl font-bold inline-flex items-center gap-1.5 transition-colors ${
                    seqState?.id === 'poems:all'
                      ? 'bg-[#FF4B4B] text-white'
                      : 'bg-[#EDF8FF] text-[#0B7BB8] hover:bg-[#DFF3FF]'
                  }`}
                >
                  {seqState?.id === 'poems:all' ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {seqState?.id === 'poems:all'
                    ? `停止连播（第 ${seqState.index + 1}/10 首）`
                    : '十首自动连播'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setHideNotes((v) => !v)}
                className="inline-flex items-center gap-1 font-bold text-[#0B7BB8] hover:underline"
              >
                {hideNotes ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {hideNotes ? '显示注释' : '隐藏注释'}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {POEMS.map((poem, poemIdx) => {
              const mastered = masteredIds.includes(poem.id);
              if (reciteMode === 'readalong') {
                return (
                  <PoemReadAlongCard
                    key={`${poem.id}:readalong`}
                    poem={poem}
                    mastered={mastered}
                    hideNotes={hideNotes}
                    speechRate={speechRate}
                    onToggleMastered={onToggleMastered}
                    onSummaryChange={(poemId, sum) => {
                      setPoemReadScores((prev) => {
                        const next = { ...prev };
                        if (!sum) {
                          delete next[poemId];
                        } else {
                          next[poemId] = sum;
                        }
                        return next;
                      });
                    }}
                  />
                );
              }
              if (reciteMode === 'fill' || reciteMode === 'dictation') {
                return (
                  <PoemPracticeCard
                    key={`${poem.id}:${reciteMode}`}
                    poem={poem}
                    mode={reciteMode}
                    mastered={mastered}
                    hideNotes={hideNotes}
                    speechRate={speechRate}
                    onToggleMastered={onToggleMastered}
                    onScoreChange={(poemId, score) => {
                      setPoemScores((prev) => {
                        const next = { ...prev };
                        if (!score) {
                          delete next[poemId];
                        } else {
                          next[poemId] = score;
                        }
                        return next;
                      });
                    }}
                  />
                );
              }
              const isAllPlayingThis = seqState?.id === 'poems:all' && seqState.index === poemIdx;
              const isReadSeq = seqState?.id === `poem:read:${poem.id}`;
              const isFollowSeq = seqState?.id === `poem:follow:${poem.id}`;
              const seqItems = [`${poem.title}，${poem.dynasty}，${poem.author}`, ...poem.lines];

              return (
                <article
                  key={poem.id}
                  className={`duo-card p-6 sm:p-8 flex flex-col justify-between transition-colors ${
                    isAllPlayingThis || isReadSeq || isFollowSeq
                      ? '!border-[#1CB0F6] ring-2 ring-[#1CB0F6]/20'
                      : mastered
                      ? '!border-[#9AE061]'
                      : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-display text-2xl font-bold text-[#1A222D] tracking-[0.04em]">
                          《{poem.title}》
                        </h2>
                        <p className="mt-1.5 text-xs font-medium text-[#667085]">
                          {poem.dynasty} · {poem.author}
                          {poem.rhetoric ? ` · 修辞：${poem.rhetoric}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSequence(`poem:read:${poem.id}`, seqItems, false, 450)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                            isReadSeq
                              ? 'bg-[#1CB0F6] text-white'
                              : 'bg-[#F3F6FA] text-[#4B5565] hover:text-[#0B7BB8] hover:bg-[#EDF8FF]'
                          }`}
                          title="连读全诗"
                        >
                          {isReadSeq ? <Square className="w-3 h-3" /> : <Volume2 className="w-3.5 h-3.5" />}
                          {isReadSeq ? '停止' : '连读'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSequence(`poem:follow:${poem.id}`, seqItems, true)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                            isFollowSeq
                              ? 'bg-[#58CC02] text-white'
                              : 'bg-[#F0FBE5] text-[#2E7D00] hover:bg-[#DCF3C5]'
                          }`}
                          title="读一句停顿，等你大声跟读"
                        >
                          {isFollowSeq ? <Square className="w-3 h-3" /> : <Mic className="w-3.5 h-3.5" />}
                          {isFollowSeq ? '停止' : '逐句跟读'}
                        </button>
                      </div>
                    </div>

                    {(isReadSeq || isFollowSeq) && seqState?.index === 0 && (
                      <div className="mt-4 px-3.5 py-1.5 rounded-xl bg-[#EDF8FF] text-xs font-bold text-[#0B7BB8]">
                        {seqState.phase === 'follow' ? '请你跟读诗题与作者…' : '正在朗读诗题与作者…'}
                      </div>
                    )}

                    <div className="mt-6 space-y-2">
                      {poem.lines.map((line, i) => {
                        const lineActive =
                          (isReadSeq || isFollowSeq) && seqState?.index === i + 1
                            ? seqState.phase
                            : undefined;
                        return renderPoemLine(poem.id, line, poem.keywordsToMask[i], i, lineActive);
                      })}
                    </div>

                    {/* Borderless editorial tonal note well — no harsh divider */}
                    {!hideNotes && poem.notes.length > 0 && (
                      <div className="mt-6 rounded-2xl bg-[#F7F9FB] px-5 py-4 space-y-2">
                        {poem.notes.map((n) => (
                          <p key={n.term} className="text-[13px] leading-[1.8] text-[#4B5565]">
                            <span className="font-bold text-[#1A222D]">{n.term}：</span>
                            {n.meaning}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between">
                    <span className="text-xs text-[#667085]">
                      {isAllPlayingThis ? '正在连播本首…' : isFollowSeq ? '跟读中：听一句、读一句' : ''}
                    </span>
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
            })}
          </div>
        </div>
        );
      })()}

      {/* Proverbs with full recitation modes */}
      {activeTab === 'proverbs' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-[#5B6778]">
            <span className="tabular-nums">
              共 {PROVERBS.length} 句名言 · 已背熟 {PROVERBS.filter((p) => masteredIds.includes(p.id)).length} / {PROVERBS.length}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleSequence(
                    'proverbs:auto',
                    PROVERBS.map((pv) => `${pv.text}${pv.source ? `，出自${pv.source}` : ''}`),
                    false,
                    900
                  )
                }
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                  seqState?.id === 'proverbs:auto'
                    ? 'bg-[#FF4B4B] text-white'
                    : 'bg-[#EDF8FF] text-[#0B7BB8] hover:bg-[#DFF3FF]'
                }`}
              >
                {seqState?.id === 'proverbs:auto' ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {seqState?.id === 'proverbs:auto' ? '停止连播' : '10 句自动连播'}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSequence(
                    'proverbs:follow',
                    PROVERBS.map((pv) => pv.text),
                    true
                  )
                }
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                  seqState?.id === 'proverbs:follow'
                    ? 'bg-[#58CC02] text-white'
                    : 'bg-[#F0FBE5] text-[#2E7D00] hover:bg-[#DCF3C5]'
                }`}
              >
                {seqState?.id === 'proverbs:follow' ? <Square className="w-3 h-3" /> : <Mic className="w-3.5 h-3.5" />}
                {seqState?.id === 'proverbs:follow' ? '停止跟读' : '逐句跟读'}
              </button>
            </div>
          </div>
          {(['待人友善', '团结', '意志'] as const).map((theme) => (
            <section key={theme} className="duo-card p-6 sm:p-8">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A222D]">
                「{theme}」主题日积月累
              </h2>
              <div className="mt-5 space-y-3">
                {PROVERBS.filter((p) => p.theme === theme).map((pv) => {
                  const globalIdx = PROVERBS.findIndex((item) => item.id === pv.id);
                  const isSeqActive =
                    (seqState?.id === 'proverbs:auto' || seqState?.id === 'proverbs:follow') &&
                    seqState.index === globalIdx;
                  const mastered = masteredIds.includes(pv.id);
                  const shown = !!revealedKeys[pv.id];
                  const readText = `${pv.text}${pv.source ? `，出自${pv.source}` : ''}`;
                  return (
                    <div
                      key={pv.id}
                      className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl transition-colors ${
                        isSeqActive
                          ? seqState?.phase === 'follow'
                            ? 'bg-[#F0FBE5] ring-2 ring-[#58CC02]/35'
                            : 'bg-[#EDF8FF] ring-2 ring-[#1CB0F6]/35'
                          : 'bg-[#F7F9FB]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        {isSeqActive && (
                          <div
                            className={`text-xs font-bold mb-1 ${
                              seqState?.phase === 'follow' ? 'text-[#2E7D00]' : 'text-[#0B7BB8]'
                            }`}
                          >
                            {seqState?.phase === 'follow' ? '请你大声跟读这一句…' : '正在朗读示范…'}
                          </div>
                        )}
                        {reciteMode === 'full' || shown ? (
                          <button
                            type="button"
                            onClick={() => reciteMode !== 'full' && toggleReveal(pv.id)}
                            className="text-left font-display text-lg text-[#1A222D] hover:text-[#0B7BB8] transition-colors"
                          >
                            {pv.text}
                            {pv.source && (
                              <span className="ml-2 text-sm font-sans text-[#667085]">——{pv.source}</span>
                            )}
                          </button>
                        ) : reciteMode === 'cloze' ? (
                          <button
                            type="button"
                            onClick={() => toggleReveal(pv.id)}
                            className="text-left font-display text-lg text-[#1A222D]"
                          >
                            {pv.clozePrompt.replace('____', '（点击背出）')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleReveal(pv.id)}
                            className="text-left text-sm font-bold text-[#0B7BB8] bg-[#EDF8FF] hover:bg-[#DFF3FF] px-3.5 py-2 rounded-xl transition-colors"
                          >
                            {pv.source ? `出自${pv.source} · ` : ''}点击背出「{pv.theme}」名言
                          </button>
                        )}
                        {pv.meaning && (
                          <p className="mt-1.5 text-xs text-[#5B6778]">
                            释义：{pv.meaning}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                        <button
                          type="button"
                          onClick={() => handleSpeak(pv.id, readText)}
                          className="p-2 rounded-xl text-[#667085] hover:text-[#0B7BB8] hover:bg-[#EDF8FF] transition-colors"
                          aria-label="朗读名言"
                        >
                          {speakingId === pv.id ? <VolumeX className="w-4 h-4 text-[#0B7BB8]" /> : <Volume2 className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleMastered(pv.id, pv.text)}
                          className={`px-3.5 py-1.5 text-xs font-bold rounded-xl inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                            mastered
                              ? 'bg-[#ECF8E0] text-[#2E7D00]'
                              : 'bg-white text-[#5B6778] border border-[#E5E9F0] hover:text-[#1A222D]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          {mastered ? '已背熟' : '打卡'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Sima Guang */}
      {activeTab === 'sima' && (() => {
        const isSimaRead = seqState?.id === 'sima:read';
        const isSimaFollow = seqState?.id === 'sima:follow';
        const simaActiveIdx = isSimaRead || isSimaFollow ? seqState?.index ?? -1 : -1;
        return (
          <article className="duo-card p-6 sm:p-8 max-w-4xl">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#1A222D]">《{SIMA_GUANG.title}》</h2>
                <p className="mt-1 text-xs font-medium text-[#667085]">三年级上册必背文言文</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSequence('sima:read', SIMA_GUANG.sentences, false, 500)}
                  className={`px-3.5 py-2 text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors ${
                    isSimaRead
                      ? 'bg-[#1CB0F6] text-white'
                      : 'text-[#0B7BB8] bg-[#EDF8FF] hover:bg-[#DFF3FF]'
                  }`}
                >
                  {isSimaRead ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-4 h-4" />}
                  {isSimaRead ? '停止连读' : '逐句连读'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSequence('sima:follow', SIMA_GUANG.sentences, true)}
                  className={`px-3.5 py-2 text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors ${
                    isSimaFollow
                      ? 'bg-[#58CC02] text-white'
                      : 'bg-[#F0FBE5] text-[#2E7D00] hover:bg-[#DCF3C5]'
                  }`}
                >
                  {isSimaFollow ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-4 h-4" />}
                  {isSimaFollow ? '停止跟读' : '逐句跟读'}
                </button>
              </div>
            </div>

            {(isSimaRead || isSimaFollow) && seqState && (
              <div
                className={`mt-4 px-4 py-2 rounded-xl text-xs font-bold ${
                  seqState.phase === 'follow'
                    ? 'bg-[#F0FBE5] text-[#2E7D00]'
                    : 'bg-[#EDF8FF] text-[#0B7BB8]'
                }`}
              >
                {seqState.phase === 'follow'
                  ? `第 ${seqState.index + 1} 句：请你大声跟读！`
                  : `正在示范朗读第 ${seqState.index + 1} 句…`}
              </div>
            )}

            <div className="mt-5 rounded-2xl bg-[#F7F9FB] p-6 space-y-2">
              {reciteMode === 'full' ? (
                <p className="font-display text-xl sm:text-2xl leading-10 text-[#1A222D]">
                  {SIMA_GUANG.sentences.map((sent, idx) => (
                    <span
                      key={idx}
                      className={`rounded-lg px-1 transition-colors ${
                        simaActiveIdx === idx
                          ? seqState?.phase === 'follow'
                            ? 'bg-[#DCF3C5] text-[#2E7D00]'
                            : 'bg-[#DFF3FF] text-[#0B7BB8]'
                          : ''
                      }`}
                    >
                      {sent}
                    </span>
                  ))}
                </p>
              ) : reciteMode === 'cloze' ? (
                <button
                  type="button"
                  onClick={() => toggleReveal('sima:full')}
                  className="text-left w-full font-display text-xl sm:text-2xl leading-10 text-[#1A222D]"
                >
                  {revealedKeys['sima:full']
                    ? SIMA_GUANG.text
                    : '群儿戏于____，一儿登____，足跌没水中。众皆____，光持石击瓮破____，水____，儿得活。（点击显示原文）'}
                </button>
              ) : (
                SIMA_GUANG.sentences.map((sent, idx) => {
                  const key = `sima:line:${idx}`;
                  const shown = !!revealedKeys[key];
                  const activeSent = simaActiveIdx === idx;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleReveal(key)}
                      className={`w-full text-left font-display text-xl leading-10 px-3.5 py-1 rounded-xl transition-colors ${
                        activeSent
                          ? seqState?.phase === 'follow'
                            ? 'bg-[#F0FBE5] ring-2 ring-[#58CC02]/40 text-[#2E7D00]'
                            : 'bg-[#EDF8FF] ring-2 ring-[#1CB0F6]/40 text-[#0B7BB8]'
                          : shown
                          ? 'text-[#1A222D] bg-white'
                          : 'text-[#0B7BB8] bg-[#EDF8FF] hover:bg-[#DFF3FF] text-base font-sans font-bold'
                      }`}
                    >
                      {shown ? sent : `点击背出第 ${idx + 1} 句`}
                    </button>
                  );
                })
              )}
            </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-10">
            <div>
              <h3 className="text-sm font-bold text-[#1A222D] tracking-wide mb-4">重点字词注释</h3>
              <dl className="space-y-2.5 text-sm">
                {SIMA_GUANG.notes.map((n) => (
                  <div key={n.term} className="px-4 py-2.5 rounded-xl bg-[#F7F9FB] flex items-baseline gap-3">
                    <dt className="font-display text-base font-bold text-[#0B7BB8] w-10 shrink-0">{n.term}</dt>
                    <dd className="text-[#4B5565] leading-relaxed">{n.meaning}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#1A222D] tracking-wide mb-4">现代文译文</h3>
                <p className="prose-cn">{SIMA_GUANG.translation}</p>
              </div>
              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => onToggleMastered(SIMA_GUANG.id, '《司马光》')}
                  className={
                    masteredIds.includes(SIMA_GUANG.id)
                      ? 'px-5 py-2.5 text-sm font-bold rounded-xl bg-[#ECF8E0] text-[#2E7D00] inline-flex items-center gap-2'
                      : 'duo-btn-green px-5 py-2.5 text-sm inline-flex items-center gap-2'
                  }
                >
                  <Check className="w-4 h-4" />
                  {masteredIds.includes(SIMA_GUANG.id) ? '已背熟《司马光》' : '标记已背熟'}
                </button>
              </div>
            </div>
          </div>
        </article>
        );
      })()}

      {/* Text Excerpts — Sentence-by-Sentence + Full Paragraph + Blind Recitation */}
      {activeTab === 'excerpts' && (() => {
        const EXCERPT_SENTENCE_CUES: Record<string, string[][]> = {
          'excerpt:autumn_rain': [[
            '第 1 句 · 总起句（颜料）',
            '第 2 句 · 黄色给了银杏树',
            '第 3 句 · 红色给了枫树',
            '第 4 句 · 金黄色给田野',
            '第 5 句 · 橙红色给果树',
            '第 6 句 · 菊花仙子的颜色',
          ]],
          'excerpt:nature_sound': [
            [
              '第 1 句 · 风的总起句',
              '第 2 句 · 演奏手风琴',
              '第 3 句 · 翻动树叶像歌手',
              '第 4 句 · 不一样的树叶与季节',
              '第 5 句 · 微风与狂风的对比',
            ],
            [
              '第 1 句 · 水的总起句',
              '第 2 句 · 玩打击乐器',
              '第 3 句 · 小雨滴音乐会开始',
              '第 4 句 · 滴滴答答、叮叮咚咚与不同声音',
              '第 5 句 · 小溪、河流、大海的汇聚',
              '第 6 句 · 山中小曲到海洋大合唱',
            ],
          ],
        };

        const splitSentences = (para: string): string[] => {
          const matches = para.match(/[^。！？]+[。！？]/g);
          if (!matches) return [para];
          return matches.map((s) => s.trim()).filter(Boolean);
        };

        return (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-[#5B6778]">
              <span className="tabular-nums">
                共 {TEXT_EXCERPTS.length} 篇必默片段 · 已背熟 {TEXT_EXCERPTS.filter((e) => masteredIds.includes(e.id)).length} / {TEXT_EXCERPTS.length}
              </span>
              <div className="flex items-center gap-1 p-1 bg-[#EBF0F5] rounded-xl">
                <button
                  type="button"
                  onClick={() => setExcerptLayout('sentence')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                    excerptLayout === 'sentence' ? 'bg-white text-[#1A222D] shadow-sm' : 'text-[#5B6778] hover:text-[#1A222D]'
                  }`}
                >
                  逐句精背
                </button>
                <button
                  type="button"
                  onClick={() => setExcerptLayout('paragraph')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                    excerptLayout === 'paragraph' ? 'bg-white text-[#1A222D] shadow-sm' : 'text-[#5B6778] hover:text-[#1A222D]'
                  }`}
                >
                  整段连读
                </button>
              </div>
            </div>

            {TEXT_EXCERPTS.map((ex) => {
              const mastered = masteredIds.includes(ex.id);
              const cueGroups = EXCERPT_SENTENCE_CUES[ex.id] || [];
              const flatSentences = ex.paragraphs.flatMap((p) => splitSentences(p));
              const isAutoSeq = seqState?.id === `ex:auto:${ex.id}`;
              const isFollowSeq = seqState?.id === `ex:follow:${ex.id}`;
              const activeFlatIdx = isAutoSeq || isFollowSeq ? seqState?.index ?? -1 : -1;

              let runningOffset = 0;

              return (
                <article
                  key={ex.id}
                  className={`duo-card p-6 sm:p-8 transition-colors ${
                    isAutoSeq || isFollowSeq
                      ? '!border-[#1CB0F6] ring-2 ring-[#1CB0F6]/20'
                      : mastered
                      ? '!border-[#9AE061]'
                      : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A222D]">{ex.title}</h2>
                      <p className="text-xs font-medium text-[#667085] mt-1">
                        {ex.source} · {ex.paragraphs.length} 段 · 共 {flatSentences.length} 句
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setExcerptLayout('sentence');
                          handleSequence(`ex:auto:${ex.id}`, flatSentences, false, 550);
                        }}
                        className={`px-3.5 py-1.5 text-xs font-bold rounded-xl inline-flex items-center gap-1 transition-colors ${
                          isAutoSeq
                            ? 'bg-[#1CB0F6] text-white'
                            : 'bg-[#EDF8FF] text-[#0B7BB8] hover:bg-[#DFF3FF]'
                        }`}
                      >
                        {isAutoSeq ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        {isAutoSeq ? '停止连播' : '整段连播'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExcerptLayout('sentence');
                          handleSequence(`ex:follow:${ex.id}`, flatSentences, true);
                        }}
                        className={`px-3.5 py-1.5 text-xs font-bold rounded-xl inline-flex items-center gap-1 transition-colors ${
                          isFollowSeq
                            ? 'bg-[#58CC02] text-white'
                            : 'bg-[#F0FBE5] text-[#2E7D00] hover:bg-[#DCF3C5]'
                        }`}
                      >
                        {isFollowSeq ? <Square className="w-3 h-3" /> : <Mic className="w-3.5 h-3.5" />}
                        {isFollowSeq ? '停止跟读' : '逐句跟读'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleMastered(ex.id, ex.title)}
                        className={`px-3.5 py-1.5 text-xs font-bold rounded-xl inline-flex items-center gap-1 transition-colors ${
                          mastered
                            ? 'bg-[#ECF8E0] text-[#2E7D00]'
                            : 'bg-[#F3F6FA] text-[#5B6778] hover:text-[#1A222D]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        {mastered ? '已背熟' : '打卡'}
                      </button>
                    </div>
                  </div>

                  {excerptLayout === 'paragraph' && reciteMode !== 'blind' ? (
                    <div className="space-y-4">
                      {ex.paragraphs.map((p, idx) => renderExcerptParagraph(ex.id, p, ex.keyPhrases, idx))}
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {ex.paragraphs.map((para, pIdx) => {
                        const sentences = splitSentences(para);
                        const cues = cueGroups[pIdx] || [];
                        const paraStartOffset = runningOffset;
                        runningOffset += sentences.length;
                        return (
                          <div key={pIdx} className="space-y-3">
                            {ex.paragraphs.length > 1 && (
                              <div className="text-xs font-bold text-[#5B6778]">
                                第 {pIdx + 1} 段（{pIdx === 0 ? '风的乐章' : '水的乐章'}）
                              </div>
                            )}
                            {sentences.map((sent, sIdx) => {
                              const sKey = `${ex.id}:s:${pIdx}:${sIdx}`;
                              const shown = !!revealedKeys[sKey];
                              const cue = cues[sIdx] || `第 ${sIdx + 1} 句`;
                              const flatIdx = paraStartOffset + sIdx;
                              const isSentenceActive = activeFlatIdx === flatIdx;
                              return (
                                <div
                                  key={sKey}
                                  className={`rounded-2xl px-4 py-3.5 flex items-start justify-between gap-3 transition-colors ${
                                    isSentenceActive
                                      ? seqState?.phase === 'follow'
                                        ? 'bg-[#F0FBE5] ring-2 ring-[#58CC02]/40'
                                        : 'bg-[#EDF8FF] ring-2 ring-[#1CB0F6]/40'
                                      : 'bg-[#F7F9FB]'
                                  }`}
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                      <span className="text-xs font-bold text-[#667085]">{cue}</span>
                                      {isSentenceActive && (
                                        <span
                                          className={`text-xs font-bold ${
                                            seqState?.phase === 'follow' ? 'text-[#2E7D00]' : 'text-[#0B7BB8]'
                                          }`}
                                        >
                                          {seqState?.phase === 'follow' ? '· 请你跟读这一句' : '· 听示范朗读…'}
                                        </span>
                                      )}
                                    </div>
                                    {reciteMode === 'blind' && !shown ? (
                                      <button
                                        type="button"
                                        onClick={() => toggleReveal(sKey)}
                                        className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#EDF8FF] hover:bg-[#DFF3FF] text-sm font-bold text-[#0B7BB8] transition-colors"
                                      >
                                        点击背出这一句（提示：开头「{sent.slice(0, 2)}……」）
                                      </button>
                                    ) : reciteMode === 'cloze' ? (
                                      <div className="font-display text-base sm:text-lg leading-8 text-[#1A222D]">
                                        {renderExcerptParagraph(`${ex.id}:sc:${pIdx}`, sent, ex.keyPhrases, sIdx)}
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => reciteMode === 'blind' && toggleReveal(sKey)}
                                        className="text-left font-display text-[17px] sm:text-lg leading-[1.95] text-[#1A222D] hover:text-[#0B7BB8] transition-colors"
                                      >
                                        {sent}
                                      </button>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleSpeak(sKey, sent)}
                                    className="p-2 rounded-xl text-[#667085] hover:text-[#0B7BB8] hover:bg-white shrink-0 mt-4 transition-colors"
                                    aria-label={`朗读${cue}`}
                                    title="朗读本句"
                                  >
                                    {speakingId === sKey ? (
                                      <VolumeX className="w-4 h-4 text-[#0B7BB8]" />
                                    ) : (
                                      <Volume2 className="w-4 h-4" />
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-6 rounded-xl bg-[#F7F9FB] px-4 py-3 text-xs leading-relaxed text-[#5B6778]">
                    <span className="font-bold text-[#1A222D]">必默关键词：</span>
                    {ex.keyPhrases.join(' · ')}
                  </div>
                </article>
              );
            })}
          </div>
        );
      })()}

      {/* Polyphonic Characters — Upgraded Deep Explanation + Self-Test Mode */}
      {activeTab === 'polyphonic' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[#8A94A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索汉字、拼音、口诀或组词（如：假、mǒ）"
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border-2 border-[#E5E9F0] rounded-xl focus:outline-none focus:border-[#1CB0F6] transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="清空搜索"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#8A94A6] hover:text-[#1A222D] hover:bg-[#F3F6FA]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-medium text-[#5B6778] tabular-nums">
                显示 {filteredPoly.length} / {POLYPHONIC_CHARS.length} 组 · 已掌握{' '}
                <strong className="text-[#3E8E00]">
                  {POLYPHONIC_CHARS.filter((item) => masteredIds.includes(`poly:${item.char}`)).length}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => openEtymology('大')}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#9A5B00] bg-[#FFF4E5] hover:bg-[#FFE8C7] inline-flex items-center gap-1 transition-colors"
              >
                <ScrollText className="w-3.5 h-3.5" />
                字源演变图解（{CHAR_ETYMOLOGY_LIST.length} 字）
              </button>
            </div>
          </div>

          {filteredPoly.length === 0 ? (
            <div className="duo-card">
              <EmptyState
                variant="search_empty"
                title={`没有找到含「${query.trim()}」的多音字`}
                description="试试换个汉字、不带声调的拼音，或直接清空搜索查看全部 36 组多音字精讲。"
                actionLabel="清空搜索，查看全部"
                onAction={() => setQuery('')}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredPoly.map((item) => {
                const id = `poly:${item.char}`;
                const mastered = masteredIds.includes(id);
                const guide = POLYPHONIC_GUIDES[item.char];
                return (
                  <article
                    key={item.char}
                    className={`duo-card p-6 flex flex-col justify-between ${
                      mastered ? '!border-[#9AE061]' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() =>
                              openStrokeOrder(
                                [item.char],
                                item.char,
                                `多音字「${item.char}」`,
                                item.readings.map((r) => r.pinyin).join(' / ')
                              )
                            }
                            className="tianzige w-15 h-15 rounded-xl border-2 border-[#B91C1C]/35 hover:border-[#58CC02] flex items-center justify-center font-display text-3xl font-bold text-[#1A222D] shrink-0 transition-colors cursor-pointer"
                            title={`查看「${item.char}」笔顺动画`}
                          >
                            {item.char}
                          </button>
                          <div>
                            <div className="text-xs font-medium text-[#667085]">共 {item.readings.length} 个读音</div>
                            <div className="mt-1.5 flex flex-wrap gap-2">
                              {item.readings.map((r) => {
                                const rKey = `poly:${item.char}:${r.pinyin}`;
                                const shown = reciteMode === 'full' || !!revealedKeys[rKey];
                                return (
                                  <button
                                    key={r.pinyin}
                                    type="button"
                                    onClick={() => reciteMode === 'cloze' && toggleReveal(rKey)}
                                    className={`font-mono text-sm font-bold px-2.5 py-0.5 rounded-lg transition-colors ${
                                      shown
                                        ? 'text-[#0B7BB8] bg-[#EDF8FF]'
                                        : 'text-[#667085] bg-[#F1F4F8] hover:bg-[#E5EBF2]'
                                    }`}
                                  >
                                    {shown ? r.pinyin : '点看音'}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {getCharEtymology(item.char) && (
                            <button
                              type="button"
                              onClick={() => openEtymology(item.char)}
                              className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#9A5B00] bg-[#FFF4E5] hover:bg-[#FFE8C7] inline-flex items-center gap-1 transition-colors"
                              title={`查看「${item.char}」甲骨文与金文字源演变`}
                            >
                              <ScrollText className="w-3.5 h-3.5" />
                              字源
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              openStrokeOrder(
                                [item.char],
                                item.char,
                                `多音字「${item.char}」`,
                                item.readings.map((r) => r.pinyin).join(' / ')
                              )
                            }
                            className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#2E7D00] bg-[#F0FBE5] hover:bg-[#DCF3C5] inline-flex items-center gap-1 transition-colors"
                            title="查看笔顺动画与描红"
                          >
                            <PenLine className="w-3.5 h-3.5" />
                            笔顺
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleMastered(id, `多音字「${item.char}」`)}
                            className={`px-3 py-1.5 text-xs font-bold rounded-xl inline-flex items-center gap-1 ${
                              mastered ? 'bg-[#ECF8E0] text-[#2E7D00]' : 'bg-[#F3F6FA] text-[#5B6778] hover:text-[#1A222D]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            {mastered ? '已掌握' : '打卡'}
                          </button>
                        </div>
                      </div>

                      <div className="mt-5 space-y-2.5">
                        {item.readings.map((r) => {
                          const rKey = `poly:${item.char}:${r.pinyin}`;
                          const shown = reciteMode === 'full' || !!revealedKeys[rKey];
                          return (
                            <div key={r.pinyin} className="text-[14px] leading-relaxed flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => reciteMode === 'cloze' && toggleReveal(rKey)}
                                className="font-mono font-bold text-[#0B7BB8] min-w-[3.4rem] text-left"
                              >
                                {shown ? r.pinyin : '____'}
                              </button>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {r.words.map((w) => (
                                  <button
                                    key={w}
                                    type="button"
                                    onClick={() => handleSpeak(`polyword:${item.char}:${w}`, w)}
                                    className={`px-2.5 py-0.5 rounded-lg text-[13px] font-semibold transition-colors ${
                                      speakingId === `polyword:${item.char}:${w}`
                                        ? 'bg-[#0B7BB8] text-white'
                                        : 'bg-[#F3F6FA] text-[#1A222D] hover:bg-[#EDF8FF] hover:text-[#0B7BB8]'
                                    }`}
                                    title={`朗读「${w}」`}
                                  >
                                    {w}
                                  </button>
                                ))}
                              </div>
                              {r.tip && (
                                <span className="text-xs text-[#667085]">（{r.tip}）</span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {guide && reciteMode === 'full' && (
                        <div className="mt-5 rounded-2xl bg-[#F7F9FB] px-4 py-3.5 space-y-2.5 text-[13px] leading-[1.8]">
                          <p className="text-[#1A222D]">
                            <span className="font-bold text-[#D97706]">记音口诀：</span>
                            {guide.mnemonic}
                          </p>
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                            <p className="text-[#4B5565] flex-1">
                              <span className="font-bold text-[#1A222D]">精选例句：</span>
                              {guide.example}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                handleSpeak(id, guide.example.replace(/（[^）]*）/g, ''))
                              }
                              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                                speakingId === id
                                  ? 'bg-[#0B7BB8] text-white'
                                  : 'bg-[#EDF8FF] text-[#0B7BB8] hover:bg-[#DCF2FF]'
                              }`}
                            >
                              {speakingId === id ? (
                                <>
                                  <Square className="w-3 h-3 fill-current" />
                                  停止
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" />
                                  朗读例句
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Lookalike Characters — Upgraded Tian-zi-ge + Radical Mnemonic + Self-Test Mode */}
      {activeTab === 'lookalike' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[#8A94A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索形近字、偏旁口诀或词语（如：篮、晒）"
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border-2 border-[#E5E9F0] rounded-xl focus:outline-none focus:border-[#1CB0F6] transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="清空搜索"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#8A94A6] hover:text-[#1A222D] hover:bg-[#F3F6FA]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-medium text-[#5B6778] tabular-nums">
                显示 {filteredLookalike.length} / {LOOKALIKE_GROUPS.length} 组 · 已掌握{' '}
                <strong className="text-[#3E8E00]">
                  {LOOKALIKE_GROUPS.filter((g) => masteredIds.includes(g.id)).length}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => openEtymology('末')}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#9A5B00] bg-[#FFF4E5] hover:bg-[#FFE8C7] inline-flex items-center gap-1 transition-colors"
              >
                <ScrollText className="w-3.5 h-3.5" />
                字源演变图解（{CHAR_ETYMOLOGY_LIST.length} 字）
              </button>
            </div>
          </div>

          {filteredLookalike.length === 0 ? (
            <div className="duo-card">
              <EmptyState
                variant="search_empty"
                title={`没有找到含「${query.trim()}」的形近字`}
                description="可以搜索单字或组词（比如“篮”“晒”），或清空搜索查看全部 60 组形近字对比。"
                actionLabel="清空搜索，查看全部"
                onAction={() => setQuery('')}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredLookalike.map((group) => {
                const mastered = masteredIds.includes(group.id);
                const guide = LOOKALIKE_GUIDES[group.id];
                const groupRevealed = !!revealedKeys[group.id];
                return (
                  <article
                    key={group.id}
                    className={`duo-card p-6 flex flex-col justify-between ${
                      mastered ? '!border-[#9AE061]' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-4">
                          {group.chars.map((c) => {
                            const shown = reciteMode === 'full' || groupRevealed;
                            return (
                              <button
                                key={c.char}
                                type="button"
                                onClick={() => {
                                  if (reciteMode === 'cloze' && !groupRevealed) {
                                    toggleReveal(group.id);
                                  } else {
                                    openStrokeOrder(
                                      group.chars.map((gc) => gc.char),
                                      c.char,
                                      `形近字「${group.chars.map((gc) => gc.char).join(' / ')}」`
                                    );
                                  }
                                }}
                                className="flex flex-col items-center gap-1.5 text-center group"
                                title={shown ? `查看「${c.char}」笔顺动画` : '点击显示汉字'}
                              >
                                <div className="tianzige w-15 h-15 rounded-xl border-2 border-[#B91C1C]/35 group-hover:border-[#58CC02] flex items-center justify-center font-display text-3xl font-bold text-[#1A222D] transition-colors">
                                  {shown ? c.char : '？'}
                                </div>
                                <span className="text-xs font-semibold text-[#4B5565]">
                                  {shown ? c.word : c.hint.replace('___', '（　）')}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {(reciteMode === 'full' || groupRevealed) && (
                            <button
                              type="button"
                              onClick={() =>
                                openStrokeOrder(
                                  group.chars.map((gc) => gc.char),
                                  group.chars[0].char,
                                  `形近字「${group.chars.map((gc) => gc.char).join(' / ')}」`
                                )
                              }
                              className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#2E7D00] bg-[#F0FBE5] hover:bg-[#DCF3C5] inline-flex items-center gap-1 transition-colors"
                              title="对比查看笔顺"
                            >
                              <PenLine className="w-3.5 h-3.5" />
                              笔顺
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleMastered(group.id, `形近字 ${group.chars.map((c) => c.char).join('/')}`)}
                            className={`px-3 py-1.5 text-xs font-bold rounded-xl inline-flex items-center gap-1 ${
                              mastered ? 'bg-[#ECF8E0] text-[#2E7D00]' : 'bg-[#F3F6FA] text-[#5B6778] hover:text-[#1A222D]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            {mastered ? '已掌握' : '打卡'}
                          </button>
                        </div>
                      </div>

                      {/* Per-character common words & curated example sentences */}
                      {(reciteMode === 'full' || groupRevealed) && (
                        <div className="mt-4 space-y-2.5">
                          {group.chars.map((c) => {
                            const charEx = getCharExample(c.char);
                            if (!charEx) return null;
                            const sentId = `${group.id}:${c.char}`;
                            const isSpeakingSent = speakingId === sentId;
                            return (
                              <div
                                key={`ex:${group.id}:${c.char}`}
                                className="rounded-2xl bg-[#F7F9FB] px-4 py-3 space-y-2"
                              >
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-display text-sm font-bold text-[#1A222D] mr-1">
                                    {c.char}
                                  </span>
                                  {getCharEtymology(c.char) && (
                                    <button
                                      type="button"
                                      onClick={() => openEtymology(c.char)}
                                      className="px-2 py-0.5 rounded-lg text-[11px] font-bold text-[#9A5B00] bg-[#FFF4E5] hover:bg-[#FFE8C7] inline-flex items-center gap-1 transition-colors mr-0.5"
                                      title={`查看「${c.char}」甲骨文与金文字源演变`}
                                    >
                                      <ScrollText className="w-3 h-3" />
                                      字源
                                    </button>
                                  )}
                                  {charEx.words.map((w) => (
                                    <button
                                      key={w}
                                      type="button"
                                      onClick={() => handleSpeak(`laword:${group.id}:${c.char}:${w}`, w)}
                                      className={`px-2 py-0.5 rounded-lg text-xs font-semibold transition-colors ${
                                        speakingId === `laword:${group.id}:${c.char}:${w}`
                                          ? 'bg-[#0B7BB8] text-white'
                                          : 'bg-white text-[#364152] hover:bg-[#EDF8FF] hover:text-[#0B7BB8]'
                                      }`}
                                      title={`朗读「${w}」`}
                                    >
                                      {w}
                                    </button>
                                  ))}
                                </div>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <p className="text-[13px] leading-[1.7] text-[#4B5565] flex-1">
                                    {charEx.sentence}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => handleSpeak(sentId, charEx.sentence)}
                                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                                      isSpeakingSent
                                        ? 'bg-[#0B7BB8] text-white'
                                        : 'bg-[#EDF8FF] text-[#0B7BB8] hover:bg-[#DCF2FF]'
                                    }`}
                                  >
                                    {isSpeakingSent ? (
                                      <>
                                        <Square className="w-2.5 h-2.5 fill-current" />
                                        停止
                                      </>
                                    ) : (
                                      <>
                                        <Volume2 className="w-3 h-3" />
                                        朗读例句
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {guide && (reciteMode === 'full' || groupRevealed) && (
                        <div className="mt-3 rounded-2xl bg-[#FFF9ED] px-4 py-3 space-y-2 text-[13px] leading-[1.75]">
                          <p className="text-[#1A222D]">
                            <span className="font-bold text-[#D97706]">辨析口诀：</span>
                            {guide.diff}
                          </p>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <p className="text-[#4B5565] flex-1">
                              <span className="font-bold text-[#1A222D]">对比造句：</span>
                              {guide.example}
                            </p>
                            <button
                              type="button"
                              onClick={() => handleSpeak(group.id, guide.example)}
                              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                                speakingId === group.id
                                  ? 'bg-[#0B7BB8] text-white'
                                  : 'bg-white text-[#0B7BB8] hover:bg-[#EDF8FF]'
                              }`}
                            >
                              {speakingId === group.id ? (
                                <>
                                  <Square className="w-2.5 h-2.5 fill-current" />
                                  停止
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3 h-3" />
                                  朗读例句
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Idioms & Categories — Upgraded 8 Semantic Categories + Meanings + Example Sentences */}
      {activeTab === 'idioms' && (
        <div className="space-y-6">
          {/* Semantic 95-word bank */}
          <section className="duo-card p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A222D]">高频四字词分类精讲（共 95 词）</h2>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#8A94A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索四字词或意思"
                  className="w-full pl-10 pr-9 py-2 text-sm bg-[#F7F9FB] border-2 border-[#E5E9F0] rounded-xl focus:outline-none focus:bg-white focus:border-[#1CB0F6] transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="清空搜索"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#8A94A6] hover:text-[#1A222D] hover:bg-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Category filter chips */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIdiomCat('all')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-colors ${
                  idiomCat === 'all'
                    ? 'bg-[#1CB0F6] text-white'
                    : 'bg-[#F3F6FA] text-[#5B6778] hover:text-[#1A222D]'
                }`}
              >
                全部分类
              </button>
              {FOUR_CHAR_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setIdiomCat(cat.id)}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-colors ${
                    idiomCat === cat.id
                      ? 'bg-[#1CB0F6] text-white'
                      : 'bg-[#F3F6FA] text-[#5B6778] hover:text-[#1A222D]'
                  }`}
                >
                  {cat.title}（{cat.words.length}）
                </button>
              ))}
            </div>

            {(() => {
              const q = query.trim();
              const matchedGroups = FOUR_CHAR_CATEGORIES.filter(
                (c) => idiomCat === 'all' || idiomCat === c.id
              )
                .map((cat) => ({
                  cat,
                  visibleWords: q
                    ? cat.words.filter(
                        (w) =>
                          w.includes(q) ||
                          (FOUR_CHAR_MAP[w]?.meaning || '').includes(q) ||
                          (FOUR_CHAR_MAP[w]?.sentence || '').includes(q)
                      )
                    : cat.words,
                }))
                .filter((g) => g.visibleWords.length > 0);

              if (matchedGroups.length === 0) {
                return (
                  <EmptyState
                    variant="search_empty"
                    compact
                    title={`未找到与「${q}」相关的四字词`}
                    description="试试切换为「全部分类」或清空关键词，浏览全部 95 个四字词精讲。"
                    actionLabel="重置筛选"
                    onAction={() => {
                      setQuery('');
                      setIdiomCat('all');
                    }}
                  />
                );
              }

              return (
                <div className="space-y-7 pt-2">
                  {matchedGroups.map(({ cat, visibleWords }) => (
                    <div key={cat.id} className="space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-base font-bold text-[#1A222D]">{cat.title}</h3>
                        <span className="text-xs text-[#667085]">{cat.description}</span>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        {visibleWords.map((w) => {
                          const detail = FOUR_CHAR_MAP[w];
                          const isOpen = !!expandedCards[w];
                          if (!detail) {
                            return (
                              <span
                                key={w}
                                className="px-3.5 py-2 text-sm rounded-xl bg-[#F7F9FB] text-[#1A222D]"
                              >
                                {w}
                              </span>
                            );
                          }
                          return (
                            <button
                              key={w}
                              type="button"
                              onClick={() => toggleExpand(w)}
                              className={`px-3.5 py-2 text-sm rounded-xl border-2 inline-flex items-center gap-1.5 transition-colors ${
                                isOpen
                                  ? 'bg-[#EDF8FF] border-[#1CB0F6] text-[#0B7BB8] font-bold'
                                  : 'bg-white border-[#E5E9F0] text-[#1A222D] hover:border-[#1CB0F6]'
                              }`}
                            >
                              <span className="underline decoration-[#1CB0F6]/50 underline-offset-4">{w}</span>
                              {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5 text-[#8A94A6]" />}
                            </button>
                          );
                        })}
                      </div>

                      {visibleWords.some((w) => expandedCards[w] && FOUR_CHAR_MAP[w]) && (
                        <div className="mt-3 space-y-2.5">
                          {visibleWords
                            .filter((w) => expandedCards[w] && FOUR_CHAR_MAP[w])
                            .map((w) => {
                              const detail = FOUR_CHAR_MAP[w];
                              return (
                                <div
                                  key={`det:${w}`}
                                  className="rounded-2xl bg-[#F4F9FD] px-5 py-4 flex items-start justify-between gap-3 text-sm"
                                >
                                  <div className="space-y-1.5">
                                    <div>
                                      <span className="font-display text-base font-bold text-[#0B7BB8]">{detail.word}</span>
                                      <span className="ml-2.5 text-sm text-[#4B5565]">{detail.meaning}</span>
                                    </div>
                                    <p className="text-[13px] leading-[1.8] text-[#1A222D]">
                                      <span className="font-bold text-[#5B6778]">例句：</span>
                                      {detail.sentence}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleSpeak(`idiom:${w}`, `${detail.word}。${detail.sentence}`)}
                                    className="p-2 rounded-xl text-[#667085] hover:text-[#0B7BB8] hover:bg-white shrink-0"
                                    aria-label={`朗读${w}例句`}
                                  >
                                    <Volume2 className="w-4 h-4" />
                                  </button>
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })()}
          </section>

          {/* Season words */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {SEASON_WORDS.map((s) => (
              <div key={s.season} className="duo-card p-6">
                <h2 className="font-display text-xl font-bold text-[#1A222D]">形容「{s.season}」的词语</h2>
                <p className="mt-3 text-[15px] leading-[1.95] text-[#4B5565]">{s.words.join('、')}</p>
              </div>
            ))}
          </div>

          <section className="duo-card p-6 sm:p-8 space-y-6">
            <h2 className="font-display text-2xl font-bold text-[#1A222D]">语文园地词语归类</h2>
            <div className="space-y-4">
              {IDIOM_CATEGORIES.map((cat) => (
                <div key={cat.title} className="rounded-2xl bg-[#F7F9FB] px-5 py-4">
                  <h3 className="text-base font-bold text-[#1A222D]">{cat.title}</h3>
                  <p className="mt-2 text-[15px] leading-[1.85] text-[#0B7BB8] font-semibold">
                    必背：{cat.items.join('、')}
                  </p>
                  <p className="mt-1.5 text-sm leading-[1.8] text-[#5B6778]">
                    拓展：{cat.extra.join('、')}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="duo-card p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#1A222D]">偏旁与字义归类</h2>
            <div className="space-y-3.5">
              {RADICAL_GROUPS.map((rg) => (
                <div key={rg.radical} className="rounded-2xl bg-[#F7F9FB] px-5 py-4">
                  <h3 className="text-base font-bold text-[#1A222D]">{rg.radical}</h3>
                  <div className="mt-2.5 space-y-1.5">
                    {rg.subGroups.map((sg) => (
                      <p key={sg.label} className="text-[15px] leading-[1.8] text-[#4B5565]">
                        <span className="text-[#1A222D] font-semibold">{sg.label}：</span>
                        {sg.words.join('、')}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="duo-card p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-[#1A222D] mb-5">特殊结构词语汇总</h2>
            <div className="space-y-3">
              {SPECIAL_PATTERNS.map((sp) => (
                <div key={sp.pattern} className="rounded-2xl bg-[#F7F9FB] px-5 py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-2.5">
                  <span className="font-mono text-sm font-bold text-[#0B7BB8] w-28 shrink-0">
                    {sp.pattern}
                  </span>
                  <span className="text-[15px] leading-[1.85] text-[#4B5565]">{sp.words.join('、')}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Sentences, Traits, Reading — Editorial whitespace & zero harsh lines */}
      {activeTab === 'reading' && (
        <div className="space-y-7">
          <section className="duo-card p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-[#1A222D] mb-5">六、口语交际（必背答题模板）</h2>
            <div className="space-y-4">
              {ORAL_COMM_POINTS.map((oc) => (
                <div key={oc.title} className="rounded-2xl bg-[#F7F9FB] px-5 py-4">
                  <h3 className="text-base font-bold text-[#1A222D]">{oc.title}</h3>
                  <ul className="mt-2.5 space-y-2 text-[15px] leading-[1.85] text-[#4B5565]">
                    {oc.items.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="duo-card p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-[#1A222D] mb-5">七、句子与标点必考规则</h2>

            {/* Official 3 proofreading symbols */}
            <div className="mb-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-[#F7F9FB] p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[#1A222D]">改正符号</div>
                  <div className="text-xs text-[#5B6778] mt-1 leading-relaxed">用于错别字改正（如“以”→“已”）</div>
                </div>
                <svg viewBox="0 0 88 40" className="w-20 h-10 shrink-0" aria-label="改正符号示意图">
                  <ellipse cx="22" cy="24" rx="14" ry="9" fill="none" stroke="#DC2626" strokeWidth="1.8" />
                  <path d="M36 22 Q52 10 66 18" fill="none" stroke="#DC2626" strokeWidth="1.8" />
                  <ellipse cx="70" cy="24" rx="10" ry="9" fill="none" stroke="#DC2626" strokeWidth="1.8" />
                </svg>
              </div>
              <div className="rounded-2xl bg-[#F7F9FB] p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[#1A222D]">增补符号</div>
                  <div className="text-xs text-[#5B6778] mt-1 leading-relaxed">用于补全缺失词语（如补“戴着”）</div>
                </div>
                <svg viewBox="0 0 88 40" className="w-20 h-10 shrink-0" aria-label="增补符号示意图">
                  <path d="M10 30 Q26 30 34 16 Q42 30 58 30" fill="none" stroke="#0B7BB8" strokeWidth="1.8" />
                  <ellipse cx="52" cy="14" rx="14" ry="8" fill="none" stroke="#0B7BB8" strokeWidth="1.8" />
                </svg>
              </div>
              <div className="rounded-2xl bg-[#F7F9FB] p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[#1A222D]">删除符号</div>
                  <div className="text-xs text-[#5B6778] mt-1 leading-relaxed">用于删去多余或归类不当词语</div>
                </div>
                <svg viewBox="0 0 88 40" className="w-20 h-10 shrink-0" aria-label="删除符号示意图">
                  <ellipse cx="32" cy="24" rx="18" ry="9" fill="none" stroke="#3D8F00" strokeWidth="1.8" />
                  <path d="M50 24 Q64 24 68 12" fill="none" stroke="#3D8F00" strokeWidth="1.8" />
                  <circle cx="71" cy="10" r="3.5" fill="none" stroke="#3D8F00" strokeWidth="1.6" />
                </svg>
              </div>
            </div>

            <div className="space-y-5">
              {SENTENCE_GUIDES.map((g) => (
                <div key={g.title} className="rounded-2xl bg-[#F7F9FB] px-5 py-4">
                  <h3 className="text-base font-bold text-[#1A222D]">{g.title}</h3>
                  <ul className="mt-2.5 space-y-2 text-[15px] leading-[1.85] text-[#4B5565] list-disc pl-5">
                    {g.rules.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="duo-card p-6 sm:p-8">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A222D] mb-5">课文必默特点归纳</h2>
              <dl className="space-y-3 text-sm">
                {LESSON_FEATURES.map((lf) => {
                  const shown = reciteMode === 'full' || !!revealedKeys[lf.id];
                  return (
                    <div key={lf.id} className="rounded-2xl bg-[#F7F9FB] px-4 py-3.5">
                      <dt className="font-bold text-[#1A222D]">{lf.lesson}</dt>
                      <dd className="mt-1.5">
                        {shown ? (
                          <button
                            type="button"
                            onClick={() => reciteMode !== 'full' && toggleReveal(lf.id)}
                            className="text-left text-[15px] leading-relaxed text-[#4B5565]"
                          >
                            {lf.feature}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleReveal(lf.id)}
                            className="text-xs font-bold text-[#0B7BB8] bg-[#EDF8FF] px-3 py-1.5 rounded-lg"
                          >
                            点击背出特点
                          </button>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>

            <div className="duo-card p-6 sm:p-8">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A222D] mb-5">必默人物品质归纳</h2>
              <dl className="space-y-2.5 text-sm">
                {CHARACTER_TRAITS.map((ct) => {
                  const shown = reciteMode === 'full' || !!revealedKeys[ct.id];
                  return (
                    <div key={ct.id} className="rounded-2xl bg-[#F7F9FB] px-4 py-3 flex items-baseline justify-between gap-4">
                      <dt className="font-bold text-[#1A222D] shrink-0">{ct.name}</dt>
                      <dd className="text-right">
                        {shown ? (
                          <button
                            type="button"
                            onClick={() => reciteMode !== 'full' && toggleReveal(ct.id)}
                            className="text-[15px] text-[#4B5565]"
                          >
                            {ct.traits}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleReveal(ct.id)}
                            className="text-xs font-bold text-[#0B7BB8] bg-[#EDF8FF] px-3 py-1 rounded-lg"
                          >
                            点击背出品质
                          </button>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </section>

          <section className="duo-card p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-[#1A222D] mb-5">快乐读书吧</h2>
            <div className="space-y-3">
              {FAIRY_TALES.map((ft) => (
                <div key={ft.id} className="rounded-2xl bg-[#F7F9FB] px-5 py-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-baseline">
                  <div className="md:col-span-3 font-display text-base font-bold text-[#1A222D]">
                    {ft.book}
                    <span className="ml-2 font-sans text-xs font-medium text-[#667085]">{ft.author}</span>
                  </div>
                  <div className="md:col-span-4 text-sm font-semibold text-[#0B7BB8]">
                    {ft.stories.join('、')}
                  </div>
                  <div className="md:col-span-5 text-sm leading-relaxed text-[#5B6778]">
                    {ft.note}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-7 space-y-2.5">
              <h3 className="text-sm font-bold text-[#1A222D]">经典人物 / 故事推荐范例（必背）</h3>
              {FAIRY_TALE_SAMPLES.map((s) => (
                <p key={s} className="prose-cn text-[15px]">{s}</p>
              ))}
            </div>
          </section>

          <section className="duo-card p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-[#1A222D] mb-5">八、零碎考点与文学常识</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EXTRA_EXAM_POINTS.map((ep) => (
                <div key={ep.title} className="rounded-2xl bg-[#F7F9FB] p-5">
                  <h3 className="text-base font-bold text-[#1A222D]">{ep.title}</h3>
                  <p className="mt-2 text-sm leading-[1.8] text-[#4B5565]">{ep.content}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Spelling Word Bank & High Frequency Words with Pinyin Recite Mask */}
      {activeTab === 'spelling' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[#8A94A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索高频词语、考过的词语或拼音"
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border-2 border-[#E5E9F0] rounded-xl focus:outline-none focus:border-[#1CB0F6] transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="清空搜索"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#8A94A6] hover:text-[#1A222D] hover:bg-[#F3F6FA]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-[#5B6778] tabular-nums">
                高频 {HIGH_FREQ_WORDS.length} 词 · 考过 {SPELLING_WORDS.length} 词 · 已掌握{' '}
                <strong className="text-[#3E8E00]">
                  {SPELLING_WORDS.filter((sw) => masteredIds.includes(`spell:${sw.word}`)).length}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => openEtymology('鱼')}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#9A5B00] bg-[#FFF4E5] hover:bg-[#FFE8C7] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <ScrollText className="w-3.5 h-3.5" />
                字源图解（{CHAR_ETYMOLOGY_LIST.length} 字）
              </button>
              {onOpenDictation && (
                <button
                  type="button"
                  onClick={onOpenDictation}
                  className="duo-btn-blue px-4 py-2 text-xs whitespace-nowrap"
                >
                  语音报听写 / 打印 A4 听写单
                </button>
              )}
            </div>
          </div>

          {filteredHighFreq.length === 0 && filteredSpelling.length === 0 ? (
            <div className="duo-card">
              <EmptyState
                variant="search_empty"
                title={`词表里没有找到「${query.trim()}」`}
                description="试试输入部分汉字或拼音（如“miao”“苍翠”），或清空搜索查看全部 171 个必考词语。"
                actionLabel="清空搜索，查看全部词表"
                onAction={() => setQuery('')}
              />
            </div>
          ) : (
            <>
              <section className="duo-card p-6 sm:p-8 space-y-5">
                <h2 className="font-display text-xl font-bold text-[#1A222D]">
                  九、高频词语（{filteredHighFreq.length} 个）
                </h2>
                {filteredHighFreq.length > 0 ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {filteredHighFreq.map((word) => {
                        const isSelected = selectedHighFreq === word;
                        return (
                          <button
                            key={word}
                            type="button"
                            onClick={() =>
                              setSelectedHighFreq((prev) => (prev === word ? null : word))
                            }
                            className={`px-3 py-1.5 rounded-xl text-[15px] font-medium transition-colors ${
                              isSelected
                                ? 'bg-[#EDF8FF] text-[#0B7BB8] font-bold ring-2 ring-[#1CB0F6]/50'
                                : 'bg-[#F7F9FB] text-[#364152] hover:bg-[#F0FBE5] hover:text-[#2E7D00]'
                            }`}
                            title={`查看「${word}」常用组词与例句`}
                          >
                            {word}
                          </button>
                        );
                      })}
                    </div>

                    {selectedHighFreq && (() => {
                      const we = getWordExample(selectedHighFreq);
                      const speakKey = `hf:${selectedHighFreq}`;
                      const isSpeaking = speakingId === speakKey;
                      return (
                        <div className="rounded-2xl bg-[#F7F9FB] p-5 space-y-3.5 pop-in">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <span className="font-display text-2xl font-bold text-[#1A222D]">
                                {selectedHighFreq}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {getWordEtymologyChars(selectedHighFreq).map((ec) => (
                                <button
                                  key={`hfe:${ec.char}`}
                                  type="button"
                                  onClick={() => openEtymology(ec.char)}
                                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#9A5B00] bg-[#FFF4E5] hover:bg-[#FFE8C7] inline-flex items-center gap-1 transition-colors"
                                >
                                  <ScrollText className="w-3.5 h-3.5" />
                                  字源·{ec.char}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  openStrokeOrder(
                                    selectedHighFreq.split(''),
                                    selectedHighFreq[0],
                                    selectedHighFreq,
                                    undefined,
                                    we?.relatedWords,
                                    we?.sentence
                                  )
                                }
                                className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#2E7D00] bg-[#ECF8E0] hover:bg-[#DCF3C5] inline-flex items-center gap-1 transition-colors"
                              >
                                <PenLine className="w-3.5 h-3.5" />
                                笔顺
                              </button>
                              {we && (
                                <button
                                  type="button"
                                  onClick={() => handleSpeak(speakKey, we.sentence)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                                    isSpeaking
                                      ? 'bg-[#0B7BB8] text-white'
                                      : 'bg-[#EDF8FF] text-[#0B7BB8] hover:bg-[#DCF2FF]'
                                  }`}
                                >
                                  {isSpeaking ? (
                                    <>
                                      <Square className="w-3 h-3 fill-current" />
                                      停止
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="w-3.5 h-3.5" />
                                      朗读例句
                                    </>
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedHighFreq(null)}
                                aria-label="关闭详情"
                                className="p-1.5 rounded-xl text-[#8A94A6] hover:text-[#1A222D] hover:bg-white transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {we && (
                            <>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold text-[#667085] shrink-0">常用组词</span>
                                {we.relatedWords.map((rw) => (
                                  <button
                                    key={rw}
                                    type="button"
                                    onClick={() => handleSpeak(`hfw:${selectedHighFreq}:${rw}`, rw)}
                                    className={`px-2.5 py-1 rounded-lg text-[13px] font-semibold transition-colors ${
                                      speakingId === `hfw:${selectedHighFreq}:${rw}`
                                        ? 'bg-[#0B7BB8] text-white'
                                        : 'bg-white text-[#1A222D] hover:bg-[#EDF8FF] hover:text-[#0B7BB8]'
                                    }`}
                                    title={`朗读「${rw}」`}
                                  >
                                    {rw}
                                  </button>
                                ))}
                              </div>
                              <p className="text-[15px] leading-[1.8] text-[#364152]">
                                <span className="text-xs font-bold text-[#0B7BB8] mr-2">精选例句</span>
                                {we.sentence}
                              </p>
                            </>
                          )}
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  <p className="text-sm text-[#8A94A6]">高频词语中暂无匹配项，请查看下方考过的词。</p>
                )}
              </section>

              <section className="space-y-4">
                <h2 className="font-display text-xl font-bold text-[#1A222D]">
                  考过的看拼音写词语（{filteredSpelling.length} 个）
                </h2>

                {selectedSpell && (() => {
                  const we = getWordExample(selectedSpell.word);
                  const speakKey = `sp:${selectedSpell.word}`;
                  const isSpeaking = speakingId === speakKey;
                  const mastered = masteredIds.includes(`spell:${selectedSpell.word}`);
                  return (
                    <div
                      ref={spellDetailRef}
                      className="duo-card p-5 sm:p-6 space-y-3.5 !border-[#1CB0F6]/50 scroll-mt-24 pop-in"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-baseline gap-3">
                          <span className="font-display text-2xl font-bold text-[#1A222D]">
                            {selectedSpell.word}
                          </span>
                          <span className="font-mono text-sm font-bold text-[#0B7BB8] bg-[#EDF8FF] px-2.5 py-0.5 rounded-lg">
                            {selectedSpell.pinyin}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {getWordEtymologyChars(selectedSpell.word).map((ec) => (
                            <button
                              key={`spe:${ec.char}`}
                              type="button"
                              onClick={() => openEtymology(ec.char)}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#9A5B00] bg-[#FFF4E5] hover:bg-[#FFE8C7] inline-flex items-center gap-1 transition-colors"
                            >
                              <ScrollText className="w-3.5 h-3.5" />
                              字源·{ec.char}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              openStrokeOrder(
                                selectedSpell.word.split(''),
                                selectedSpell.word[0],
                                selectedSpell.word,
                                selectedSpell.pinyin,
                                we?.relatedWords,
                                we?.sentence
                              )
                            }
                            className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#2E7D00] bg-[#ECF8E0] hover:bg-[#DCF3C5] inline-flex items-center gap-1 transition-colors"
                          >
                            <PenLine className="w-3.5 h-3.5" />
                            笔顺
                          </button>
                          {we && (
                            <button
                              type="button"
                              onClick={() => handleSpeak(speakKey, we.sentence)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                                isSpeaking
                                  ? 'bg-[#0B7BB8] text-white'
                                  : 'bg-[#EDF8FF] text-[#0B7BB8] hover:bg-[#DCF2FF]'
                              }`}
                            >
                              {isSpeaking ? (
                                <>
                                  <Square className="w-3 h-3 fill-current" />
                                  停止
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" />
                                  朗读例句
                                </>
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onToggleMastered(`spell:${selectedSpell.word}`, `词语「${selectedSpell.word}」`)
                            }
                            className={`px-3 py-1.5 text-xs font-bold rounded-xl inline-flex items-center gap-1 ${
                              mastered
                                ? 'bg-[#ECF8E0] text-[#2E7D00]'
                                : 'bg-[#F3F6FA] text-[#5B6778] hover:text-[#1A222D]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            {mastered ? '已掌握' : '打卡'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedSpell(null)}
                            aria-label="关闭详情"
                            className="p-1.5 rounded-xl text-[#8A94A6] hover:text-[#1A222D] hover:bg-[#F3F6FA] transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {we && (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[#667085] shrink-0">常用组词</span>
                            {we.relatedWords.map((rw) => (
                              <button
                                key={rw}
                                type="button"
                                onClick={() => handleSpeak(`spw:${selectedSpell.word}:${rw}`, rw)}
                                className={`px-2.5 py-1 rounded-lg text-[13px] font-semibold transition-colors ${
                                  speakingId === `spw:${selectedSpell.word}:${rw}`
                                    ? 'bg-[#0B7BB8] text-white'
                                    : 'bg-[#F7F9FB] text-[#1A222D] hover:bg-[#EDF8FF] hover:text-[#0B7BB8]'
                                }`}
                                title={`朗读「${rw}」`}
                              >
                                {rw}
                              </button>
                            ))}
                          </div>
                          <p className="rounded-xl bg-[#F7F9FB] px-4 py-3 text-[15px] leading-[1.8] text-[#364152]">
                            <span className="text-xs font-bold text-[#0B7BB8] mr-2">精选例句</span>
                            {we.sentence}
                          </p>
                        </>
                      )}
                    </div>
                  );
                })()}

                {filteredSpelling.length === 0 ? (
                  <div className="duo-card p-6 text-sm text-[#667085] text-center">
                    考过的看拼音写词语中暂无匹配项。
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
                    {filteredSpelling.map((sw) => {
                      const id = `spell:${sw.word}`;
                      const mastered = masteredIds.includes(id);
                      const revealed = reciteMode === 'full' || !!revealedKeys[id];
                      const isSelected = selectedSpell?.word === sw.word;
                      const we = getWordExample(sw.word);
                      return (
                        <div
                          key={sw.word}
                          className={`relative p-4 rounded-2xl border-2 border-b-4 text-center transition-all ${
                            isSelected
                              ? 'bg-[#EDF8FF] border-[#1CB0F6]'
                              : mastered && reciteMode === 'full'
                              ? 'bg-[#F3FBE9] border-[#9AE061]'
                              : 'bg-white border-[#E8ECF2] hover:border-[#1CB0F6]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (reciteMode === 'cloze') {
                                toggleReveal(id);
                              } else {
                                onToggleMastered(id, `词语「${sw.word}」`);
                              }
                            }}
                            className="w-full"
                          >
                            <div className="text-xs font-mono font-semibold text-[#0B7BB8]">{sw.pinyin}</div>
                            <div className="mt-1.5 font-display text-xl font-bold text-[#1A222D]">
                              {revealed ? sw.word : '＿＿'}
                            </div>
                          </button>
                          {revealed && (
                            <div className="mt-2 flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedSpell((prev) =>
                                    prev?.word === sw.word ? null : sw
                                  )
                                }
                                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                                  isSelected
                                    ? 'bg-[#0B7BB8] text-white'
                                    : 'text-[#0B7BB8] bg-[#EDF8FF] hover:bg-[#DCF2FF]'
                                }`}
                                title={`查看「${sw.word}」组词与例句`}
                              >
                                <Volume2 className="w-3 h-3" />
                                词句
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  openStrokeOrder(
                                    sw.word.split(''),
                                    sw.word[0],
                                    sw.word,
                                    sw.pinyin,
                                    we?.relatedWords,
                                    we?.sentence
                                  )
                                }
                                className="px-2 py-0.5 rounded-lg text-[11px] font-bold text-[#2E7D00] bg-[#ECF8E0] hover:bg-[#DCF3C5] inline-flex items-center gap-1 transition-colors"
                                title={`查看「${sw.word}」笔顺动画`}
                              >
                                <PenLine className="w-3 h-3" />
                                笔顺
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      <StrokeOrderModal
        open={strokeModal.open}
        chars={strokeModal.chars}
        initialChar={strokeModal.initialChar}
        title={strokeModal.title}
        pinyin={strokeModal.pinyin}
        exampleWords={strokeModal.exampleWords}
        exampleSentence={strokeModal.exampleSentence}
        speechRate={speechRate}
        onClose={() => setStrokeModal((prev) => ({ ...prev, open: false }))}
        onOpenEtymology={(ch) => {
          setStrokeModal((prev) => ({ ...prev, open: false }));
          setEtymologyModal({ open: true, initialChar: ch });
        }}
      />

      <EtymologyModal
        open={etymologyModal.open}
        initialChar={etymologyModal.initialChar}
        speechRate={speechRate}
        onClose={() => setEtymologyModal((prev) => ({ ...prev, open: false }))}
        onOpenStrokeOrder={(ch, py) => {
          setEtymologyModal((prev) => ({ ...prev, open: false }));
          openStrokeOrder([ch], ch, `汉字「${ch}」`, py);
        }}
      />
    </div>
  );
}
