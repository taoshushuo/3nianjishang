import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Headphones,
  Mic,
  Play,
  RotateCcw,
  Square,
  Star,
  Volume2,
} from 'lucide-react';
import type { PoemEntry } from '../data/poemsAndTexts';
import { speakChinese, stopSpeaking } from '../utils/audio';
import {
  createZhSpeechRecognition,
  evaluateRecitation,
  isMediaRecorderSupported,
  isSpeechRecognitionSupported,
  type BrowserSpeechRecognition,
  type PoemReadSummary,
  type RecitationEvaluation,
} from '../utils/recitationScore';

interface LineRecording {
  audioUrl: string;
  evaluation: RecitationEvaluation;
}

interface PoemReadAlongCardProps {
  poem: PoemEntry;
  mastered: boolean;
  hideNotes: boolean;
  speechRate: 0.7 | 0.85 | 1.0;
  onToggleMastered: (id: string, label: string) => void;
  onSummaryChange?: (poemId: string, summary: PoemReadSummary | null) => void;
}

const MAX_RECORD_MS = 14000;

export default function PoemReadAlongCard({
  poem,
  mastered,
  hideNotes,
  speechRate,
  onToggleMastered,
  onSummaryChange,
}: PoemReadAlongCardProps) {
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);
  const recorderSupported = useMemo(() => isMediaRecorderSupported(), []);

  const [demoLineIdx, setDemoLineIdx] = useState<number | 'all' | null>(null);
  const [recordingIdx, setRecordingIdx] = useState<number | null>(null);
  const [evaluatingIdx, setEvaluatingIdx] = useState<number | null>(null);
  const [playingBackIdx, setPlayingBackIdx] = useState<number | null>(null);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [waveLevels, setWaveLevels] = useState<number[]>([0.15, 0.2, 0.15, 0.2, 0.15]);
  const [micError, setMicError] = useState<string | null>(null);
  const [results, setResults] = useState<Record<number, LineRecording>>({});
  const [recordSeconds, setRecordSeconds] = useState(0);

  // Refs for clean async audio/recognition lifecycle
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const maxStopTimerRef = useRef<number | null>(null);
  const finishFlushRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const finalTranscriptRef = useRef<string>('');
  const interimTranscriptRef = useRef<string>('');
  const rmsSamplesRef = useRef<number[]>([]);
  const activeRecordingIdxRef = useRef<number | null>(null);
  const isStoppingRef = useRef(false);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const demoCancelRef = useRef(false);

  const cleanupHardware = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (maxStopTimerRef.current !== null) {
      window.clearTimeout(maxStopTimerRef.current);
      maxStopTimerRef.current = null;
    }
    if (finishFlushRef.current !== null) {
      window.clearTimeout(finishFlushRef.current);
      finishFlushRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
      analyserRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  const stopPlayback = () => {
    if (playbackAudioRef.current) {
      playbackAudioRef.current.pause();
      playbackAudioRef.current.currentTime = 0;
      playbackAudioRef.current = null;
    }
    setPlayingBackIdx(null);
  };

  const stopDemo = () => {
    demoCancelRef.current = true;
    stopSpeaking();
    setDemoLineIdx(null);
  };

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      demoCancelRef.current = true;
      cleanupHardware();
      stopPlayback();
      stopSpeaking();
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  const summary = useMemo<PoemReadSummary | null>(() => {
    const entries = Object.values(results);
    if (entries.length === 0) return null;
    const sum = entries.reduce((acc, item) => acc + item.evaluation.overallScore, 0);
    return {
      avgScore: Math.round(sum / entries.length),
      scoredLines: entries.length,
      totalLines: poem.lines.length,
    };
  }, [results, poem.lines.length]);

  useEffect(() => {
    onSummaryChange?.(poem.id, summary);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary?.avgScore, summary?.scoredLines]);

  const handleDemoLine = (idx: number) => {
    if (recordingIdx !== null) return;
    stopPlayback();
    if (demoLineIdx === idx) {
      stopDemo();
      return;
    }
    demoCancelRef.current = false;
    setDemoLineIdx(idx);
    speakChinese(poem.lines[idx], speechRate, () => {
      if (!demoCancelRef.current) {
        setDemoLineIdx((cur) => (cur === idx ? null : cur));
      }
    });
  };

  const handleDemoAll = () => {
    if (recordingIdx !== null) return;
    stopPlayback();
    if (demoLineIdx === 'all' || demoLineIdx !== null) {
      stopDemo();
      return;
    }
    demoCancelRef.current = false;
    const runLine = (i: number) => {
      if (demoCancelRef.current || i >= poem.lines.length) {
        if (!demoCancelRef.current) setDemoLineIdx(null);
        return;
      }
      setDemoLineIdx(i);
      speakChinese(poem.lines[i], speechRate, () => {
        if (demoCancelRef.current) return;
        window.setTimeout(() => runLine(i + 1), 450);
      });
    };
    runLine(0);
  };

  const finishRecording = (lineIdx: number) => {
    if (isStoppingRef.current) return;
    isStoppingRef.current = true;
    setRecordingIdx(null);
    setEvaluatingIdx(lineIdx);

    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (maxStopTimerRef.current !== null) {
      window.clearTimeout(maxStopTimerRef.current);
      maxStopTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const durationMs = Math.max(300, Date.now() - startTimeRef.current);
    const samples = rmsSamplesRef.current;
    const avgRms = samples.length > 0 ? samples.reduce((a, b) => a + b, 0) / samples.length : 0;
    const peakRms = samples.length > 0 ? Math.max(...samples) : 0;
    const activeFrames = samples.filter((s) => s >= 0.025).length;
    const activeRatio = samples.length > 0 ? activeFrames / samples.length : 0;

    // Gracefully stop speech recognition first so last syllable flushes
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore
      }
    }

    const recorder = mediaRecorderRef.current;
    let blobUrl = '';

    const finalizeScore = () => {
      const mergedTranscript = `${finalTranscriptRef.current}${interimTranscriptRef.current}`.trim();
      const evaluation = evaluateRecitation({
        expected: poem.lines[lineIdx],
        transcript: mergedTranscript,
        speechSupported,
        durationMs,
        activeRatio,
        avgRms,
        peakRms,
        speechRate,
      });

      cleanupHardware();
      isStoppingRef.current = false;
      activeRecordingIdxRef.current = null;
      setEvaluatingIdx(null);
      setLiveTranscript('');
      setWaveLevels([0.15, 0.2, 0.15, 0.2, 0.15]);

      setResults((prev) => {
        const old = prev[lineIdx];
        if (old?.audioUrl) {
          URL.revokeObjectURL(old.audioUrl);
          objectUrlsRef.current.delete(old.audioUrl);
        }
        if (blobUrl) objectUrlsRef.current.add(blobUrl);
        return {
          ...prev,
          [lineIdx]: {
            audioUrl: blobUrl,
            evaluation,
          },
        };
      });
    };

    const stopAndFlush = () => {
      if (chunksRef.current.length > 0) {
        const mime = recorder?.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        blobUrl = URL.createObjectURL(blob);
      }
      // Small grace window for SpeechRecognition's final result event
      finishFlushRef.current = window.setTimeout(finalizeScore, rec ? 320 : 60);
    };

    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = stopAndFlush;
      try {
        recorder.stop();
      } catch {
        stopAndFlush();
      }
    } else {
      stopAndFlush();
    }
  };

  const handleStartRecord = async (lineIdx: number) => {
    setMicError(null);
    stopDemo();
    stopPlayback();

    if (recordingIdx === lineIdx) {
      finishRecording(lineIdx);
      return;
    }
    if (recordingIdx !== null) {
      cleanupHardware();
      setRecordingIdx(null);
    }

    if (!recorderSupported) {
      setMicError('当前浏览器不支持录音功能，请使用新版 Chrome、Edge 或 Safari。');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      // Setup Web Audio analyser for real-time waveform & loudness measurement
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
      }

      // Setup MediaRecorder
      chunksRef.current = [];
      const preferredMime =
        typeof MediaRecorder.isTypeSupported === 'function' &&
        MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : typeof MediaRecorder.isTypeSupported === 'function' &&
            MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : undefined;
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mediaRecorderRef.current = recorder;

      // Setup Web Speech Recognition (zh-CN) when available
      finalTranscriptRef.current = '';
      interimTranscriptRef.current = '';
      setLiveTranscript('');
      if (speechSupported) {
        const rec = createZhSpeechRecognition();
        if (rec) {
          rec.onresult = (event) => {
            let finalStr = '';
            let interimStr = '';
            for (let i = 0; i < event.results.length; i++) {
              const res = event.results[i];
              const text = res[0]?.transcript || '';
              if (res.isFinal) finalStr += text;
              else interimStr += text;
            }
            finalTranscriptRef.current = finalStr;
            interimTranscriptRef.current = interimStr;
            setLiveTranscript(`${finalStr}${interimStr}`);
          };
          rec.onerror = () => {
            // Keep recording gracefully even if ASR encounters a transient error
          };
          try {
            rec.start();
            recognitionRef.current = rec;
          } catch {
            recognitionRef.current = null;
          }
        }
      }

      // Begin recording & real-time waveform loop
      rmsSamplesRef.current = [];
      startTimeRef.current = Date.now();
      activeRecordingIdxRef.current = lineIdx;
      isStoppingRef.current = false;
      setRecordSeconds(0);
      setRecordingIdx(lineIdx);
      recorder.start(100);

      timerRef.current = window.setInterval(() => {
        setRecordSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 250);

      maxStopTimerRef.current = window.setTimeout(() => {
        if (activeRecordingIdxRef.current === lineIdx) {
          finishRecording(lineIdx);
        }
      }, MAX_RECORD_MS);

      const dataArray = new Uint8Array(128);
      const sampleLoop = () => {
        const analyser = analyserRef.current;
        if (!analyser || isStoppingRef.current) return;
        analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const centered = (dataArray[i] - 128) / 128;
          sumSq += centered * centered;
        }
        const rms = Math.sqrt(sumSq / dataArray.length);
        rmsSamplesRef.current.push(rms);
        const norm = Math.min(1, rms * 4.2);
        const now = performance.now() / 160;
        setWaveLevels([
          Math.max(0.14, Math.min(1, norm * (0.75 + 0.25 * Math.sin(now)))),
          Math.max(0.18, Math.min(1, norm * (0.9 + 0.1 * Math.cos(now + 1.1)))),
          Math.max(0.2, Math.min(1, norm * (1.0))),
          Math.max(0.18, Math.min(1, norm * (0.88 + 0.12 * Math.sin(now + 2.2)))),
          Math.max(0.14, Math.min(1, norm * (0.7 + 0.3 * Math.cos(now + 0.7)))),
        ]);
        rafRef.current = requestAnimationFrame(sampleLoop);
      };
      rafRef.current = requestAnimationFrame(sampleLoop);
    } catch (err) {
      cleanupHardware();
      setRecordingIdx(null);
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMicError('麦克风权限未开启，请在浏览器地址栏允许访问麦克风后重试。');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setMicError('未检测到可用的麦克风设备。');
      } else {
        setMicError('录音启动失败，请确认麦克风未被其他应用占用。');
      }
    }
  };

  const handlePlayback = (lineIdx: number) => {
    const rec = results[lineIdx];
    if (!rec?.audioUrl) return;
    stopDemo();
    if (playingBackIdx === lineIdx) {
      stopPlayback();
      return;
    }
    stopPlayback();
    const audio = new Audio(rec.audioUrl);
    playbackAudioRef.current = audio;
    setPlayingBackIdx(lineIdx);
    audio.onended = () => {
      setPlayingBackIdx((cur) => (cur === lineIdx ? null : cur));
      playbackAudioRef.current = null;
    };
    audio.onerror = () => {
      setPlayingBackIdx((cur) => (cur === lineIdx ? null : cur));
      playbackAudioRef.current = null;
    };
    audio.play().catch(() => {
      setPlayingBackIdx(null);
      playbackAudioRef.current = null;
    });
  };

  const handleResetAll = () => {
    stopDemo();
    stopPlayback();
    if (recordingIdx !== null) {
      cleanupHardware();
      setRecordingIdx(null);
    }
    objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    objectUrlsRef.current.clear();
    setResults({});
    setMicError(null);
    setLiveTranscript('');
  };

  const allScored = summary && summary.scoredLines === poem.lines.length;

  return (
    <article
      className={`duo-card p-6 sm:p-8 flex flex-col justify-between transition-colors ${
        allScored && summary.avgScore >= 85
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
                    summary.avgScore >= 90
                      ? 'bg-[#ECF8E0] text-[#2E7D00]'
                      : summary.avgScore >= 75
                      ? 'bg-[#EDF8FF] text-[#0B7BB8]'
                      : 'bg-[#FFF4E5] text-[#D97706]'
                  }`}
                >
                  均分 {summary.avgScore} 分
                </span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-medium text-[#667085]">
              <span>
                {poem.dynasty} · {poem.author}
              </span>
              {!speechSupported && (
                <span className="px-2 py-0.5 rounded-md bg-[#F3F6FA] text-[#667085] text-[11px]">
                  录音回放 + 节奏音量评估
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={recordingIdx !== null}
              onClick={handleDemoAll}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-40 ${
                demoLineIdx !== null
                  ? 'bg-[#1CB0F6] text-white'
                  : 'bg-[#EDF8FF] text-[#0B7BB8] hover:bg-[#DCF2FF]'
              }`}
            >
              {demoLineIdx !== null ? (
                <>
                  <Square className="w-3 h-3" />
                  停止示范
                </>
              ) : (
                <>
                  <Headphones className="w-3.5 h-3.5" />
                  逐句示范
                </>
              )}
            </button>
          </div>
        </div>

        {/* Inline mic permission / hardware error banner */}
        {micError && (
          <div className="mt-4 rounded-2xl bg-[#FFF5F5] px-4 py-3 flex items-start gap-2 text-xs font-semibold text-[#DC2626]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{micError}</span>
          </div>
        )}

        {/* Line-by-line带读 + recording rows */}
        <div className="mt-6 space-y-3.5">
          {poem.lines.map((line, idx) => {
            const isDemo = demoLineIdx === idx;
            const isRec = recordingIdx === idx;
            const isEval = evaluatingIdx === idx;
            const rec = results[idx];
            const isPlayingBack = playingBackIdx === idx;
            const nextIdx = idx + 1 < poem.lines.length ? idx + 1 : null;

            return (
              <div
                key={`${poem.id}:ra:${idx}`}
                className={`rounded-2xl px-4 py-3.5 space-y-2.5 transition-colors ${
                  isRec
                    ? 'bg-[#FFF5F5] ring-2 ring-[#FF4B4B]/40'
                    : isDemo
                    ? 'bg-[#EDF8FF] ring-2 ring-[#1CB0F6]/40'
                    : rec
                    ? rec.evaluation.overallScore >= 85
                      ? 'bg-[#F2FBE9]'
                      : 'bg-[#F7F9FB]'
                    : 'bg-[#F7F9FB]'
                }`}
              >
                {/* Poem line text + controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-mono font-bold text-[#8A94A6] tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <span className="poem-cn text-[18px] sm:text-[20px] text-[#1A222D]">
                      {line}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={recordingIdx !== null && !isRec}
                      onClick={() => handleDemoLine(idx)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-40 ${
                        isDemo
                          ? 'bg-[#1CB0F6] text-white'
                          : 'bg-white text-[#4B5565] hover:text-[#0B7BB8] hover:bg-[#EDF8FF]'
                      }`}
                    >
                      {isDemo ? (
                        <Square className="w-3 h-3" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      {isDemo ? '停止' : '听示范'}
                    </button>

                    <button
                      type="button"
                      disabled={isEval || (recordingIdx !== null && !isRec)}
                      onClick={() => handleStartRecord(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-50 ${
                        isRec
                          ? 'bg-[#FF4B4B] text-white'
                          : rec
                          ? 'bg-[#F0FBE5] text-[#2E7D00] hover:bg-[#DCF3C5]'
                          : 'bg-[#58CC02] text-white hover:bg-[#4DB802]'
                      }`}
                    >
                      {isRec ? (
                        <>
                          <Square className="w-3 h-3 fill-current" />
                          停止评分
                        </>
                      ) : isEval ? (
                        '评分中…'
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5" />
                          {rec ? '重读' : '跟读'}
                        </>
                      )}
                    </button>

                    {rec?.audioUrl && !isRec && (
                      <button
                        type="button"
                        onClick={() => handlePlayback(idx)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                          isPlayingBack
                            ? 'bg-[#0B7BB8] text-white'
                            : 'bg-white text-[#0B7BB8] hover:bg-[#EDF8FF]'
                        }`}
                      >
                        {isPlayingBack ? (
                          <Square className="w-3 h-3 fill-current" />
                        ) : (
                          <Play className="w-3 h-3 fill-current" />
                        )}
                        {isPlayingBack ? '停止' : '回放'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Live recording waveform & live ASR preview */}
                {isRec && (
                  <div className="rounded-xl bg-white px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="flex items-end gap-[3px] h-5 shrink-0" aria-hidden="true">
                        {waveLevels.map((lvl, bIdx) => (
                          <span
                            key={bIdx}
                            className="w-1 rounded-full bg-[#FF4B4B] transition-all duration-75"
                            style={{ height: `${Math.round(lvl * 100)}%` }}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-medium text-[#4B5565] truncate">
                        {liveTranscript ? `识别中：${liveTranscript}` : '请清晰朗读这一句…'}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-[#DC2626] tabular-nums shrink-0">
                      {recordSeconds}s
                    </span>
                  </div>
                )}

                {/* Scored result panel */}
                {rec && !isRec && (
                  <div className="rounded-xl bg-white px-3.5 py-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-base font-display font-bold tabular-nums ${
                            rec.evaluation.overallScore >= 90
                              ? 'text-[#2E7D00]'
                              : rec.evaluation.overallScore >= 75
                              ? 'text-[#0B7BB8]'
                              : rec.evaluation.hasVoice
                              ? 'text-[#D97706]'
                              : 'text-[#DC2626]'
                          }`}
                        >
                          {rec.evaluation.hasVoice ? `${rec.evaluation.overallScore} 分` : '未计分'}
                        </span>
                        <span className="inline-flex items-center gap-0.5" aria-label={`${rec.evaluation.stars} 星`}>
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`w-3.5 h-3.5 ${
                                n <= rec.evaluation.stars
                                  ? 'text-[#FFC800] fill-[#FFC800]'
                                  : 'text-[#DCE3EC] fill-[#DCE3EC]'
                              }`}
                            />
                          ))}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#F7F9FB] text-[11px] font-bold text-[#364152]">
                          {rec.evaluation.verdict}
                        </span>
                      </div>

                      {nextIdx !== null && (
                        <button
                          type="button"
                          onClick={() => handleDemoLine(nextIdx)}
                          className="text-[11px] font-bold text-[#0B7BB8] hover:underline"
                        >
                          听第 {nextIdx + 1} 句 →
                        </button>
                      )}
                    </div>

                    {/* Per-char pronunciation diff when speech recognition captured text */}
                    {rec.evaluation.cells.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1">
                        {rec.evaluation.cells.map((cell, cIdx) => {
                          if (cell.status === 'correct') {
                            return (
                              <span
                                key={cIdx}
                                className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1 rounded-md bg-[#ECF8E0] text-[#2E7D00] font-display text-sm font-bold"
                              >
                                {cell.char}
                              </span>
                            );
                          }
                          if (cell.status === 'homophone') {
                            return (
                              <span
                                key={cIdx}
                                className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1 rounded-md bg-[#EDF8FF] text-[#0B7BB8] font-display text-sm font-bold"
                                title={`近音识别为「${cell.typed}」`}
                              >
                                {cell.char}
                              </span>
                            );
                          }
                          if (cell.status === 'wrong') {
                            return (
                              <span
                                key={cIdx}
                                className="inline-flex items-center gap-0.5 px-1.5 h-6 rounded-md bg-[#FFF0F0] text-[#DC2626] text-[11px] font-bold"
                                title={`识别为「${cell.typed}」`}
                              >
                                <span className="line-through opacity-75">{cell.typed}</span>
                                <span className="text-[#2E7D00] font-display text-sm">{cell.char}</span>
                              </span>
                            );
                          }
                          if (cell.status === 'missing') {
                            return (
                              <span
                                key={cIdx}
                                className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1 rounded-md bg-[#FFF4E5] text-[#D97706] font-display text-sm font-bold"
                                title="未读到"
                              >
                                {cell.char}
                              </span>
                            );
                          }
                          return (
                            <span
                              key={cIdx}
                              className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1 rounded-md bg-[#F3F4F6] text-[#9CA3AF] text-[11px] line-through"
                              title="多读"
                            >
                              {cell.char}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Multi-dimension compact score strip */}
                    {rec.evaluation.hasVoice && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tabular-nums">
                        {rec.evaluation.accuracyScore !== null && (
                          <span className="px-2 py-0.5 rounded-md bg-[#ECF8E0] text-[#2E7D00]">
                            字音 {rec.evaluation.accuracyScore}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-[#EDF8FF] text-[#0B7BB8]">
                          流利 {rec.evaluation.fluencyScore}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#FFF4E5] text-[#B45309]">
                          饱满 {rec.evaluation.volumeScore}
                        </span>
                        <span className="text-[#8A94A6] font-medium">
                          {rec.evaluation.durationSec}s
                        </span>
                      </div>
                    )}

                    <p className="text-xs text-[#5B6778]">
                      {rec.evaluation.feedback}
                      {rec.evaluation.transcript ? (
                        <span className="ml-2 text-[#8A94A6]">
                          （识别：{rec.evaluation.transcript}）
                        </span>
                      ) : null}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Full poem summary banner */}
        {allScored && summary && (
          <div
            className={`mt-5 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${
              summary.avgScore >= 85
                ? 'bg-[#ECF8E0] text-[#2E7D00]'
                : 'bg-[#EDF8FF] text-[#0B7BB8]'
            }`}
          >
            <span className="tabular-nums">
              全诗跟读完成 · 平均 {summary.avgScore} 分
              {summary.avgScore >= 90 ? '，朗读非常动听！' : ''}
            </span>
            {summary.avgScore >= 85 && !mastered && (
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

      {/* Footer actions */}
      <div className="mt-5 flex items-center justify-between gap-2">
        {summary ? (
          <button
            type="button"
            onClick={handleResetAll}
            className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#5B6778] bg-[#F3F6FA] hover:text-[#1A222D] hover:bg-[#E7ECF3] inline-flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            清空重录
          </button>
        ) : (
          <span />
        )}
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
