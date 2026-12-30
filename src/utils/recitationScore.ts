import { stripPunctuation } from '../components/PoemPracticeCard';

export type ReciteCharStatus = 'correct' | 'homophone' | 'wrong' | 'missing' | 'extra';

export interface ReciteCharCell {
  char: string;
  status: ReciteCharStatus;
  typed?: string;
}

export interface RecitationEvaluation {
  hasVoice: boolean;
  speechRecognized: boolean;
  transcript: string;
  accuracyScore: number | null;
  fluencyScore: number;
  volumeScore: number;
  overallScore: number;
  stars: 0 | 1 | 2 | 3;
  verdict: string;
  feedback: string;
  cells: ReciteCharCell[];
  durationSec: number;
}

export interface PoemReadSummary {
  avgScore: number;
  scoredLines: number;
  totalLines: number;
}

/**
 * 常见古诗同音/近音容错表：浏览器语音识别在古诗语境下容易转写成现代常见字。
 * 命中容错字按近音正确处理（计 0.9 权重），避免学生读对了却被误判错字。
 */
const POEM_HOMOPHONES: Record<string, string[]> = {
  和: ['合', '禾', '河', '荷'],
  潭: ['谈', '坛', '弹'],
  磨: ['魔', '摩', '末', '莫'],
  螺: ['罗', '箩', '萝'],
  望: ['忘', '旺'],
  径: ['静', '镜', '竞', '净', '经'],
  斜: ['霞', '峡', '侠', '鞋', '邪'],
  生: ['升', '声', '深'],
  坐: ['座', '作', '做'],
  霜: ['双'],
  萧: ['小', '消', '潇', '箫', '宵'],
  梧: ['无', '吴', '五'],
  挑: ['跳', '调'],
  促: ['醋', '簇', '粗'],
  织: ['知', '之', '支', '只', '枝'],
  篱: ['离', '梨', '厘', '狸'],
  落: ['洛', '络', '乐'],
  见: ['现', '舰', '建', '件'],
  渔: ['鱼', '于', '余', '娱'],
  孤: ['姑', '估', '鼓'],
  萤: ['莹', '营', '盈', '迎', '影'],
  簇: ['醋', '促', '粗'],
  振: ['震', '镇', '阵', '真'],
  樾: ['月', '越', '岳', '阅'],
  欲: ['遇', '雨', '育', '预', '玉'],
  鸣: ['明', '名', '铭'],
  蝉: ['缠', '禅', '谗'],
  辞: ['词', '慈', '瓷'],
  帝: ['地', '弟', '第'],
  陵: ['零', '灵', '铃', '林'],
  还: ['环', '欢', '唤'],
  猿: ['圆', '原', '元', '园', '员'],
  啼: ['提', '题', '体'],
  舟: ['周', '洲', '州'],
  柴: ['寨', '财', '材'],
  闻: ['文', '纹', '蚊'],
  返: ['反', '范'],
  景: ['影', '井', '静', '境'],
  苔: ['台', '胎', '抬'],
  楚: ['处', '储', '出'],
  帆: ['翻', '凡', '烦'],
  潋: ['练', '链', '恋', '脸'],
  滟: ['艳', '焰', '厌', '演'],
  蒙: ['濛', '萌', '梦', '盟'],
  亦: ['意', '易', '议', '益', '一'],
  宜: ['移', '仪', '疑', '夷'],
  妆: ['装', '庄'],
  抹: ['末', '漠', '墨', '莫'],
  罗: ['螺', '萝', '逻'],
  裁: ['才', '材', '财', '采'],
  芙: ['扶', '福', '符', '浮'],
  蓉: ['容', '荣', '溶', '融'],
  始: ['使', '史', '驶', '时'],
};

