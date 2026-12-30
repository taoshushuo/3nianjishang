let audioCtx: AudioContext | null = null;
let activeSequenceId = 0;
let activePauseTimer: number | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, startOffset = 0, type: OscillatorType = 'sine', volume = 0.08) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startOffset + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playSound(kind: 'correct' | 'wrong' | 'click' | 'fanfare', enabled: boolean) {
  if (!enabled) return;
  try {
    if (kind === 'click') {
      playTone(520, 0.06, 0, 'triangle', 0.04);
    } else if (kind === 'correct') {
      playTone(523.25, 0.14, 0, 'sine', 0.07);
      playTone(659.25, 0.18, 0.08, 'sine', 0.07);
      playTone(783.99, 0.24, 0.16, 'sine', 0.06);
    } else if (kind === 'wrong') {
      playTone(290, 0.14, 0, 'triangle', 0.07);
      playTone(230, 0.22, 0.1, 'triangle', 0.06);
    } else if (kind === 'fanfare') {
      playTone(523.25, 0.16, 0, 'sine', 0.08);
      playTone(659.25, 0.16, 0.1, 'sine', 0.08);
      playTone(783.99, 0.18, 0.2, 'sine', 0.08);
      playTone(1046.5, 0.36, 0.3, 'sine', 0.08);
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function stopSpeaking() {
  activeSequenceId += 1;
  if (activePauseTimer !== null) {
    window.clearTimeout(activePauseTimer);
    activePauseTimer = null;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}

export function speakChinese(text: string, rate = 0.85, onEnd?: () => void) {
  stopSpeaking();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  try {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = rate;
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utter);
  } catch {
    onEnd?.();
  }
}

export interface SequenceOptions {
  rate?: number;
  followAlong?: boolean;
  pauseMs?: number;
  onStep?: (index: number, phase: 'listen' | 'follow') => void;
  onComplete?: () => void;
}

export function speakSequence(items: string[], options: SequenceOptions = {}) {
  stopSpeaking();
  const seqId = activeSequenceId;
  const { rate = 0.85, followAlong = false, pauseMs = 700, onStep, onComplete } = options;

  if (items.length === 0 || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onComplete?.();
    return;
  }

  const runItem = (index: number) => {
    if (seqId !== activeSequenceId) return;
    if (index >= items.length) {
      onComplete?.();
      return;
    }

    const line = items[index];
    onStep?.(index, 'listen');

    const scheduleNext = () => {
      if (seqId !== activeSequenceId) return;
      if (followAlong) {
        onStep?.(index, 'follow');
        const followDuration = Math.min(6000, Math.max(2200, Math.round((line.length * 320) / rate)));
        activePauseTimer = window.setTimeout(() => {
          activePauseTimer = null;
          runItem(index + 1);
        }, followDuration);
      } else {
        activePauseTimer = window.setTimeout(() => {
          activePauseTimer = null;
          runItem(index + 1);
        }, pauseMs);
      }
    };

    try {
      const utter = new SpeechSynthesisUtterance(line);
      utter.lang = 'zh-CN';
      utter.rate = rate;
      utter.onend = scheduleNext;
      utter.onerror = scheduleNext;
      window.speechSynthesis.speak(utter);
    } catch {
      scheduleNext();
    }
  };

  runItem(0);
}
