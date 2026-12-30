import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { speakChinese, stopSpeaking } from '../utils/audio';
import { getCharExample } from '../data/charWordExamples';
import { getCharEtymology } from '../data/charEtymology';
import { EtymologyStrip } from './EtymologyModal';

interface HanziCharData {
  strokes: string[];
  medians: number[][][];
  radStrokes?: number[];
}

interface StrokeOrderModalProps {
  open: boolean;
  chars: string[];
  initialChar?: string;
  title?: string;
  pinyin?: string;
  exampleWords?: string[];
  exampleSentence?: string;
  speechRate?: 0.7 | 0.85 | 1.0;
  onClose: () => void;
  onOpenEtymology?: (char: string) => void;
}

const CHAR_CACHE = new Map<string, HanziCharData>();

function medianToPath(points: number[][]): string {
  if (!points || points.length === 0) return '';
  return points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt[0]} ${pt[1]}`)
    .join(' ');
}

function getPolylineLength(points: number[][]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return Math.max(1, len);
}

function getStrokeDirectionLabel(points: number[][]): string {
  if (!points || points.length < 2) return '点';
  const start = points[0];
  const end = points[points.length - 1];
  const dx = end[0] - start[0];
  const dy = end[1] - start[1]; // Note: Hanzi data Y axis points UP
  const dist = Math.hypot(dx, dy);
  if (dist < 110) return '点';

  // Detect sharp corner (折 / 钩 / 弯)
  let maxTurn = 0;
  if (points.length >= 3) {
    const mid = points[Math.floor(points.length / 2)];
    const a1 = Math.atan2(mid[1] - start[1], mid[0] - start[0]);
    const a2 = Math.atan2(end[1] - mid[1], end[0] - mid[0]);
    let diff = Math.abs(a2 - a1);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    maxTurn = diff;
  }
  if (maxTurn > 0.95) {
    if (dy < -80 && Math.abs(dx) > 60) return '折 / 钩';
    if (dx > 80 && dy > 20) return '竖弯钩 / 提';
    return '折画';
  }

  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (angleDeg > -22 && angleDeg <= 22) return '横';
  if (angleDeg > 22 && angleDeg <= 70) return '提';
  if (angleDeg > -112 && angleDeg <= -68) return '竖';
  if (angleDeg > -158 && angleDeg <= -112) return '撇';
  if (angleDeg > -68 && angleDeg <= -22) return '捺';
  return '运笔';
}

function getArrowAngleDeg(points: number[][]): number {
  if (!points || points.length < 2) return 0;
  const end = points[points.length - 1];
  const prev = points[Math.max(0, points.length - 2)];
  return (Math.atan2(end[1] - prev[1], end[0] - prev[0]) * 180) / Math.PI;
}

export default function StrokeOrderModal({
  open,
  chars,
  initialChar,
  title,
  pinyin,
  exampleWords,
  exampleSentence,
  speechRate = 0.85,
  onClose,
  onOpenEtymology,
}: StrokeOrderModalProps) {
  const uniqueChars = useMemo(
    () => Array.from(new Set(chars.filter((c) => /[\u4e00-\u9fff]/.test(c)))),
    [chars]
  );

  const [activeChar, setActiveChar] = useState<string>(initialChar || uniqueChars[0] || '');
  const [data, setData] = useState<HanziCharData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<'animate' | 'steps'>('animate');
  const [currentStroke, setCurrentStroke] = useState(0); // 0..strokes.length - 1
  const [strokeProgress, setStrokeProgress] = useState(0); // 0..1 within current stroke
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.6 | 1 | 1.5>(1);
  const [showGuides, setShowGuides] = useState(true);
  const [showRadical, setShowRadical] = useState(true);
  const [traceMode, setTraceMode] = useState(false);
  const [speakingSentence, setSpeakingSentence] = useState(false);

  // Simple SVG pointer trace state
  const [tracePaths, setTracePaths] = useState<string[]>([]);
  const drawingRef = useRef(false);
  const traceSvgRef = useRef<SVGSVGElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      setSpeakingSentence(false);
    }
  }, [open]);

  useEffect(() => {
    setSpeakingSentence(false);
    stopSpeaking();
  }, [activeChar]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const target =
      initialChar && uniqueChars.includes(initialChar)
        ? initialChar
        : uniqueChars[0] || '';
    setActiveChar(target);
    setViewMode('animate');
    setTraceMode(false);
    setTracePaths([]);
  }, [open, initialChar, uniqueChars]);

  // Load stroke data JSON (cached in memory + Workbox offline cache)
  useEffect(() => {
    if (!open || !activeChar) return;
    let cancelled = false;
    setError(null);
    setTracePaths([]);

    const cached = CHAR_CACHE.get(activeChar);
    if (cached) {
      setData(cached);
      setLoading(false);
      setCurrentStroke(0);
      setStrokeProgress(0);
      setPlaying(true);
      return;
    }

    setLoading(true);
    setData(null);
    setPlaying(false);
    const hex = activeChar.codePointAt(0)?.toString(16);
    fetch(`/hanzi/${hex}.json`)
      .then((res) => {
        if (!res.ok) throw new Error('missing');
        return res.json() as Promise<HanziCharData>;
      })
      .then((json) => {
        if (cancelled) return;
        CHAR_CACHE.set(activeChar, json);
        setData(json);
        setLoading(false);
        setCurrentStroke(0);
        setStrokeProgress(0);
        setPlaying(true);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
        setError('暂无该字笔顺数据');
      });

    return () => {
      cancelled = true;
    };
  }, [open, activeChar]);

  const strokeRef = useRef(0);
  const progressRef = useRef(0);
  strokeRef.current = currentStroke;
  progressRef.current = strokeProgress;

  // Smooth RAF stroke-order animator
  useEffect(() => {
    if (!open || !playing || !data || traceMode) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
      return;
    }

    const strokeCount = data.strokes.length;
    const strokeDurationMs = 900 / speed;

    const tick = (now: number) => {
      if (lastTimeRef.current === null) lastTimeRef.current = now;
      const dt = Math.min(80, now - lastTimeRef.current);
      lastTimeRef.current = now;

      const nextProg = progressRef.current + dt / strokeDurationMs;
      if (nextProg >= 1) {
        if (strokeRef.current + 1 >= strokeCount) {
          progressRef.current = 1;
          setStrokeProgress(1);
          setPlaying(false);
          return;
        }
        strokeRef.current += 1;
        progressRef.current = 0;
        setCurrentStroke(strokeRef.current);
        setStrokeProgress(0);
      } else {
        progressRef.current = nextProg;
        setStrokeProgress(nextProg);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
    };
  }, [open, playing, data, speed, traceMode]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ' && data && viewMode === 'animate' && !traceMode) {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowLeft' && data) {
        e.preventDefault();
        jumpToStroke(Math.max(0, currentStroke - 1));
      } else if (e.key === 'ArrowRight' && data) {
        e.preventDefault();
        jumpToStroke(Math.min(data.strokes.length - 1, currentStroke + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, data, viewMode, traceMode, currentStroke, playing]);

  if (!open || typeof document === 'undefined' || uniqueChars.length === 0) return null;

  const totalStrokes = data?.strokes.length ?? 0;
  const radSet = new Set(data?.radStrokes || []);
  const activeMedian = data?.medians[currentStroke] || [];
  const activeMedianLen = getPolylineLength(activeMedian);
  const startPt = activeMedian[0];
  const endPt = activeMedian[activeMedian.length - 1];
  const endAngle = getArrowAngleDeg(activeMedian);
  const directionLabel = getStrokeDirectionLabel(activeMedian);

  const handleTogglePlay = () => {
    if (!data) return;
    if (traceMode) setTraceMode(false);
    if (playing) {
      setPlaying(false);
    } else {
      if (currentStroke >= data.strokes.length - 1 && strokeProgress >= 0.99) {
        setCurrentStroke(0);
        setStrokeProgress(0);
      }
      setPlaying(true);
    }
  };

  const handleReplay = () => {
    if (!data) return;
    setTraceMode(false);
    setViewMode('animate');
    setCurrentStroke(0);
    setStrokeProgress(0);
    setPlaying(true);
  };

  const jumpToStroke = (idx: number) => {
    setPlaying(false);
    setCurrentStroke(idx);
    setStrokeProgress(1);
    setViewMode('animate');
  };

  const getPointerSvgPoint = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = traceSvgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1024;
    const y = ((e.clientY - rect.top) / rect.height) * 1024;
    return { x, y };
  };

  const handleTraceDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!traceMode) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPointerSvgPoint(e);
    if (!pt) return;
    drawingRef.current = true;
    setTracePaths((prev) => [...prev, `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`]);
  };

  const handleTraceMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!traceMode || !drawingRef.current) return;
    const pt = getPointerSvgPoint(e);
    if (!pt) return;
    setTracePaths((prev) => {
      if (prev.length === 0) return prev;
      const copy = [...prev];
      copy[copy.length - 1] += ` L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      return copy;
    });
  };

  const handleTraceUp = () => {
    drawingRef.current = false;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#1A222D]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${activeChar} 笔顺演示`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-2xl rounded-3xl border-2 border-[#E8ECF2] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden pop-in">
        {/* Header */}
        <div className="px-6 py-4 bg-[#F7F9FB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="font-display text-xl font-bold text-[#1A222D] truncate">
              {title ? `${title} · ` : ''}笔顺演示
            </h2>
            {pinyin && (
              <span className="font-mono text-xs font-bold text-[#0B7BB8] bg-[#EDF8FF] px-2.5 py-1 rounded-xl shrink-0">
                {pinyin}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => speakChinese(activeChar, speechRate)}
              className="p-2 rounded-xl text-[#0B7BB8] bg-[#EDF8FF] hover:bg-[#DCF2FF] transition-colors"
              aria-label={`朗读${activeChar}`}
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[#5B6778] hover:text-[#1A222D] hover:bg-white transition-colors"
              aria-label="关闭笔顺弹窗"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-7 overflow-y-auto space-y-5">
          {/* Character switcher (when viewing a word or lookalike group) */}
          {uniqueChars.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {uniqueChars.map((ch) => {
                const active = ch === activeChar;
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setActiveChar(ch)}
                    className={`w-12 h-12 rounded-2xl font-display text-2xl font-bold border-2 border-b-4 shrink-0 transition-all active:translate-y-[1px] ${
                      active
                        ? 'bg-[#F0FBE5] border-[#58CC02] text-[#2E7D00]'
                        : 'bg-white border-[#E5E9F0] text-[#1A222D] hover:border-[#1CB0F6]'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          )}

          {/* View switch */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#EBF0F5] rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setViewMode('animate');
                  setTraceMode(false);
                }}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all ${
                  viewMode === 'animate' && !traceMode
                    ? 'bg-white text-[#1A222D] shadow-sm'
                    : 'text-[#5B6778]'
                }`}
              >
                动画演示
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setTraceMode(false);
                  setViewMode('steps');
                }}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all ${
                  viewMode === 'steps'
                    ? 'bg-white text-[#1A222D] shadow-sm'
                    : 'text-[#5B6778]'
                }`}
              >
                逐笔拆解（{totalStrokes || '—'}）
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setViewMode('animate');
                  setTraceMode(true);
                }}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl inline-flex items-center gap-1 transition-all ${
                  traceMode
                    ? 'bg-white text-[#1A222D] shadow-sm'
                    : 'text-[#5B6778]'
                }`}
              >
                <PenLine className="w-3.5 h-3.5" />
                描红跟写
              </button>
            </div>

            {data && viewMode === 'animate' && (
              <div className="flex items-center gap-2 text-xs font-bold text-[#5B6778] tabular-nums">
                <span className="px-2.5 py-1 rounded-xl bg-[#F7F9FB] text-[#1A222D]">
                  第 {Math.min(currentStroke + 1, totalStrokes)} / {totalStrokes} 笔
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-[#EDF8FF] text-[#0B7BB8]">
                  {directionLabel}
                </span>
              </div>
            )}
          </div>

          {loading ? (
            <div className="py-20 text-center text-sm font-medium text-[#667085]">
              正在加载「{activeChar}」笔顺数据…
            </div>
          ) : error || !data ? (
            <div className="py-16 text-center space-y-3">
              <div className="tianzige w-28 h-28 mx-auto rounded-2xl border-2 border-[#B91C1C]/35 flex items-center justify-center font-display text-6xl font-bold text-[#1A222D]">
                {activeChar}
              </div>
              <p className="text-sm text-[#667085]">{error || '暂无笔顺数据'}</p>
            </div>
          ) : viewMode === 'animate' ? (
            <div className="flex flex-col items-center gap-5">
              {/* Main Tian-zi-ge SVG Stage */}
              <div className="tianzige w-[260px] h-[260px] sm:w-[300px] sm:h-[300px] rounded-3xl border-2 border-[#B91C1C]/40 shadow-sm relative overflow-hidden touch-none">
                <svg
                  ref={traceSvgRef}
                  viewBox="0 0 1024 1024"
                  className={`w-full h-full ${traceMode ? 'cursor-crosshair' : ''}`}
                  onPointerDown={handleTraceDown}
                  onPointerMove={handleTraceMove}
                  onPointerUp={handleTraceUp}
                  onPointerCancel={handleTraceUp}
                >
                  <defs>
                    {data.strokes.map((d, i) => (
                      <clipPath key={`cp:${i}`} id={`hz-clip-${activeChar}-${i}`}>
                        <path d={d} />
                      </clipPath>
                    ))}
                  </defs>

                  {/* Character paths live in flipped Y space (MakeMeAHanzi coordinate system) */}
                  <g transform="scale(1, -1) translate(0, -900)">
                    {/* Full ghost outline for reference / tracing */}
                    {data.strokes.map((d, i) => (
                      <path
                        key={`bg:${i}`}
                        d={d}
                        fill={traceMode ? '#D8DEE8' : '#ECEFF4'}
                      />
                    ))}

                    {/* Animated / completed strokes */}
                    {!traceMode &&
                      data.strokes.map((d, i) => {
                        if (i > currentStroke) return null;
                        const isRad = showRadical && radSet.has(i);
                        if (i < currentStroke || (i === currentStroke && strokeProgress >= 0.999)) {
                          return (
                            <path
                              key={`done:${i}`}
                              d={d}
                              fill={
                                i === currentStroke
                                  ? '#46A302'
                                  : isRad
                                  ? '#0E7EB3'
                                  : '#1A222D'
                              }
                            />
                          );
                        }
                        // Current stroke animating along real median polyline clipped to exact outline!
                        const med = data.medians[i];
                        const len = getPolylineLength(med);
                        return (
                          <path
                            key={`anim:${i}`}
                            d={medianToPath(med)}
                            fill="none"
                            stroke="#58CC02"
                            strokeWidth={138}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeDasharray={len}
                            strokeDashoffset={len * (1 - strokeProgress)}
                            clipPath={`url(#hz-clip-${activeChar}-${i})`}
                          />
                        );
                      })}

                    {/* Start (起笔) & End (收笔) guide markers on active stroke */}
                    {!traceMode && showGuides && activeMedian.length > 0 && (
                      <g>
                        {/* Subtle dashed midline */}
                        <path
                          d={medianToPath(activeMedian)}
                          fill="none"
                          stroke="#FF4B4B"
                          strokeWidth={10}
                          strokeDasharray="24 20"
                          strokeOpacity={0.7}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {/* Start dot (起笔) */}
                        {startPt && (
                          <g transform={`translate(${startPt[0]}, ${startPt[1]})`}>
                            <circle r={30} fill="#58CC02" stroke="#FFFFFF" strokeWidth={8} />
                          </g>
                        )}
                        {/* End directional arrow (收笔) */}
                        {endPt && (
                          <g transform={`translate(${endPt[0]}, ${endPt[1]}) rotate(${endAngle})`}>
                            <polygon
                              points="34,0 -18,22 -8,0 -18,-22"
                              fill="#FF9600"
                              stroke="#FFFFFF"
                              strokeWidth={6}
                              strokeLinejoin="round"
                            />
                          </g>
                        )}
                      </g>
                    )}
                  </g>

                  {/* User trace strokes overlay (screen Y space) */}
                  {traceMode &&
                    tracePaths.map((p, idx) => (
                      <path
                        key={`tr:${idx}`}
                        d={p}
                        fill="none"
                        stroke="#1A222D"
                        strokeWidth={44}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}
                </svg>
              </div>

              {/* Legend */}
              {!traceMode ? (
                <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-[#5B6778]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-[#58CC02] inline-block" />
                    起笔
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-[#FF9600] inline-block" />
                    收笔方向
                  </span>
                  {data.radStrokes && data.radStrokes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowRadical((v) => !v)}
                      className={`inline-flex items-center gap-1.5 ${
                        showRadical ? 'text-[#0E7EB3]' : 'text-[#8A94A6]'
                      }`}
                    >
                      <span
                        className={`w-3 h-3 rounded-full inline-block ${
                          showRadical ? 'bg-[#0E7EB3]' : 'bg-[#CBD5E1]'
                        }`}
                      />
                      部首高亮
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowGuides((v) => !v)}
                    className={`underline underline-offset-2 ${
                      showGuides ? 'text-[#DC2626]' : 'text-[#8A94A6]'
                    }`}
                  >
                    {showGuides ? '隐藏起收笔' : '显示起收笔'}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={tracePaths.length === 0}
                    onClick={() => setTracePaths((prev) => prev.slice(0, -1))}
                    className="duo-btn-white px-4 py-2 text-xs disabled:opacity-40"
                  >
                    撤销一笔
                  </button>
                  <button
                    type="button"
                    disabled={tracePaths.length === 0}
                    onClick={() => setTracePaths([])}
                    className="duo-btn-white px-4 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    重写
                  </button>
                </div>
              )}

              {/* Playback Controls */}
              {!traceMode && (
                <div className="w-full max-w-md flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={currentStroke === 0}
                    onClick={() => jumpToStroke(Math.max(0, currentStroke - 1))}
                    className="duo-btn-white p-2.5 disabled:opacity-40"
                    aria-label="上一笔"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="duo-btn-green px-6 py-2.5 text-sm inline-flex items-center gap-1.5"
                  >
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                    {playing ? '暂停' : '播放笔顺'}
                  </button>
                  <button
                    type="button"
                    disabled={currentStroke >= totalStrokes - 1}
                    onClick={() => jumpToStroke(Math.min(totalStrokes - 1, currentStroke + 1))}
                    className="duo-btn-white p-2.5 disabled:opacity-40"
                    aria-label="下一笔"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleReplay}
                    className="duo-btn-white p-2.5"
                    aria-label="重播"
                    title="从第一笔重播"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-1 p-1 bg-[#EBF0F5] rounded-xl ml-1">
                    {([
                      { v: 0.6 as const, label: '慢' },
                      { v: 1 as const, label: '中' },
                      { v: 1.5 as const, label: '快' },
                    ]).map((s) => (
                      <button
                        key={s.v}
                        type="button"
                        onClick={() => setSpeed(s.v)}
                        className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                          speed === s.v ? 'bg-white text-[#1A222D] shadow-sm' : 'text-[#5B6778]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Step-by-step SVG Decomposition Grid */
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {data.strokes.map((_, stepIdx) => {
                const med = data.medians[stepIdx] || [];
                const stPt = med[0];
                const edPt = med[med.length - 1];
                const ang = getArrowAngleDeg(med);
                const dir = getStrokeDirectionLabel(med);
                const isSelected = stepIdx === currentStroke;

                return (
                  <button
                    key={`step:${stepIdx}`}
                    type="button"
                    onClick={() => jumpToStroke(stepIdx)}
                    className={`p-2.5 rounded-2xl border-2 text-center transition-all hover:border-[#1CB0F6] ${
                      isSelected
                        ? 'bg-[#F0FBE5] border-[#58CC02]'
                        : 'bg-[#F7F9FB] border-[#E8ECF2]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
                      <span className="font-mono text-[#667085] tabular-nums">{stepIdx + 1}</span>
                      <span className="text-[#0E7EB3]">{dir}</span>
                    </div>
                    <div className="tianzige aspect-square w-full rounded-xl border border-[#B91C1C]/30 overflow-hidden bg-white">
                      <svg viewBox="0 0 1024 1024" className="w-full h-full">
                        <g transform="scale(1, -1) translate(0, -900)">
                          {data.strokes.map((sd, i) => (
                            <path
                              key={`s:${stepIdx}:${i}`}
                              d={sd}
                              fill={
                                i === stepIdx
                                  ? '#FF4B4B'
                                  : i < stepIdx
                                  ? '#1A222D'
                                  : '#EAEEF3'
                              }
                            />
                          ))}
                          {stPt && (
                            <circle
                              cx={stPt[0]}
                              cy={stPt[1]}
                              r={38}
                              fill="#58CC02"
                              stroke="#FFFFFF"
                              strokeWidth={10}
                            />
                          )}
                          {edPt && (
                            <g transform={`translate(${edPt[0]}, ${edPt[1]}) rotate(${ang})`}>
                              <polygon
                                points="42,0 -20,26 -10,0 -20,-26"
                                fill="#FF9600"
                                stroke="#FFFFFF"
                                strokeWidth={8}
                                strokeLinejoin="round"
                              />
                            </g>
                          )}
                        </g>
                      </svg>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Curated common words & example sentence with one-click read-aloud */}
          {(() => {
            const charEx = getCharExample(activeChar);
            const displayWords = exampleWords?.length ? exampleWords : charEx?.words;
            const displaySentence = exampleSentence || charEx?.sentence;
            if ((!displayWords || displayWords.length === 0) && !displaySentence) return null;
            return (
              <div className="rounded-2xl bg-[#F7F9FB] px-5 py-4 space-y-3">
                {displayWords && displayWords.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#667085] shrink-0">常用组词</span>
                    {displayWords.map((w) => (
                      <span
                        key={w}
                        className="px-2.5 py-1 rounded-lg bg-white text-[13px] font-semibold text-[#1A222D]"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                )}
                {displaySentence && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-[14px] leading-[1.75] text-[#364152]">
                      <span className="text-xs font-bold text-[#0B7BB8] mr-2">精选例句</span>
                      {displaySentence}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (speakingSentence) {
                          stopSpeaking();
                          setSpeakingSentence(false);
                        } else {
                          setSpeakingSentence(true);
                          speakChinese(displaySentence.replace(/（[^）]*）/g, ''), speechRate, () => {
                            setSpeakingSentence(false);
                          });
                        }
                      }}
                      className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        speakingSentence
                          ? 'bg-[#0B7BB8] text-white'
                          : 'bg-[#EDF8FF] text-[#0B7BB8] hover:bg-[#DCF2FF]'
                      }`}
                    >
                      {speakingSentence ? (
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
                )}
              </div>
            );
          })()}

          {/* Compact oracle-bone & bronze-script etymology strip */}
          {(() => {
            const ety = getCharEtymology(activeChar);
            if (!ety) return null;
            return (
              <EtymologyStrip
                item={ety}
                onExpand={onOpenEtymology ? () => onOpenEtymology(activeChar) : undefined}
              />
            );
          })()}
        </div>
      </div>
    </div>,
    document.body
  );
}