function isHomophoneMatch(expectedChar: string, spokenChar: string): boolean {
  if (expectedChar === spokenChar) return true;
  const listA = POEM_HOMOPHONES[expectedChar];
  if (listA && listA.includes(spokenChar)) return true;
  const listB = POEM_HOMOPHONES[spokenChar];
  if (listB && listB.includes(expectedChar)) return true;
  return false;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as Record<string, unknown>;
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

export function isMediaRecorderSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
  );
}

export interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      length: number;
      [altIndex: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function createZhSpeechRecognition(): BrowserSpeechRecognition | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = 'zh-CN';
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 2;
  return recognition;
}

export function alignPoemSpeech(
  expected: string,
  transcript: string
): { cells: ReciteCharCell[]; weightedCorrect: number; extraCount: number; missedChars: string[] } {
  const exp = stripPunctuation(expected);
  const act = stripPunctuation(transcript);
  const m = exp.length;
  const n = act.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (exp[i] === act[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else if (isHomophoneMatch(exp[i], act[j])) {
        dp[i][j] = 0.92 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const raw: ReciteCharCell[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (exp[i] === act[j]) {
      raw.push({ char: exp[i], status: 'correct' });
      i++;
      j++;
    } else if (
      isHomophoneMatch(exp[i], act[j]) &&
      dp[i][j] >= Math.max(dp[i + 1][j], dp[i][j + 1]) - 0.01
    ) {
      raw.push({ char: exp[i], status: 'homophone', typed: act[j] });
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

  const cells: ReciteCharCell[] = [];
  for (let k = 0; k < raw.length; k++) {
    const cur = raw[k];
    const next = raw[k + 1];
    if (cur.status === 'missing' && next && next.status === 'extra') {
      if (isHomophoneMatch(cur.char, next.char)) {
        cells.push({ char: cur.char, status: 'homophone', typed: next.char });
      } else {
        cells.push({ char: cur.char, status: 'wrong', typed: next.char });
      }
      k++;
    } else if (cur.status === 'extra' && next && next.status === 'missing') {
      if (isHomophoneMatch(next.char, cur.char)) {
        cells.push({ char: next.char, status: 'homophone', typed: cur.char });
      } else {
        cells.push({ char: next.char, status: 'wrong', typed: cur.char });
      }
      k++;
    } else {
      cells.push(cur);
    }
  }

  let weightedCorrect = 0;
  let extraCount = 0;
  const missedChars: string[] = [];
  for (const cell of cells) {
    if (cell.status === 'correct') weightedCorrect += 1;
    else if (cell.status === 'homophone') weightedCorrect += 0.92;
    else if (cell.status === 'extra') extraCount += 1;
    else missedChars.push(cell.char);
  }

  return { cells, weightedCorrect, extraCount, missedChars };
}

export interface EvaluateRecitationInput {
  expected: string;
  transcript: string;
  speechSupported: boolean;
  durationMs: number;
  activeRatio: number; // 0..1 portion of frames with audible speech
  avgRms: number;      // 0..1 average mic RMS
  peakRms: number;     // 0..1 peak mic RMS
  speechRate: number;  // 0.7 | 0.85 | 1.0
}

export function evaluateRecitation(input: EvaluateRecitationInput): RecitationEvaluation {
  const {
    expected,
    transcript,
    speechSupported,
    durationMs,
    activeRatio,
    avgRms,
    peakRms,
    speechRate,
  } = input;

  const cleanExpected = stripPunctuation(expected);
  const cleanTranscript = stripPunctuation(transcript);
  const charCount = Math.max(1, cleanExpected.length);
  const durationSec = Number((durationMs / 1000).toFixed(1));

  // Detect silent / empty recording honestly
  const hasVoice = (peakRms >= 0.032 && activeRatio >= 0.06) || cleanTranscript.length > 0;
  if (!hasVoice) {
    return {
      hasVoice: false,
      speechRecognized: false,
      transcript: '',
      accuracyScore: speechSupported ? 0 : null,
      fluencyScore: 0,
      volumeScore: 0,
      overallScore: 0,
      stars: 0,
      verdict: '未检测到语音',
      feedback: '请靠近麦克风，大声清晰地再读一遍。',
      cells: [],
      durationSec,
    };
  }

  // 1) Volume & projection score (rewards clear, steady, comfortable voice 0.07..0.28 RMS)
  let volumeScore = 70;
  if (avgRms < 0.025) volumeScore = Math.round(45 + (avgRms / 0.025) * 20);
  else if (avgRms < 0.065) volumeScore = Math.round(65 + ((avgRms - 0.025) / 0.04) * 25);
  else if (avgRms <= 0.32) volumeScore = Math.round(90 + Math.min(10, activeRatio * 12));
  else volumeScore = 88; // Slight clipping penalty
  volumeScore = Math.max(30, Math.min(100, volumeScore));

  // 2) Fluency / rhythm score (ideal Mandarin poem cadence ~0.40s/char scaled by speechRate)
  const idealMs = (charCount * 420) / Math.max(0.7, speechRate);
  const ratio = durationMs / idealMs;
  let paceScore = 92;
  let paceTip = '';
  if (ratio < 0.55) {
    paceScore = Math.max(48, Math.round(52 + (ratio / 0.55) * 32));
    paceTip = '语速稍快，放慢更有韵味';
  } else if (ratio > 2.2) {
    paceScore = Math.max(55, Math.round(88 - (ratio - 2.2) * 16));
    paceTip = '停顿偏多，试着连贯读出来';
  } else if (ratio >= 0.72 && ratio <= 1.55) {
    paceScore = 96;
  } else {
    paceScore = 86;
  }
  const continuityBonus = Math.min(100, Math.round(activeRatio * 115));
  const fluencyScore = Math.max(40, Math.min(100, Math.round(paceScore * 0.7 + continuityBonus * 0.3)));

  // 3) Accuracy score (from real zh-CN SpeechRecognition when available)
  const speechRecognized = speechSupported && cleanTranscript.length > 0;
  let accuracyScore: number | null = null;
  let cells: ReciteCharCell[] = [];
  let missedChars: string[] = [];

  if (speechRecognized) {
    const aligned = alignPoemSpeech(cleanExpected, cleanTranscript);
    cells = aligned.cells;
    missedChars = aligned.missedChars;
    const denom = charCount + Math.min(2, aligned.extraCount) * 0.5;
    accuracyScore = Math.max(0, Math.min(100, Math.round((aligned.weightedCorrect / denom) * 100)));
  }

  // Overall weighted score
  const overallScore =
    accuracyScore !== null
      ? Math.round(accuracyScore * 0.65 + fluencyScore * 0.2 + volumeScore * 0.15)
      : Math.round(fluencyScore * 0.6 + volumeScore * 0.4);

  let stars: 0 | 1 | 2 | 3 = 1;
  let verdict = '再试一遍';
  if (overallScore >= 90) {
    stars = 3;
    verdict = '字正腔圆';
  } else if (overallScore >= 75) {
    stars = 2;
    verdict = '朗读不错';
  } else if (overallScore >= 55) {
    stars = 1;
    verdict = '继续加油';
  } else {
    stars = 0;
    verdict = '再读一遍';
  }

  let feedback = '';
  if (speechRecognized && missedChars.length > 0) {
    feedback = `重点练读「${missedChars.slice(0, 3).join('」「')}」`;
  } else if (volumeScore < 72) {
    feedback = '声音可以再洪亮一点哦';
  } else if (paceTip) {
    feedback = paceTip;
  } else if (speechRecognized) {
    feedback = '发音清晰、停顿自然！';
  } else if (!speechSupported) {
    feedback = '已检测节奏与音量，支持回放对比';
  } else {
    feedback = '未识别到清晰文字，请再读一遍';
  }

  return {
    hasVoice: true,
    speechRecognized,
    transcript: cleanTranscript,
    accuracyScore,
    fluencyScore,
    volumeScore,
    overallScore,
    stars,
    verdict,
    feedback,
    cells,
    durationSec,
  };
}
