import { useEffect, useRef, useState } from 'react';
import { Eraser, Eye, Undo2 } from 'lucide-react';

interface Point {
  x: number;
  y: number;
}

type Stroke = Point[];

interface SingleCharBoxProps {
  charIndex: number;
  standardChar: string;
  showGuideGhost: boolean;
  showCompareOverlay: boolean;
  disabled: boolean;
  onStrokeChange: (hasInk: boolean) => void;
}

function SingleCharBox({
  charIndex,
  standardChar,
  showGuideGhost,
  showCompareOverlay,
  disabled,
  onStrokeChange,
}: SingleCharBoxProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cssSize = canvas.clientWidth || 136;
    if (canvas.width !== Math.round(cssSize * dpr) || canvas.height !== Math.round(cssSize * dpr)) {
      canvas.width = Math.round(cssSize * dpr);
      canvas.height = Math.round(cssSize * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssSize, cssSize);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1A222D';
    ctx.lineWidth = Math.max(4, cssSize * 0.042);

    const allStrokes = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;

    for (const stroke of allStrokes) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      if (stroke.length === 1) {
        ctx.arc(stroke[0].x, stroke[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fillStyle = '#1A222D';
        ctx.fill();
        continue;
      }
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) {
        const prev = stroke[i - 1];
        const curr = stroke[i];
        const midX = (prev.x + curr.x) / 2;
        const midY = (prev.y + curr.y) / 2;
        ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
      }
      const last = stroke[stroke.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  };

  useEffect(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    onStrokeChange(false);
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [standardChar, charIndex]);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activeStrokeRef.current = [getLocalPoint(e)];
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || !activeStrokeRef.current) return;
    activeStrokeRef.current.push(getLocalPoint(e));
    redraw();
  };

  const finishStroke = () => {
    if (!activeStrokeRef.current) return;
    if (activeStrokeRef.current.length > 0) {
      strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
      setStrokeCount(strokesRef.current.length);
      onStrokeChange(true);
    }
    activeStrokeRef.current = null;
    redraw();
  };

  const handleUndo = () => {
    if (disabled || strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    onStrokeChange(strokesRef.current.length > 0);
    redraw();
  };

  const handleClear = () => {
    if (disabled) return;
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    onStrokeChange(false);
    redraw();
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative tianzige w-[132px] h-[132px] sm:w-[148px] sm:h-[148px] rounded-2xl border-2 border-[#E11D48]/50 overflow-hidden select-none shadow-xs">
        {/* Optional hint watermark or red comparison overlay */}
        {(showGuideGhost || showCompareOverlay) && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[88px] sm:text-[98px] leading-none font-bold ${
              showCompareOverlay ? 'text-[#FF4B4B]/35' : 'text-[#94A3B8]/25'
            }`}
          >
            {standardChar}
          </div>
        )}

        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          style={{ touchAction: 'none' }}
          className="relative z-10 w-full h-full cursor-crosshair"
        />
      </div>

      {!disabled && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={strokeCount === 0}
            onClick={handleUndo}
            className="px-2.5 py-1 text-xs font-bold text-[#5B6778] bg-[#F3F6FA] hover:bg-[#E7ECF3] disabled:opacity-35 rounded-xl inline-flex items-center gap-1 transition-colors"
            title="撤销上一笔"
          >
            <Undo2 className="w-3 h-3" />
            撤销
          </button>
          <button
            type="button"
            disabled={strokeCount === 0}
            onClick={handleClear}
            className="px-2.5 py-1 text-xs font-bold text-[#5B6778] bg-[#F3F6FA] hover:bg-[#E7ECF3] disabled:opacity-35 rounded-xl inline-flex items-center gap-1 transition-colors"
            title="清空重写"
          >
            <Eraser className="w-3 h-3" />
            重写
          </button>
        </div>
      )}
    </div>
  );
}

interface HandwritingPadProps {
  word: string;
  showFirstHint: boolean;
  revealed: boolean;
  disabled: boolean;
  onHasAnyInkChange: (hasInk: boolean) => void;
}

export default function HandwritingPad({
  word,
  showFirstHint,
  revealed,
  disabled,
  onHasAnyInkChange,
}: HandwritingPadProps) {
  const chars = word.split('');
  const [inkMap, setInkMap] = useState<Record<number, boolean>>({});
  const [overlayCompare, setOverlayCompare] = useState(true);

  useEffect(() => {
    setInkMap({});
    setOverlayCompare(true);
  }, [word]);

  const handleBoxInk = (idx: number, hasInk: boolean) => {
    setInkMap((prev) => {
      const next = { ...prev, [idx]: hasInk };
      onHasAnyInkChange(Object.values(next).some(Boolean));
      return next;
    });
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
        {chars.map((ch, idx) => (
          <SingleCharBox
            key={`${word}:${idx}`}
            charIndex={idx}
            standardChar={ch}
            showGuideGhost={!revealed && showFirstHint && idx === 0}
            showCompareOverlay={revealed && overlayCompare}
            disabled={disabled}
            onStrokeChange={(has) => handleBoxInk(idx, has)}
          />
        ))}
      </div>

      {revealed && (
        <div className="w-full max-w-md rounded-2xl bg-[#EFF9FF] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-[#5B6778]">标准对照</span>
            <span className="font-display text-2xl font-bold tracking-widest text-[#0E7EB3]">{word}</span>
          </div>
          <button
            type="button"
            onClick={() => setOverlayCompare((v) => !v)}
            className="px-3 py-1.5 text-xs font-bold text-[#0E7EB3] bg-white rounded-xl inline-flex items-center gap-1.5 hover:bg-[#F5FBFF] transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            {overlayCompare ? '隐藏叠影' : '显示叠影'}
          </button>
        </div>
      )}
    </div>
  );
}
