import { UserProgress } from '../types';
import { getFreshDaily, getStudyDayStreak } from '../utils/storage';

export interface ScholarItem {
  id: string;
  name: string;
  group: '文房四宝' | '书房雅玩' | '清供陈设';
  conditionText: string;
  story: string;
  check: (p: UserProgress) => boolean;
}

export const SCHOLAR_ITEMS: ScholarItem[] = [
  {
    id: 'studio:brush',
    name: '湖州狼毫笔',
    group: '文房四宝',
    conditionText: '完成第 1 次学习打卡或答题即赠',
    story: '湖笔产自浙江湖州，讲究“尖、齐、圆、健”，是古代小朋友开蒙写字的好伙伴。',
    check: (p) => p.totalAnswered >= 1 || p.masteredStudyIds.length >= 1,
  },
  {
    id: 'studio:ink',
    name: '徽州松烟墨',
    group: '文房四宝',
    conditionText: '累计获得 120 积分',
    story: '徽墨色泽黑润、历久不褪，研墨时还会散发出淡淡松香。',
    check: (p) => p.xp >= 120,
  },
  {
    id: 'studio:paper',
    name: '宣城玉版纸',
    group: '文房四宝',
    conditionText: '背熟 3 篇古诗、名言或课文片段',
    story: '宣纸绵韧细腻，素有“纸寿千年”的美称，最适合抄写古诗。',
    check: (p) => p.masteredStudyIds.length >= 3,
  },
  {
    id: 'studio:inkstone',
    name: '端溪青花砚',
    group: '文房四宝',
    conditionText: '累计答对 20 道题目',
    story: '端砚石质细腻温润，发墨不伤笔毫，被誉为中国四大名砚之首。',
    check: (p) => p.totalCorrect >= 20,
  },
  {
    id: 'studio:seal',
    name: '朱砂小闲章',
    group: '书房雅玩',
    conditionText: '最高连续答对达到 8 题',
    story: '古人写完好诗好字，喜欢在落款处盖上一枚朱红小印章，留作纪念。',
    check: (p) => p.bestStreak >= 8,
  },
  {
    id: 'studio:scroll',
    name: '洞庭秋月卷',
    group: '书房雅玩',
    conditionText: '古诗文与课文片段累计答对 15 题',
    story: '画卷描绘“湖光秋月两相和，白银盘里一青螺”的清朗秋色。',
    check: (p) => (p.categoryCorrectCounts.poetry || 0) + (p.categoryCorrectCounts.excerpts || 0) >= 15,
  },
  {
    id: 'studio:bamboo',
    name: '窗前墨竹',
    group: '清供陈设',
    conditionText: '连续学习打卡 2 天，或完成今日全部小目标',
    story: '竹子虚心有节、四季常青，提醒我们学习像青竹一样节节拔高。',
    check: (p) => {
      const d = getFreshDaily(p.daily);
      const allDaily = d.studyDone >= 1 && d.reviewDone >= 1 && d.practiceDone >= 5 && d.consolidateDone >= 1;
      return getStudyDayStreak(p.studyDates) >= 2 || allDaily;
    },
  },
  {
    id: 'studio:lantern',
    name: '竹骨宫灯',
    group: '清供陈设',
    conditionText: '多音字与形近字累计答对 20 题',
    story: '暖黄的书房宫灯照亮案头，陪你练就一双辨音辨字的火眼金睛。',
    check: (p) => (p.categoryCorrectCounts.polyphonic || 0) + (p.categoryCorrectCounts.lookalike || 0) >= 20,
  },
  {
    id: 'studio:bookshelf',
    name: '楠木藏书架',
    group: '清供陈设',
    conditionText: '看拼音写词语累计答对 12 题',
    story: '摆满《安徒生童话》《稻草人》《格林童话》和古诗选集的小书架。',
    check: (p) => (p.categoryCorrectCounts.spelling || 0) >= 12,
  },
  {
    id: 'studio:orchid',
    name: '青瓷春兰',
    group: '清供陈设',
    conditionText: '句子标点与阅读口语累计答对 15 题',
    story: '兰花清雅不张扬，正如落落大方的礼貌沟通与工整通顺的好句子。',
    check: (p) => (p.categoryCorrectCounts.sentences || 0) + (p.categoryCorrectCounts.reading || 0) >= 15,
  },
  {
    id: 'studio:incense',
    name: '博山铜香炉',
    group: '书房雅玩',
    conditionText: '完成 1 次期末模拟测试',
    story: '炉盖如层峦叠嶂，沉心静气时最能发挥出自己的真实水平。',
    check: (p) => p.examHistory.length >= 1,
  },
  {
    id: 'studio:guqin',
    name: '蕉叶古琴',
    group: '书房雅玩',
    conditionText: '模拟测试考到 90 分及以上，或累计 1000 积分',
    story: '书房镇馆之宝！听风声水声皆是乐曲，愿你如抚琴般从容应对期末考。',
    check: (p) => p.xp >= 1000 || p.examHistory.some((e) => e.score >= 90),
  },
];

export function getUnlockedStudioIds(progress: UserProgress): string[] {
  return SCHOLAR_ITEMS.filter((item) => item.check(progress)).map((item) => item.id);
}
