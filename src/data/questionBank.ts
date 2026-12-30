import {
  CHARACTER_TRAITS,
  FAIRY_TALES,
  LESSON_FEATURES,
  POEMS,
  PROVERBS,
} from './poemsAndTexts';
import {
  HIGH_FREQ_WORDS,
  IDIOM_CATEGORIES,
  LOOKALIKE_GROUPS,
  POLYPHONIC_CHARS,
  SEASON_WORDS,
  SPECIAL_PATTERNS,
  SPELLING_WORDS,
} from './charactersAndWords';
import { FOUR_CHAR_SENTENCES } from './studyGuides';
import { KnowledgeCategory, QuestionItem } from '../types';

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildPoetryQuestions(): QuestionItem[] {
  const questions: QuestionItem[] = [];

  // All 10 poems × 4 lines = 40 cloze questions
  for (const poem of POEMS) {
    poem.lines.forEach((line, idx) => {
      const kw = poem.keywordsToMask[idx];
      if (!kw || !line.includes(kw)) return;
      const masked = line.replace(kw, '____');
      const distractors = shuffle(
        POEMS.flatMap((p) => p.keywordsToMask).filter((k) => k !== kw && k.length === kw.length)
      ).slice(0, 3);
      if (distractors.length < 3) return;
      questions.push({
        id: `q:poem:${poem.id}:${idx}`,
        category: 'poetry',
        type: 'choice',
        prompt: `补全《${poem.title}》中的诗句：`,
        context: masked,
        subLabel: `${poem.dynasty} · ${poem.author}`,
        options: shuffle([kw, ...distractors]),
        answer: kw,
        explanation: `原句：“${line}”出自${poem.dynasty}代${poem.author}《${poem.title}》。`,
      });
    });

    // Author / dynasty check for every poem
    const otherAuthors = shuffle(
      POEMS.map((p) => `${p.dynasty} · ${p.author}`).filter((a) => a !== `${poem.dynasty} · ${poem.author}`)
    ).filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 3);
    questions.push({
      id: `q:poem_author:${poem.id}`,
      category: 'poetry',
      type: 'choice',
      prompt: `古诗《${poem.title}》的作者和朝代是？`,
      options: shuffle([`${poem.dynasty} · ${poem.author}`, ...otherAuthors]),
      answer: `${poem.dynasty} · ${poem.author}`,
      explanation: `《${poem.title}》是${poem.dynasty}代诗人${poem.author}的作品。`,
    });
  }

  // All 10 proverbs (cloze + theme classification)
  for (const pv of PROVERBS) {
    questions.push({
      id: `q:proverb:${pv.id}`,
      category: 'poetry',
      type: 'choice',
      prompt: `补全日积月累（${pv.theme}）：`,
      context: pv.clozePrompt,
      subLabel: pv.source,
      options: shuffle(pv.clozeOptions),
      answer: pv.clozeAnswer,
      explanation: `完整句子：“${pv.text}”${pv.meaning ? `（${pv.meaning}）` : ''}`,
    });
  }

  questions.push(
    {
      id: 'q:pv_theme:1',
      category: 'poetry',
      type: 'choice',
      prompt: '“三个臭皮匠，顶个诸葛亮。”属于哪个主题的日积月累？',
      options: shuffle(['团结', '待人友善', '意志', '珍惜时间']),
      answer: '团结',
      explanation: '这句强调集体智慧的重要性，属于“团结”主题。',
    },
    {
      id: 'q:pv_theme:2',
      category: 'poetry',
      type: 'choice',
      prompt: '“与人善言，暖于布帛；伤人以言，深于矛戟。”属于哪个主题？',
      options: shuffle(['待人友善', '团结', '意志', '热爱自然']),
      answer: '待人友善',
      explanation: '出自《荀子》，提醒我们用善意温暖的话对待他人，属于“待人友善”主题。',
    },
    {
      id: 'q:pv_theme:3',
      category: 'poetry',
      type: 'choice',
      prompt: '“锲而舍之，朽木不折；锲而不舍，金石可镂。”强调什么？',
      options: shuffle(['坚持不懈的意志', '团结合作', '热爱学习', '待人礼貌']),
      answer: '坚持不懈的意志',
      explanation: '出自《荀子》，属于“意志”主题：一直坚持不放弃，连金属和石头都能刻出花纹。',
    },
    // All 7 annotations of 《司马光》
    {
      id: 'q:sima:ting',
      category: 'poetry',
      type: 'choice',
      prompt: '《司马光》中“群儿戏于庭”的“庭”是什么意思？',
      context: '群儿戏于庭，一儿登瓮，足跌没水中。',
      options: shuffle(['庭院', '大厅', '教室', '操场']),
      answer: '庭院',
      explanation: '“庭”是指“庭院”。',
    },
    {
      id: 'q:sima:weng',
      category: 'poetry',
      type: 'choice',
      prompt: '《司马光》中“一儿登瓮”的“瓮”是指什么？',
      context: '一儿登瓮，足跌没水中。',
      options: shuffle(['口小肚大的陶器', '木头水桶', '石凳子', '大水池']),
      answer: '口小肚大的陶器',
      explanation: '“瓮”是口小肚大的陶器。',
    },
    {
      id: 'q:sima:1',
      category: 'poetry',
      type: 'choice',
      prompt: '《司马光》中“众皆弃去”的“皆”是什么意思？',
      context: '众皆弃去，光持石击瓮破之。',
      options: shuffle(['全，都', '离开', '一起', '害怕']),
      answer: '全，都',
      explanation: '“皆”是“全，都”的意思；“去”是“离开”的意思。',
    },
    {
      id: 'q:sima:2',
      category: 'poetry',
      type: 'choice',
      prompt: '《司马光》中“众皆弃去”的“去”是什么意思？',
      context: '群儿戏于庭，一儿登瓮，足跌没水中。众皆弃去。',
      options: shuffle(['离开', '前去帮忙', '扔掉', '跑来']),
      answer: '离开',
      explanation: '文言文中“去”常表示“离开”。',
    },
    {
      id: 'q:sima:guang',
      category: 'poetry',
      type: 'choice',
      prompt: '《司马光》中“光持石击瓮破之”的“光”指谁？',
      context: '光持石击瓮破之，水迸，儿得活。',
      options: shuffle(['司马光', '阳光', '落水的小孩', '光明']),
      answer: '司马光',
      explanation: '“光”指司马光。',
    },
    {
      id: 'q:sima:3',
      category: 'poetry',
      type: 'choice',
      prompt: '《司马光》中“光持石击瓮破之”的“之”指什么？',
      context: '光持石击瓮破之，水迸，儿得活。',
      options: shuffle(['瓮', '石头', '那个孩子', '水']),
      answer: '瓮',
      explanation: '“之”在这里是代词“它”，指前面提到的“瓮”。',
    },
    {
      id: 'q:sima:4',
      category: 'poetry',
      type: 'choice',
      prompt: '《司马光》中“水迸，儿得活”的“迸”是什么意思？',
      context: '光持石击瓮破之，水迸，儿得活。',
      options: shuffle(['涌出，喷出', '流进', '退去', '干枯']),
      answer: '涌出，喷出',
      explanation: '“迸”指水从破开的瓮中涌出、喷出。',
    },
    // All poem annotations & rhetoric from Page 1
    {
      id: 'q:poem_note:1',
      category: 'poetry',
      type: 'choice',
      prompt: '《山行》中“停车坐爱枫林晚”的“坐”是什么意思？',
      context: '停车坐爱枫林晚，霜叶红于二月花。',
      options: shuffle(['因为', '坐下', '座位', '坐在车里']),
      answer: '因为',
      explanation: '“坐”在这里是“因为”的意思，诗人因为喜爱晚秋的枫林而停下车来。',
    },
    {
      id: 'q:poem_note:hanshan',
      category: 'poetry',
      type: 'choice',
      prompt: '《山行》中“远上寒山石径斜”的“寒山”和“斜”分别是什么意思？',
      options: shuffle([
        '深秋时节的山；曲折向前延伸',
        '下雪的山；歪倒下来',
        '春天的山；直直向上',
        '荒凉的山；宽阔平坦',
      ]),
      answer: '深秋时节的山；曲折向前延伸',
      explanation: '“寒山”指深秋时节的山；“斜”指曲折向前延伸；“生”是产生、生出；“红于”是比……红。',
    },
    {
      id: 'q:poem_note:sheng',
      category: 'poetry',
      type: 'choice',
      prompt: '《山行》中“白云生处有人家”的“生”是什么意思？',
      options: shuffle(['产生，生出', '生活', '生长', '生命']),
      answer: '产生，生出',
      explanation: '“生”在这里是“产生，生出”的意思。',
    },
    {
      id: 'q:poem_note:2',
      category: 'poetry',
      type: 'choice',
      prompt: '《望洞庭》中“湖光秋月两相和”的“和”是什么意思？',
      context: '湖光秋月两相和，潭面无风镜未磨。',
      options: shuffle(['协调，和谐', '和蔼', '暖和', '和平']),
      answer: '协调，和谐',
      explanation: '“和”是“协调，和谐”的意思。',
    },
    {
      id: 'q:poem_note:dongting_metaphor',
      category: 'poetry',
      type: 'choice',
      prompt: '《望洞庭》中“白银盘里一青螺”把什么比作了“白银盘”和“青螺”？',
      options: shuffle([
        '把月光下的洞庭湖比作白银盘，把君山比作青螺',
        '把天空比作白银盘，把白云比作青螺',
        '把月亮比作白银盘，把星星比作青螺',
        '把太阳比作白银盘，把小船比作青螺',
      ]),
      answer: '把月光下的洞庭湖比作白银盘，把君山比作青螺',
      explanation: '全诗两处比喻：①湖面→未经打磨的镜子；②月光下的洞庭湖→白银盘，湖中君山→青螺。',
    },
    {
      id: 'q:poem_note:3',
      category: 'poetry',
      type: 'choice',
      prompt: '《舟夜书所见》中“月黑见渔灯”的“见”应读作什么？',
      context: '月黑见渔灯，孤光一点萤。',
      options: shuffle(['xiàn（显现）', 'jiàn（看见）', 'xìn（信服）', 'jiān（中间）']),
      answer: 'xiàn（显现）',
      explanation: '此处“见”同“现”，读 xiàn，意思是“显现”。',
    },
    {
      id: 'q:poem_note:4',
      category: 'poetry',
      type: 'choice',
      prompt: '《夜书所见》中“知有儿童挑促织”的“知”和“挑促织”分别是什么意思？',
      context: '知有儿童挑促织，夜深篱落一灯明。',
      options: shuffle(['猜想；拨弄蟋蟀', '知道；挑选织布', '看见；捕捉萤火虫', '听说；打招呼']),
      answer: '猜想；拨弄蟋蟀',
      explanation: '“知”是猜想；“挑促织”是拨弄蟋蟀；“篱落”是篱笆。前两句写诗人客居他乡的凄凉心境。',
    },
    {
      id: 'q:poem_note:yeshu_mood',
      category: 'poetry',
      type: 'choice',
      prompt: '《夜书所见》前两句“萧萧梧叶送寒声，江上秋风动客情”表达了诗人怎样的心境？',
      options: shuffle(['客居他乡的凄凉心境', '游山玩水的喜悦', '胜利归来的豪迈', '春天郊游的轻松']),
      answer: '客居他乡的凄凉心境',
      explanation: '前两句写了诗人客居他乡的凄凉心境。',
    },
    {
      id: 'q:poem_note:suojian',
      category: 'poetry',
      type: 'choice',
      prompt: '《所见》中“意欲捕鸣蝉”的“欲”是什么意思？',
      context: '牧童骑黄牛，歌声振林樾。意欲捕鸣蝉，忽然闭口立。',
      options: shuffle(['想要', '准备好了', '害怕', '已经']),
      answer: '想要',
      explanation: '“欲”是“想要”的意思；前两句写牧童边行边歌，心情愉快。',
    },
    {
      id: 'q:poem_note:5',
      category: 'poetry',
      type: 'choice',
      prompt: '《早发白帝城》中哪一句写出了船行速度非常快？',
      options: shuffle(['千里江陵一日还', '朝辞白帝彩云间', '两岸猿声啼不住', '孤帆一片日边来']),
      answer: '千里江陵一日还',
      explanation: '上千里的路程一天就能返回，写出船行很快。',
    },
    {
      id: 'q:poem_note:tianmen',
      category: 'poetry',
      type: 'choice',
      prompt: '《望天门山》前两句“天门中断楚江开，碧水东流至此回”写出了什么？',
      options: shuffle(['水流湍急', '湖水风平浪静', '秋风习习', '雪花纷飞']),
      answer: '水流湍急',
      explanation: '前两句写出长江水流湍急；后两句写出天门山隔江相对而立。',
    },
    {
      id: 'q:poem_note:6',
      category: 'poetry',
      type: 'choice',
      prompt: '《饮湖上初晴后雨》运用了什么修辞手法来赞美西湖？',
      context: '欲把西湖比西子，淡妆浓抹总相宜。',
      options: shuffle(['比喻', '排比', '拟人', '反问']),
      answer: '比喻',
      explanation: '诗人把西湖比作西子（西施），无论晴雨淡妆浓抹都很美。',
    },
    {
      id: 'q:poem_note:hongyu',
      category: 'poetry',
      type: 'choice',
      prompt: '《山行》中“霜叶红于二月花”的“红于”是什么意思？',
      options: shuffle(['比……红', '红遍了', '像……一样红', '在……变红']),
      answer: '比……红',
      explanation: '“红于”意思是“比……红”，经霜的枫叶比二月春花还要红。',
    },
    {
      id: 'q:poem_note:liluo',
      category: 'poetry',
      type: 'choice',
      prompt: '《夜书所见》中“夜深篱落一灯明”的“篱落”是指什么？',
      options: shuffle(['篱笆', '院子', '角落', '树林']),
      answer: '篱笆',
      explanation: '“篱落”指篱笆。',
    },
    {
      id: 'q:poem_note:luzhai',
      category: 'poetry',
      type: 'choice',
      prompt: '《鹿柴》中“但闻人语响”的“但闻”是什么意思？',
      context: '空山不见人，但闻人语响。',
      options: shuffle(['只听见', '但是闻到', '听到香味', '听不见']),
      answer: '只听见',
      explanation: '“但闻”是“只听见”的意思；“返景”指傍晚的阳光照回深林。',
    },
    {
      id: 'q:poem_note:cailian',
      category: 'poetry',
      type: 'choice',
      prompt: '《采莲曲》中“闻歌始觉有人来”的“始觉”是什么意思？',
      context: '乱入池中看不见，闻歌始觉有人来。',
      options: shuffle(['才知道', '始终觉得', '开始唱歌', '忽然醒来']),
      answer: '才知道',
      explanation: '“始觉”意思是“才知道”；“一色裁”指荷叶和罗裙好像是用同一种颜色的布料裁剪出来的。',
    }
  );

  return questions;
}

function buildExcerptQuestions(): QuestionItem[] {
  return [
    {
      id: 'q:exc:1',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《秋天的雨》必默片段：',
      context: '秋天的雨，有一盒____的颜料。',
      subLabel: '《秋天的雨》',
      options: shuffle(['五彩缤纷', '五光十色', '绚丽多姿', '色彩斑斓']),
      answer: '五彩缤纷',
      explanation: '原文：“秋天的雨，有一盒五彩缤纷的颜料。”',
    },
    {
      id: 'q:exc:2',
      category: 'excerpts',
      type: 'choice',
      prompt: '《秋天的雨》中把“黄黄的银杏叶”比作什么？',
      context: '你看，它把黄色给了银杏树，黄黄的叶子像____，扇哪扇哪，扇走了夏天的炎热。',
      subLabel: '《秋天的雨》',
      options: shuffle(['一把把小扇子', '一枚枚邮票', '金色的海洋', '一个个红灯笼']),
      answer: '一把把小扇子',
      explanation: '黄黄的银杏叶像一把把小扇子，扇走了夏天的炎热。',
    },
    {
      id: 'q:exc:3',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《秋天的雨》必默片段：',
      context: '它把红色给了枫树，红红的枫叶像____，飘哇飘哇，邮来了秋天的凉爽。',
      subLabel: '《秋天的雨》',
      options: shuffle(['一枚枚邮票', '一把把小扇子', '一颗颗红枣', '一朵朵红云']),
      answer: '一枚枚邮票',
      explanation: '红红的枫叶像一枚枚邮票，飘哇飘哇，邮来了秋天的凉爽。',
    },
    {
      id: 'q:exc:4',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《秋天的雨》必默片段：',
      context: '金黄色是给田野的，看，田野像____。',
      subLabel: '《秋天的雨》',
      options: shuffle(['金色的海洋', '金色的地毯', '黄黄的小扇子', '丰收的图画']),
      answer: '金色的海洋',
      explanation: '原文：“金黄色是给田野的，看，田野像金色的海洋。”',
    },
    {
      id: 'q:exc:5',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《秋天的雨》必默片段：',
      context: '橙红色是给果树的，橘子、柿子____，争着要人们去摘呢！',
      subLabel: '《秋天的雨》',
      options: shuffle(['你挤我碰', '频频点头', '成群结队', '不慌不忙']),
      answer: '你挤我碰',
      explanation: '原文：“橙红色是给果树的，橘子、柿子你挤我碰，争着要人们去摘呢！”',
    },
    {
      id: 'q:exc:6',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《秋天的雨》必默片段：',
      context: '美丽的菊花在秋雨里____。',
      subLabel: '《秋天的雨》',
      options: shuffle(['频频点头', '你挤我碰', '尽情欢笑', '摇摇晃晃']),
      answer: '频频点头',
      explanation: '原文：“菊花仙子得到的颜色就更多了，紫红的、淡黄的、雪白的……美丽的菊花在秋雨里频频点头。”',
    },
    {
      id: 'q:exc:7',
      category: 'excerpts',
      type: 'choice',
      prompt: '《大自然的声音》中，风是大自然的音乐家，他会在森林里演奏他的____。',
      subLabel: '《大自然的声音》',
      options: shuffle(['手风琴', '打击乐器', '小提琴', '钢琴']),
      answer: '手风琴',
      explanation: '风演奏的是手风琴；水喜欢玩打击乐器。',
    },
    {
      id: 'q:exc:8',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《大自然的声音》描写微风的句子：',
      context: '当微风拂过，那声音轻轻柔柔的，好像____，让人感受到大自然的温柔。',
      subLabel: '《大自然的声音》',
      options: shuffle(['呢喃细语', '波澜壮阔', '汹涌澎湃', '滴滴答答']),
      answer: '呢喃细语',
      explanation: '微风拂过：轻轻柔柔、呢喃细语、温柔；狂风吹起：雄伟的乐曲、充满力量、威力。',
    },
    {
      id: 'q:exc:9',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《大自然的声音》描写狂风的句子：',
      context: '当狂风吹起，整座森林都激动起来，合奏出一首____的乐曲，那声音充满力量，令人感受到大自然的威力。',
      subLabel: '《大自然的声音》',
      options: shuffle(['雄伟', '轻柔', '欢快', '安静']),
      answer: '雄伟',
      explanation: '原文：“合奏出一首雄伟的乐曲，那声音充满力量，令人感受到大自然的威力。”',
    },
    {
      id: 'q:exc:10',
      category: 'excerpts',
      type: 'choice',
      prompt: '《大自然的声音》中，水也是大自然的音乐家，下雨的时候他喜欢玩____。',
      subLabel: '《大自然的声音》',
      options: shuffle(['打击乐器', '手风琴', '长笛', '二胡']),
      answer: '打击乐器',
      explanation: '原文：“下雨的时候，他喜欢玩打击乐器。小雨滴敲敲打打，一场热闹的音乐会便开始了。”',
    },
    {
      id: 'q:exc:11',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《大自然的声音》小雨滴汇聚的句子：',
      context: '小溪____，流向河流；河流____，流向大海；大海哗哗，汹涌澎湃。',
      subLabel: '《大自然的声音》',
      options: shuffle(['淙淙；潺潺', '潺潺；淙淙', '叮咚；嘀嗒', '哗哗；轰轰']),
      answer: '淙淙；潺潺',
      explanation: '小溪淙淙 → 河流潺潺 → 大海哗哗，汹涌澎湃！',
    },
    {
      id: 'q:exc:12',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《大自然的声音》结尾句：',
      context: '从一首轻快的山中小曲，唱到____的海洋大合唱。',
      subLabel: '《大自然的声音》',
      options: shuffle(['波澜壮阔', '汹涌澎湃', '五彩缤纷', '呢喃细语']),
      answer: '波澜壮阔',
      explanation: '原文：“从一首轻快的山中小曲，唱到波澜壮阔的海洋大合唱。”',
    },
    {
      id: 'q:exc:13',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《秋天的雨》中描写菊花仙子颜色的句子：',
      context: '菊花仙子得到的颜色就更多了，____的、淡黄的、雪白的……',
      subLabel: '《秋天的雨》',
      options: shuffle(['紫红', '金黄', '橙红', '翠绿']),
      answer: '紫红',
      explanation: '原文：“菊花仙子得到的颜色就更多了，紫红的、淡黄的、雪白的…… 美丽的菊花在秋雨里频频点头。”',
    },
    {
      id: 'q:exc:14',
      category: 'excerpts',
      type: 'choice',
      prompt: '补全《大自然的声音》描写树叶和季节的句子：',
      context: '不一样的树叶，有不一样的____；不一样的季节，有不一样的____。',
      subLabel: '《大自然的声音》',
      options: shuffle(['声音；音乐', '颜色；声音', '歌声；歌曲', '微风；狂风']),
      answer: '声音；音乐',
      explanation: '原文：“不一样的树叶，有不一样的声音；不一样的季节，有不一样的音乐。”',
    },
    {
      id: 'q:exc:15',
      category: 'excerpts',
      type: 'choice',
      prompt: '《大自然的声音》中，小雨滴落下发出的拟声词是：',
      context: '____……____……所有的树林，树林里的每片树叶，所有的房子，房子的屋顶和窗户，都发出不同的声音。',
      subLabel: '《大自然的声音》',
      options: shuffle(['滴滴答答；叮叮咚咚', '哗哗；轰轰', '叽叽喳喳；喵喵', '唰唰；呼呼']),
      answer: '滴滴答答；叮叮咚咚',
      explanation: '原文：“小雨滴敲敲打打，一场热闹的音乐会便开始了。滴滴答答……叮叮咚咚……”',
    },
  ];
}

function buildPolyphonicQuestions(): QuestionItem[] {
  const questions: QuestionItem[] = [];
  for (const item of POLYPHONIC_CHARS) {
    const allPinyins = item.readings.map((r) => r.pinyin);
    for (const reading of item.readings) {
      const targetWord = reading.words[Math.floor(Math.random() * reading.words.length)] || reading.words[0];
      const otherPool = ['cháng', 'zhǎng', 'fā', 'fà', 'xíng', 'háng', 'de', 'dé', 'shǔ', 'shù', 'bèi', 'bēi', 'dào', 'dǎo'];
      const distractors = [...allPinyins.filter((p) => p !== reading.pinyin)];
      for (const extra of shuffle(otherPool)) {
        if (distractors.length >= 3) break;
        if (!distractors.includes(extra) && extra !== reading.pinyin) {
          distractors.push(extra);
        }
      }
      questions.push({
        id: `q:poly:${item.char}:${reading.pinyin}`,
        category: 'polyphonic',
        type: 'choice',
        prompt: `请选择加点字“${item.char}”在词语中的正确读音：`,
        context: targetWord,
        highlight: item.char,
        options: shuffle([reading.pinyin, ...distractors.slice(0, 3)]),
        answer: reading.pinyin,
        explanation: `“${targetWord}”中的“${item.char}”读作 ${reading.pinyin}${reading.tip ? `（表示${reading.tip}）` : ''}。常见词还有：${item.readings
          .map((r) => `${r.pinyin}（${r.words.slice(0, 3).join('、')}）`)
          .join('；')}。`,
      });
    }
  }
  return questions;
}

function buildLookalikeQuestions(): QuestionItem[] {
  const questions: QuestionItem[] = [];
  for (const group of LOOKALIKE_GROUPS) {
    for (const target of group.chars) {
      const groupChars = group.chars.map((c) => c.char);
      const extraPool = ['晴', '睛', '杨', '扬', '篮', '蓝', '密', '蜜', '待', '持', '厉', '历', '晒', '洒', '漂', '飘'];
      const options = [...groupChars];
      for (const ex of shuffle(extraPool)) {
        if (options.length >= Math.max(3, groupChars.length)) break;
        if (!options.includes(ex)) options.push(ex);
      }
      questions.push({
        id: `q:la:${group.id}:${target.char}`,
        category: 'lookalike',
        type: 'choice',
        prompt: '选出正确的汉字填入括号：',
        context: target.hint.replace('___', '（　）'),
        options: shuffle(options),
        answer: target.char,
        explanation: `正确写法是“${target.word}”。区分记忆：${group.chars.map((c) => `${c.char}（${c.word}）`).join(' / ')}。`,
      });
    }
  }
  return questions;
}

function buildIdiomQuestions(): QuestionItem[] {
  const questions: QuestionItem[] = [];

  // Season words: 2 questions per season for broader coverage
  for (const s of SEASON_WORDS) {
    shuffle(s.words).slice(0, 2).forEach((pick) => {
      questions.push({
        id: `q:season:${s.season}:${pick}`,
        category: 'idioms',
        type: 'choice',
        prompt: `词语“${pick}”最适合形容哪个季节？`,
        options: shuffle(['春', '夏', '秋', '冬']),
        answer: s.season,
        explanation: `“${pick}”是形容${s.season}天的词语。同季节常用词：${s.words.slice(0, 6).join('、')}。`,
      });
    });
  }

  // ALL special patterns including 拟声词 ABAB & 拟声词 AABB
  const allPatternNames = SPECIAL_PATTERNS.map((p) => p.pattern);
  for (const pat of SPECIAL_PATTERNS) {
    shuffle(pat.words).slice(0, Math.min(2, pat.words.length)).forEach((word) => {
      const distractors = shuffle(allPatternNames.filter((n) => n !== pat.pattern)).slice(0, 3);
      questions.push({
        id: `q:pattern:${pat.pattern}:${word}`,
        category: 'idioms',
        type: 'choice',
        prompt: `“${word}”属于哪种词语结构？`,
        options: shuffle([pat.pattern, ...distractors]),
        answer: pat.pattern,
        explanation: `“${word}”是 ${pat.pattern} 式词语，同结构还有：${pat.words.slice(0, 5).join('、')}。`,
      });
    });
  }

  // Idiom meaning / context cloze from FOUR_CHAR_SENTENCES (sample all 36!)
  for (const detail of FOUR_CHAR_SENTENCES) {
    if (!detail.sentence.includes(detail.word)) continue;
    const masked = detail.sentence.replace(detail.word, '____');
    const distractors = shuffle(
      FOUR_CHAR_SENTENCES.filter((d) => d.word !== detail.word).map((d) => d.word)
    ).slice(0, 3);
    questions.push({
      id: `q:idiom_ctx:${detail.word}`,
      category: 'idioms',
      type: 'choice',
      prompt: '选出最恰当的四字词语填入句子：',
      context: masked,
      options: shuffle([detail.word, ...distractors]),
      answer: detail.word,
      explanation: `${detail.word}：${detail.meaning}`,
    });
  }

  // Body part, digital, and all 4 radical categories (口×4, 鱼, 虫, 目) + High-freq spot checks
  const fixedIdiomQuestions: QuestionItem[] = [
    {
      id: 'q:idiom:body1',
      category: 'idioms',
      type: 'choice',
      prompt: '下列词语中，第一、三个字意思相近，第二、四个字含身体部位的是？',
      options: shuffle(['摇头晃脑', '面红耳赤', '百发百中', '金光闪闪']),
      answer: '摇头晃脑',
      explanation: `“摇/晃”近义，“头/脑”是身体部位。必背与拓展：${IDIOM_CATEGORIES[0].items.concat(IDIOM_CATEGORIES[0].extra).join('、')}。`,
    },
    {
      id: 'q:idiom:body1_ext',
      category: 'idioms',
      type: 'choice',
      prompt: '拓展词语“交头接耳、指手画脚、张口结舌”的特点是？',
      options: shuffle([
        '一三近义、二四含身体部位',
        '二四近义、一三含身体部位',
        '带数字的四字词',
        '形容秋天的词',
      ]),
      answer: '一三近义、二四含身体部位',
      explanation: '交/接、指/画、张/结都是近义字，头/耳、手/脚、口/舌是身体部位。',
    },
    {
      id: 'q:idiom:body2',
      category: 'idioms',
      type: 'choice',
      prompt: '下列词语中，第二、四个字意思相近，第一、三个字含身体部位的是？',
      options: shuffle(['手疾眼快', '张牙舞爪', '提心吊胆', '自言自语']),
      answer: '手疾眼快',
      explanation: `“手/眼”是身体部位，“疾/快”近义。必背与拓展：${IDIOM_CATEGORIES[1].items.concat(IDIOM_CATEGORIES[1].extra).join('、')}。`,
    },
    {
      id: 'q:idiom:body2_ext',
      category: 'idioms',
      type: 'choice',
      prompt: '拓展词语“眉开眼笑、口干舌燥、心灵手巧”的特点是？',
      options: shuffle([
        '二四近义、一三含身体部位',
        '一三近义、二四含身体部位',
        'AABB 式词语',
        'ABB 式词语',
      ]),
      answer: '二四近义、一三含身体部位',
      explanation: '眉/眼、口/舌、心/手含身体部位，开/笑、干/燥、灵/巧意思相近。',
    },
    {
      id: 'q:idiom:rad_eat',
      category: 'idioms',
      type: 'choice',
      prompt: '下面哪个口字旁的字与“吃的动作”有关？',
      options: shuffle(['嚼', '喊', '啪', '呢']),
      answer: '嚼',
      explanation: '与吃有关：咬、叼、嚼、咽、啃、吞、含、吐、吃。',
    },
    {
      id: 'q:idiom:rad_shout',
      category: 'idioms',
      type: 'choice',
      prompt: '下面哪个口字旁的字与“叫唤的动作”有关？',
      options: shuffle(['吼', '啃', '哗', '啊']),
      answer: '吼',
      explanation: '与叫唤有关：叫、喊、嚷、吼、吵、啼、唤。',
    },
    {
      id: 'q:idiom:rad_sound',
      category: 'idioms',
      type: 'choice',
      prompt: '下面哪个口字旁的字大多表示“声音”？',
      options: shuffle(['嗡', '吞', '啼', '嘿']),
      answer: '嗡',
      explanation: '与声音有关：啪、哗、吱、嗡、嘟、呜、嘀、喵、咕、咩。',
    },
    {
      id: 'q:idiom:rad_tone',
      category: 'idioms',
      type: 'choice',
      prompt: '下面哪个口字旁的字大多表示“语气”？',
      options: shuffle(['嘿', '咬', '吵', '咕']),
      answer: '嘿',
      explanation: '与语气有关：嘿、呢、吗、啊、呀。',
    },
    {
      id: 'q:idiom:rad_fish',
      category: 'idioms',
      type: 'choice',
      prompt: '“鲤鱼、鲫鱼、鲨鱼、鲈鱼”的共同偏旁大多与什么有关？',
      options: shuffle(['鱼', '虫', '眼睛', '嘴巴']),
      answer: '鱼',
      explanation: '带“鱼”字旁的字大多与鱼有关。',
    },
    {
      id: 'q:idiom:rad_bug',
      category: 'idioms',
      type: 'choice',
      prompt: '下面哪一组词语里的字全部带“虫字旁”？',
      options: shuffle(['田螺、蝌蚪、螃蟹', '鲤鱼、鲫鱼、鲈鱼', '睁眼、眨眼、瞅见', '咬、叼、嚼']),
      answer: '田螺、蝌蚪、螃蟹',
      explanation: 'PDF 必背虫字旁词语：田螺、蝌蚪、螃蟹。',
    },
    {
      id: 'q:idiom:rad_eye',
      category: 'idioms',
      type: 'choice',
      prompt: '“目瞪口呆、耳闻目睹、怒目圆睁”中的偏旁“目”大多与什么有关？',
      options: shuffle(['眼睛', '嘴巴', '耳朵', '手指']),
      answer: '眼睛',
      explanation: '带“目”字旁的字大多与眼睛有关：睁眼、眨眼、眼眶、目瞪口呆、瞅见、耳闻目睹、瞧见、怒目圆睁。',
    },
    {
      id: 'q:idiom:num1',
      category: 'idioms',
      type: 'choice',
      prompt: '下面哪个不是“带数字的四字词”？',
      options: shuffle(['层林尽染', '七上八下', '四面八方', '百战百胜']),
      answer: '层林尽染',
      explanation: '“层林尽染”形容秋天山林枫叶红遍，不含数字。',
    },
    {
      id: 'q:idiom:hf1',
      category: 'idioms',
      type: 'choice',
      prompt: '高频词语里，形容“连续不停，中间有间隔”应选哪组辨析正确的词？',
      options: shuffle(['陆续（一个接一个）', '连续（有空隙）', '倒映（水面倒着）', '妥当（不合适）']),
      answer: '陆续（一个接一个）',
      explanation: `“连续”指不断继续，“陆续”指有先后、有间隔。高频词表共收录 ${HIGH_FREQ_WORDS.length} 词。`,
    },
  ];

  return [...questions, ...fixedIdiomQuestions];
}

function buildSentenceQuestions(): QuestionItem[] {
  return [
    {
      id: 'q:sent:punc1',
      category: 'sentences',
      type: 'choice',
      prompt: '给下面句子提示语后选择正确的标点符号：',
      context: '她满怀信心地说（　）“我会准时赶到那里的。”',
      options: shuffle(['：（冒号）', '，（逗号）', '。（句号）', '？（问号）']),
      answer: '：（冒号）',
      explanation: '提示语在前面，后面用冒号（：）。',
    },
    {
      id: 'q:sent:punc2',
      category: 'sentences',
      type: 'choice',
      prompt: '给下面句子提示语后选择正确的标点符号：',
      context: '“小蜘蛛，你吃饱了吗？”老屋问（　）',
      options: shuffle(['。（句号）', '：（冒号）', '，（逗号）', '！（感叹号）']),
      answer: '。（句号）',
      explanation: '提示语在后面，后面用句号（。）。',
    },
    {
      id: 'q:sent:punc3',
      category: 'sentences',
      type: 'choice',
      prompt: '给下面句子提示语后选择正确的标点符号：',
      context: '“不要紧，”小公鸡说道（　）“第一次能这样就很不错了。”',
      options: shuffle(['，（逗号）', '：（冒号）', '。（句号）', '；（分号）']),
      answer: '，（逗号）',
      explanation: '提示语在中间，后面用逗号（，）再加前引号。',
    },
    {
      id: 'q:sent:punc4',
      category: 'sentences',
      type: 'choice',
      prompt: '下列标点符号使用完全正确的一句是：',
      options: shuffle([
        '“救命啊！”红头拼命地叫起来。',
        '“救命啊！”红头拼命地叫起来：',
        '“不要紧。”小公鸡说道：“第一次能这样就很不错了。”',
        '妈妈笑着说，“你今天真能干。”',
      ]),
      answer: '“救命啊！”红头拼命地叫起来。',
      explanation: '提示语在后用句号，在前用冒号，在中间用逗号。',
    },
    {
      id: 'q:sent:sick1',
      category: 'sentences',
      type: 'choice',
      prompt: '修改病句“李老师以经走了。”应该用哪种修改符号？',
      context: '李老师以经走了。',
      options: shuffle(['改正符号（“以”改“已”）', '增补符号（补“着”）', '删除符号（删“经”）', '不需要修改']),
      answer: '改正符号（“以”改“已”）',
      explanation: '“以经”是错别字，正确写法是“已经”，用改正符号修改。',
    },
    {
      id: 'q:sent:sick2',
      category: 'sentences',
      type: 'choice',
      prompt: '修改病句“他穿着一件灰色的上衣，一顶蓝色的帽子。”正确的改法是：',
      context: '他穿着一件灰色的上衣，一顶蓝色的帽子。',
      options: shuffle(['用增补符号在“一顶”前加“戴着”', '用删除符号删掉“一件”', '用改正符号把“穿着”改“戴着”', '不需要修改']),
      answer: '用增补符号在“一顶”前加“戴着”',
      explanation: '帽子不能“穿着”，属于搭配不当/成分残缺，应在“一顶”前增补“戴着”。',
    },
    {
      id: 'q:sent:sick3',
      category: 'sentences',
      type: 'choice',
      prompt: '修改病句“菜园里种了很多蔬菜，有土豆、黄瓜、西瓜和西红柿。”正确的改法是：',
      context: '菜园里种了很多蔬菜，有土豆、黄瓜、西瓜和西红柿。',
      options: shuffle(['用删除符号删掉“西瓜、”', '用改正符号把“蔬菜”改“花草”', '用增补符号加“苹果”', '不需要修改']),
      answer: '用删除符号删掉“西瓜、”',
      explanation: '西瓜属于水果，不属于蔬菜，应使用删除符号去掉“西瓜、”。',
    },
    {
      id: 'q:sent:de1',
      category: 'sentences',
      type: 'choice',
      prompt: '下面哪个句子正确使用了“得”字后面的补充说明？',
      options: shuffle([
        '妈妈累得直不起腰了。',
        '妈妈累的直不起腰了。',
        '妈妈累地直不起腰了。',
        '我们高高兴兴得回家了。',
      ]),
      answer: '妈妈累得直不起腰了。',
      explanation: '形容词/动词后面补充说明程度，要用双人旁“得”。',
    },
    {
      id: 'q:sent:de2',
      category: 'sentences',
      type: 'choice',
      prompt: '选出“得”字补充说明最恰当的一项：这种水果甜得____。',
      options: shuffle(['像蜜一样', '直不起腰了', '一蹦三尺高', '乱糟糟的']),
      answer: '像蜜一样',
      explanation: '原例句：“这种水果甜得像蜜一样。”',
    },
    {
      id: 'q:sent:para1',
      category: 'sentences',
      type: 'choice',
      prompt: '如果要围绕“阅览室里一片静悄悄”写一段话，下面哪句话最合适？',
      options: shuffle([
        '大家都认真看书，连走路都轻轻的，没有人大声说话，安静极了。',
        '售票处排着长长的队，说话声、脚步声特别热闹。',
        '天上有亮晶晶的星星，萤火虫在草丛里飞。',
        '我学会了写日记，认识了很多有趣的课文人物。',
      ]),
      answer: '大家都认真看书，连走路都轻轻的，没有人大声说话，安静极了。',
      explanation: '围绕中心句写时，每一句都要体现“静悄悄”。',
    },
    {
      id: 'q:sent:para2',
      category: 'sentences',
      type: 'choice',
      prompt: '围绕“车站的人可真多呀！”写一段话，下面哪句最贴合中心意思？',
      options: shuffle([
        '售票处排着长长的队，候车厅里到处都是人，说话声、脚步声乱糟糟的，特别热闹。',
        '阅览室里大家都轻手轻脚地看书。',
        '小狗懒洋洋地躺在院子里晒太阳。',
        '老奶奶颤巍巍地拿起水杯喝水。',
      ]),
      answer: '售票处排着长长的队，候车厅里到处都是人，说话声、脚步声乱糟糟的，特别热闹。',
      explanation: '抓住了排队、人多、热闹三个方面写出“人真多”。',
    },
    {
      id: 'q:sent:abb1',
      category: 'sentences',
      type: 'choice',
      prompt: '下面哪个句子最适合填入“放学后，闹哄哄的教室变得____。”？',
      options: shuffle(['空荡荡', '懒洋洋', '颤巍巍', '慢腾腾']),
      answer: '空荡荡',
      explanation: '原例句：“放学后，闹哄哄的教室变得空荡荡。”',
    },
    {
      id: 'q:sent:abb2',
      category: 'sentences',
      type: 'choice',
      prompt: '“老奶奶____地拿起水杯喝水。”横线处应填哪个词？',
      options: shuffle(['颤巍巍', '兴冲冲', '闹哄哄', '空荡荡']),
      answer: '颤巍巍',
      explanation: '“颤巍巍”形容年老或抖动摇晃的样子，原例句：老奶奶颤巍巍地拿起水杯喝水。',
    },
    {
      id: 'q:sent:dingzhen',
      category: 'sentences',
      type: 'choice',
      prompt: '下面哪句话运用了“顶真”（句子接龙）手法？',
      options: shuffle([
        '弯弯的小桥下面是哗哗的河水，哗哗的河水惊醒了树上的小鸟，树上的小鸟叽叽喳喳唱了起来。',
        '秋天的雨，是一把钥匙。',
        '花园里的花都开了，有桃花，有杏花，有梨花，还有迎春花。',
        '妈妈一面炒菜，一面听歌。',
      ]),
      answer: '弯弯的小桥下面是哗哗的河水，哗哗的河水惊醒了树上的小鸟，树上的小鸟叽叽喳喳唱了起来。',
      explanation: '上一句结尾的词作为下一句开头（河水→河水，小鸟→小鸟），就是顶真手法。',
    },
    {
      id: 'q:sent:imitate1',
      category: 'sentences',
      type: 'choice',
      prompt: '“秋天的雨，是一把钥匙。”对应的比喻句仿写是：',
      options: shuffle([
        '春天的风，是一支彩笔。',
        '青青的小草探出来，在风里点头。',
        '妈妈一面炒菜，一面听歌。',
        '小草从春风里，从阳光里，从大地里纷纷伸出头来。',
      ]),
      answer: '春天的风，是一支彩笔。',
      explanation: 'PDF 仿写示例：秋天的雨是一把钥匙 → 春天的风是一支彩笔。',
    },
    {
      id: 'q:sent:imitate2',
      category: 'sentences',
      type: 'choice',
      prompt: '下面哪一句仿写了“它的叫声是那么逼真，那么好听，那么洪亮”的排比句式？',
      options: shuffle([
        '夜晚的星星是那么明亮，那么闪烁，那么好看。',
        '风儿一吹，他们便笑了。',
        '花儿向小鸟问好，向太阳招手，向大树点头。',
        '绿绿的小草在春风中尽情欢笑。',
      ]),
      answer: '夜晚的星星是那么明亮，那么闪烁，那么好看。',
      explanation: '用三个“那么……”构成排比句式。',
    },
    {
      id: 'q:sent:imitate3',
      category: 'sentences',
      type: 'choice',
      prompt: '“听听，秋的声音，大树抖抖手臂，‘唰唰’，是黄叶道别的话音。”下列仿写最贴切的是：',
      options: shuffle([
        '听听，夏的声音，青蛙鼓起肚皮，“呱呱”，是和池塘问好的声音。',
        '它把红色给了苹果树，红红的苹果像一个个红灯笼。',
        '老奶奶颤巍巍地拿起水杯喝水。',
        '这样糊里糊涂地背，没有什么用。',
      ]),
      answer: '听听，夏的声音，青蛙鼓起肚皮，“呱呱”，是和池塘问好的声音。',
      explanation: '句式结构一致：听听，季节的声音 + 动作 + 拟声词 + 是……的声音。',
    },
    {
      id: 'q:sent:rhet1',
      category: 'sentences',
      type: 'choice',
      prompt: '把反问句“这样糊里糊涂地背，有什么用呢？”改为陈述句：',
      options: shuffle([
        '这样糊里糊涂地背，没有什么用。',
        '这样糊里糊涂地背，非常有用。',
        '这样糊里糊涂地背，怎么能没有用呢？',
        '你不能这样糊里糊涂地背。',
      ]),
      answer: '这样糊里糊涂地背，没有什么用。',
      explanation: '反问改陈述：肯定改否定，去掉“什么”“呢”，问号改句号。',
    },
    {
      id: 'q:sent:rhet2',
      category: 'sentences',
      type: 'choice',
      prompt: '把反问句“你难道不知道狗是会叫的？”改为陈述句：',
      options: shuffle([
        '你应该知道狗是会叫的。',
        '你不知道狗是会叫的。',
        '狗难道不会叫吗？',
        '你难道知道狗不会叫？',
      ]),
      answer: '你应该知道狗是会叫的。',
      explanation: '去掉“难道不”，表达肯定的陈述语气，问号改句号。',
    },
    {
      id: 'q:sent:rhet3',
      category: 'sentences',
      type: 'choice',
      prompt: '把陈述句“我不能离开自己的阵地。”改为反问句：',
      options: shuffle([
        '我怎么能离开自己的阵地呢？',
        '我不能离开自己的阵地吗？',
        '我会离开自己的阵地。',
        '我难道不能离开自己的阵地？',
      ]),
      answer: '我怎么能离开自己的阵地呢？',
      explanation: '陈述改反问：加上“怎么能……呢？”，去掉否定词“不”，句号改问号。',
    },
    {
      id: 'q:sent:shrink1',
      category: 'sentences',
      type: 'choice',
      prompt: '缩句：“古老的铜钟，挂在大青树粗壮的枝干上。”',
      options: shuffle([
        '铜钟挂在枝干上。',
        '古老的铜钟挂着。',
        '铜钟挂在大青树上。',
        '古老的铜钟挂在粗壮的枝干上。',
      ]),
      answer: '铜钟挂在枝干上。',
      explanation: '删去“的”前修饰语，保留主干“铜钟挂在枝干上”。',
    },
    {
      id: 'q:sent:shrink2',
      category: 'sentences',
      type: 'choice',
      prompt: '缩句：“秋天的雨藏着非常好闻的气味。”',
      options: shuffle(['雨藏着气味。', '秋天的雨藏着气味。', '雨藏着非常好闻的气味。', '雨藏气味。']),
      answer: '雨藏着气味。',
      explanation: '删掉修饰语，保留“着”，缩为“雨藏着气味”。',
    },
    {
      id: 'q:sent:shrink3',
      category: 'sentences',
      type: 'choice',
      prompt: '缩句：“道路两旁的梧桐树掉下了一片片金黄金黄的叶子。”',
      options: shuffle(['梧桐树掉下了叶子。', '道路两旁的梧桐树掉下了叶子。', '梧桐树掉下叶子。', '梧桐树掉下金黄金黄的叶子。']),
      answer: '梧桐树掉下了叶子。',
      explanation: '删去方位词组、数量词和修饰词，保留“了”，得到“梧桐树掉下了叶子”。',
    },
    {
      id: 'q:sent:shrink4',
      category: 'sentences',
      type: 'choice',
      prompt: '缩句：“练习啼叫的小狗洪亮地喔喔叫起来。”',
      options: shuffle(['小狗叫起来。', '练习啼叫的小狗叫起来。', '小狗洪亮地叫起来。', '小狗喔喔叫。']),
      answer: '小狗叫起来。',
      explanation: '删去“的”“地”前修饰语及拟声词，保留主干“小狗叫起来”。',
    },
    {
      id: 'q:sent:expand1',
      category: 'sentences',
      type: 'choice',
      prompt: '对“蝴蝶在花丛中飞来飞去。”进行扩句，最恰当的是：',
      options: shuffle([
        '一群群蝴蝶在美丽的花丛中飞来飞去。',
        '蝴蝶飞来飞去。',
        '花丛中的蝴蝶。',
        '蝴蝶在花丛飞。',
      ]),
      answer: '一群群蝴蝶在美丽的花丛中飞来飞去。',
      explanation: '加上量词“一群群”和形容词“美丽的”，做到扩得出去缩得回来。',
    },
    {
      id: 'q:sent:expand2',
      category: 'sentences',
      type: 'choice',
      prompt: '对“落叶像小巴掌。”进行扩句，最恰当的是：',
      options: shuffle([
        '一片片金黄的落叶像金色的小巴掌。',
        '落叶像巴掌。',
        '小巴掌一样的落叶。',
        '落叶掉落。',
      ]),
      answer: '一片片金黄的落叶像金色的小巴掌。',
      explanation: 'PDF 原例句：一片片金黄的落叶像金色的小巴掌。',
    },
    {
      id: 'q:sent:de3',
      category: 'sentences',
      type: 'choice',
      prompt: '用“得”字补充说明“我高兴得____。”，哪一项是 PDF 原例句？',
      options: shuffle(['一蹦三尺高', '像蜜一样', '直不起腰了', '乱糟糟的']),
      answer: '一蹦三尺高',
      explanation: 'PDF 原例句：“我高兴得一蹦三尺高。”',
    },
    {
      id: 'q:sent:para3',
      category: 'sentences',
      type: 'choice',
      prompt: '围绕“我喜欢夏天的夜晚”写一段话，最贴合中心意思的句子是：',
      options: shuffle([
        '天上有亮晶晶的星星，萤火虫在草丛里飞，坐在院子里吃着甜甜的西瓜，晚风一吹，凉快极了。',
        '大家都认真看书，连走路都轻轻的。',
        '我学会了写日记，认识了很多有趣的课文人物。',
        '售票处排着长长的队，候车厅里到处都是人。',
      ]),
      answer: '天上有亮晶晶的星星，萤火虫在草丛里飞，坐在院子里吃着甜甜的西瓜，晚风一吹，凉快极了。',
      explanation: '紧紧围绕夏天夜晚的景色与凉爽体验展开。',
    },
    {
      id: 'q:sent:dingzhen2',
      category: 'sentences',
      type: 'choice',
      prompt: '按照“顶真”接龙手法，下列句子续写最恰当的是：“蓝蓝的天空下面是绿油油的草地，____”',
      options: shuffle([
        '绿油油的草地旁边是清清的小河，清清的小河上有可爱的鸭子。',
        '太阳挂在高高的天空上。',
        '花儿向小鸟问好，向太阳招手。',
        '妈妈一面炒菜，一面听歌。',
      ]),
      answer: '绿油油的草地旁边是清清的小河，清清的小河上有可爱的鸭子。',
      explanation: '上一句末尾的“绿油油的草地”作下一句开头，再接“清清的小河”。',
    },
    {
      id: 'q:sent:imitate_xiang',
      category: 'sentences',
      type: 'choice',
      prompt: '下面哪一句使用了“向……向……向……”的仿写句式？',
      options: shuffle([
        '花儿向小鸟问好，向太阳招手，向大树点头。',
        '小草从春风里，从阳光里，从大地里纷纷伸出头来。',
        '清风一吹，他们便跳起了舞。',
        '妈妈一面炒菜，一面听歌。',
      ]),
      answer: '花儿向小鸟问好，向太阳招手，向大树点头。',
      explanation: 'PDF 仿写模板 1：向……向……向……。',
    },
    {
      id: 'q:sent:imitate_cong',
      category: 'sentences',
      type: 'choice',
      prompt: '下面哪一句使用了“从……从……从……”的仿写句式？',
      options: shuffle([
        '小草从春风里，从阳光里，从大地里纷纷伸出头来。',
        '花儿向小鸟问好，向太阳招手，向大树点头。',
        '花园里的花都开了，有桃花，有杏花，有梨花，还有迎春花。',
        '风儿一吹，他们便笑了。',
      ]),
      answer: '小草从春风里，从阳光里，从大地里纷纷伸出头来。',
      explanation: 'PDF 仿写模板 2：从……从……从……。',
    },
    {
      id: 'q:sent:imitate_yibian',
      category: 'sentences',
      type: 'choice',
      prompt: '下面哪一句使用了“一……便……”的仿写句式？',
      options: shuffle([
        '清风一吹，他们便跳起了舞。',
        '妈妈一面炒菜，一面听歌。',
        '青青的小草探出来，在风里点头。',
        '春天的风，是一支彩笔。',
      ]),
      answer: '清风一吹，他们便跳起了舞。',
      explanation: 'PDF 仿写模板 3：一……便……（如：风儿一吹，他们便笑了）。',
    },
    {
      id: 'q:sent:imitate_yimian',
      category: 'sentences',
      type: 'choice',
      prompt: '下面哪一句使用了“一面……一面……”表示同时做两件事？',
      options: shuffle([
        '妈妈一面炒菜，一面听歌。',
        '清风一吹，他们便跳起了舞。',
        '夜晚的星星是那么明亮，那么闪烁，那么好看。',
        '绿绿的小草在春风中尽情欢笑。',
      ]),
      answer: '妈妈一面炒菜，一面听歌。',
      explanation: 'PDF 仿写模板 4：一面……一面……。',
    },
    {
      id: 'q:sent:imitate_you',
      category: 'sentences',
      type: 'choice',
      prompt: '下面哪一句使用了“有……有……有……还有……”的仿写句式？',
      options: shuffle([
        '花园里的花都开了，有桃花，有杏花，有梨花，还有迎春花。',
        '花儿向小鸟问好，向太阳招手，向大树点头。',
        '小草从春风里，从阳光里，从大地里纷纷伸出头来。',
        '它把红色给了苹果树，红红的苹果像一个个红灯笼。',
      ]),
      answer: '花园里的花都开了，有桃花，有杏花，有梨花，还有迎春花。',
      explanation: 'PDF 仿写模板 5：有……有……有……还有……。',
    },
    {
      id: 'q:sent:imitate_apple',
      category: 'sentences',
      type: 'choice',
      prompt: '仿照《秋天的雨》“它把黄色给了银杏树……”的句式，下列哪一句最贴切？',
      options: shuffle([
        '它把红色给了苹果树，红红的苹果像一个个红灯笼，晃啊晃啊，晃来了秋天的丰收。',
        '绿绿的小草在春风中尽情欢笑。',
        '青青的小草探出来，在风里点头。',
        '妈妈一面炒菜，一面听歌。',
      ]),
      answer: '它把红色给了苹果树，红红的苹果像一个个红灯笼，晃啊晃啊，晃来了秋天的丰收。',
      explanation: 'PDF 仿写示例：把颜色给果树 + 比喻 + 叠词动作 + 带来秋天的……。',
    },
  ];
}

function buildReadingQuestions(): QuestionItem[] {
  const qs: QuestionItem[] = [];

  for (const lf of LESSON_FEATURES) {
    const distractors = shuffle(LESSON_FEATURES.filter((x) => x.id !== lf.id).map((x) => x.feature)).slice(0, 3);
    qs.push({
      id: `q:feat:${lf.id}`,
      category: 'reading',
      type: 'choice',
      prompt: `${lf.lesson}的主要特点是什么？`,
      options: shuffle([lf.feature, ...distractors]),
      answer: lf.feature,
      explanation: `必默特点：${lf.lesson}——${lf.feature}。`,
    });
  }

  for (const tr of CHARACTER_TRAITS) {
    const distractors = shuffle(
      CHARACTER_TRAITS.filter((x) => x.id !== tr.id && x.traits !== tr.traits).map((x) => x.traits)
    ).slice(0, 3);
    qs.push({
      id: `q:trait:${tr.id}`,
      category: 'reading',
      type: 'choice',
      prompt: `课文中“${tr.name}”体现了怎样的人物品质？`,
      options: shuffle([tr.traits, ...distractors]),
      answer: tr.traits,
      explanation: `人物品质归纳：${tr.name}——${tr.traits}。`,
    });
  }

  for (const ft of FAIRY_TALES) {
    ft.stories.forEach((story) => {
      qs.push({
        id: `q:fairy:${ft.id}:${story}`,
        category: 'reading',
        type: 'choice',
        prompt: `经典童话${story}出自哪本童话集？`,
        options: shuffle(['《安徒生童话》', '《稻草人》', '《格林童话》', '《伊索寓言》']),
        answer: ft.book,
        explanation: `${ft.book}（${ft.author}）包含：${ft.stories.join('、')}。`,
      });
    });
  }

  qs.push(
    {
      id: 'q:read:tagore',
      category: 'reading',
      type: 'choice',
      prompt: '印度作家、诗人泰戈尔曾获得哪项大奖，主要作品有哪些？',
      options: shuffle([
        '1913 年诺贝尔文学奖；《吉檀迦利》《新月集》《园丁集》《飞鸟集》',
        '丹麦童话奖；《丑小鸭》《拇指姑娘》',
        '德国民间文学奖；《小红帽》《白雪公主》',
        '中国儿童文学奖；《小白船》《画眉》',
      ]),
      answer: '1913 年诺贝尔文学奖；《吉檀迦利》《新月集》《园丁集》《飞鸟集》',
      explanation: '泰戈尔是印度作家、诗人，曾获 1913 年诺贝尔文学奖。',
    },
    {
      id: 'q:read:grimm_author',
      category: 'reading',
      type: 'choice',
      prompt: '《稻草人》的作者是谁？',
      options: shuffle(['叶圣陶（中国）', '安徒生（丹麦）', '格林兄弟（德国）', '泰戈尔（印度）']),
      answer: '叶圣陶（中国）',
      explanation: '《稻草人》是中国作家叶圣陶创作的童话集，包含《小白船》《一粒种子》《画眉》。',
    },
    {
      id: 'q:read:cow',
      category: 'reading',
      type: 'choice',
      prompt: '《在牛肚子里旅行》中，红头经历的正确路线（反刍）是：',
      options: shuffle([
        '嘴 → 第一个胃室 → 第二个胃室 → 嘴 → 喷出来',
        '嘴 → 第二个胃室 → 第一个胃室 → 嘴 → 喷出来',
        '嘴 → 第一个胃室 → 喷出来',
        '嘴 → 第二个胃室 → 肚子外面',
      ]),
      answer: '嘴 → 第一个胃室 → 第二个胃室 → 嘴 → 喷出来',
      explanation: '牛有反刍习性，路线是：嘴 - 第一个胃室 - 第二个胃室 - 嘴 - 喷出来。',
    },
    {
      id: 'q:read:gourd',
      category: 'reading',
      type: 'choice',
      prompt: '《宝葫芦的秘密》这本书揭示了什么道理？',
      options: shuffle([
        '不要想着不劳而获，只有通过自己的努力，才能得到幸福果实。',
        '有了宝葫芦就可以不用学习了。',
        '遇到困难应该马上放弃。',
        '要经常向别人炫耀自己的宝贝。',
      ]),
      answer: '不要想着不劳而获，只有通过自己的努力，才能得到幸福果实。',
      explanation: '只有靠自己辛勤努力得来的成果，才是真正踏实幸福的。',
    },
    {
      id: 'q:read:club_name',
      category: 'reading',
      type: 'choice',
      prompt: '按“内容 + 个性”的取名方法，下面哪个是合适的兴趣小组名字？',
      options: shuffle(['闪电短跑队、百灵鸟合唱团', '第一小组、第二小组', '随便起个名', '三年级一班']),
      answer: '闪电短跑队、百灵鸟合唱团',
      explanation: 'PDF 示例：百灵鸟合唱团、闪电短跑队、文曲星诗社、李白诗社。',
    },
    {
      id: 'q:read:word_method',
      category: 'reading',
      type: 'choice',
      prompt: '下列哪一项“不是”复习要点里理解难懂词语的方法？',
      options: shuffle(['直接跳过不看', '联系上下文、查注释', '结合插图、结合生活经验', '找近义词、拆分解词法、查字典']),
      answer: '直接跳过不看',
      explanation: '7 种方法：①联系上下文 ②查注释 ③结合插图 ④结合生活经验 ⑤找近义词 ⑥拆分解词法 ⑦查字典。',
    },
    {
      id: 'q:read:predict_method',
      category: 'reading',
      type: 'choice',
      prompt: '预测故事内容主要有哪 3 种方法？',
      options: shuffle([
        '联系上下文、结合生活经验、结合阅读经验',
        '只看最后一页、背诵全文、问同学',
        '抄写标题、数段落、找生字',
        '查词典、扩句、缩句',
      ]),
      answer: '联系上下文、结合生活经验、结合阅读经验',
      explanation: '预测 3 法：①联系上下文（题目、插图、内容） ②结合生活经验 ③结合阅读经验。',
    },
    {
      id: 'q:read:predict1',
      category: 'reading',
      type: 'choice',
      prompt: '根据《躲猫猫大王》这个题目，下列哪种预测最合理？',
      options: shuffle([
        '里面讲的是一个特别会躲猫猫的小朋友的故事。',
        '里面讲的是大象在草原上跑步的故事。',
        '里面是一本讲数学公式的书。',
        '里面讲的是如何制作风筝。',
      ]),
      answer: '里面讲的是一个特别会躲猫猫的小朋友的故事。',
      explanation: '可以根据文章题目联系生活经验预测内容。',
    },
    {
      id: 'q:read:predict2',
      category: 'reading',
      type: 'choice',
      prompt: '根据《小灵通漫游未来》这个题目，最合理的预测是：',
      options: shuffle([
        '写小灵通去未来世界游玩，看到好多神奇的东西，经历了有趣的事。',
        '写古代人怎么造纸的故事。',
        '写夏天在院子里吃西瓜。',
        '写小动物在森林里开会。',
      ]),
      answer: '写小灵通去未来世界游玩，看到好多神奇的东西，经历了有趣的事。',
      explanation: '抓住“未来”“漫游”两个关键词合理预测故事内容。',
    },
    {
      id: 'q:read:oral',
      category: 'reading',
      type: 'choice',
      prompt: '看到丁奶奶去超市买东西插队，下面哪句劝导最合适？',
      options: shuffle([
        '“丁奶奶，您别急呀！我们排队慢慢等，大家都按顺序来，才不会乱哦。”',
        '“你怎么能插队呢？太没礼貌了！”',
        '“走开，排到后面去！”',
        '什么都不说，悄悄挤到她前面。',
      ]),
      answer: '“丁奶奶，您别急呀！我们排队慢慢等，大家都按顺序来，才不会乱哦。”',
      explanation: '劝导别人要使用礼貌称呼、语气平和，并说清遵守排队秩序的理由。',
    },
    {
      id: 'q:read:oral2',
      category: 'reading',
      type: 'choice',
      prompt: '对于王奶奶垃圾不分类的做法，下面哪句劝导符合复习要点？',
      options: shuffle([
        '“王奶奶，您好！请您以后扔垃圾时注意要干湿分类，这样环卫工人清理起来才方便，而且还能保护好环境。”',
        '“王奶奶，你这样乱扔垃圾太不对了！”',
        '“不管她，大家都别分类了。”',
        '“你再不分类我就告诉物业。”',
      ]),
      answer: '“王奶奶，您好！请您以后扔垃圾时注意要干湿分类，这样环卫工人清理起来才方便，而且还能保护好环境。”',
      explanation: '口语交际劝导要点：礼貌称呼+说明干湿分类的好处。',
    },
    {
      id: 'q:read:oral3',
      category: 'reading',
      type: 'choice',
      prompt: '小恩插队，小明不插队，我们应赞同谁的做法？',
      options: shuffle([
        '赞同小明，因为遵守排队规则能保障秩序，插队则损害大家公平权益。',
        '赞同小恩，因为插队能节省自己的时间。',
        '谁都不赞同。',
        '看谁跑得快就赞同谁。',
      ]),
      answer: '赞同小明，因为遵守排队规则能保障秩序，插队则损害大家公平权益。',
      explanation: '遵守排队规则能保障秩序，插队损害大家公平权益。',
    },
    {
      id: 'q:read:oral4',
      category: 'reading',
      type: 'choice',
      prompt: '向别人礼貌请教问题时，哪句话最恰当？',
      options: shuffle([
        '“您好，打扰了，请问这道题怎么做？可以麻烦您讲一下吗？谢谢！”',
        '“喂，快告诉我答案！”',
        '“这都不会，快点教我！”',
        '直接拿走别人的作业本抄。',
      ]),
      answer: '“您好，打扰了，请问这道题怎么做？可以麻烦您讲一下吗？谢谢！”',
      explanation: '请教模板：您好，**，打扰了，请问***？可以麻烦你……？谢谢！',
    },
    {
      id: 'q:read:oral_name',
      category: 'reading',
      type: 'choice',
      prompt: '介绍“名字的来历”时，复习资料推荐的好方法是什么？',
      options: shuffle([
        '把名字里的每个字分别组成有美好含义的词（组好词法），说出父母的期望',
        '只说自己的姓氏，不解释含义',
        '编一个完全无关的故事',
        '只报一遍身份证号码',
      ]),
      answer: '把名字里的每个字分别组成有美好含义的词（组好词法），说出父母的期望',
      explanation: '模板：我叫某某，“*”是“**（组好词法）”的“*”，父母希望我以后长大能……',
    },
    {
      id: 'q:read:oral_summer',
      category: 'reading',
      type: 'choice',
      prompt: '口语交际“我的暑假生活”应该怎样说才完整？',
      options: shuffle([
        '先讲清楚一件具体的事（如帮妈妈洗碗或参加志愿者），再说出自己的感受',
        '只说“我暑假玩得很开心”一句话',
        '只报暑假去了几个地方，不讲感受',
        '背诵一首古诗代替',
      ]),
      answer: '先讲清楚一件具体的事（如帮妈妈洗碗或参加志愿者），再说出自己的感受',
      explanation: '模板：事件 + 感受，如帮妈妈洗碗体会到妈妈平时做家务的辛苦。',
    }
  );

  return qs;
}

function buildSpellingQuestions(): QuestionItem[] {
  return SPELLING_WORDS.map((item, idx) => ({
    id: `q:spell:${idx}:${item.word}`,
    category: 'spelling',
    type: 'spelling',
    prompt: '看拼音，写词语：',
    pinyinHint: item.pinyin,
    answer: item.word,
    hint: `第 1 个字是“${item.word[0]}”`,
    explanation: `标准写法：${item.word}（${item.pinyin}）。`,
  }));
}

export function getQuestionsByCategory(category: KnowledgeCategory): QuestionItem[] {
  switch (category) {
    case 'poetry':
      return buildPoetryQuestions();
    case 'excerpts':
      return buildExcerptQuestions();
    case 'polyphonic':
      return buildPolyphonicQuestions();
    case 'lookalike':
      return buildLookalikeQuestions();
    case 'idioms':
      return buildIdiomQuestions();
    case 'sentences':
      return buildSentenceQuestions();
    case 'reading':
      return buildReadingQuestions();
    case 'spelling':
      return buildSpellingQuestions();
  }
}

export function getCategoryQuestionCount(category: KnowledgeCategory): number {
  return getQuestionsByCategory(category).length;
}

export function buildPracticeSession(category: KnowledgeCategory, count: number | 'all' = 10): QuestionItem[] {
  const pool = shuffle(getQuestionsByCategory(category));
  return count === 'all' ? pool : pool.slice(0, Math.min(count, pool.length));
}

export function buildMockExam(
  totalCount: 10 | 15 | 20 | 30 | 50,
  focusCategory?: KnowledgeCategory
): QuestionItem[] {
  if (focusCategory) {
    return shuffle(getQuestionsByCategory(focusCategory)).slice(0, totalCount);
  }

  const countsByTotal: Record<number, Record<KnowledgeCategory, number>> = {
    15: { poetry: 3, excerpts: 2, polyphonic: 2, lookalike: 2, idioms: 2, sentences: 1, reading: 1, spelling: 2 },
    20: { poetry: 4, excerpts: 2, polyphonic: 3, lookalike: 2, idioms: 3, sentences: 2, reading: 2, spelling: 2 },
    30: { poetry: 6, excerpts: 3, polyphonic: 4, lookalike: 4, idioms: 4, sentences: 3, reading: 3, spelling: 3 },
    50: { poetry: 10, excerpts: 5, polyphonic: 7, lookalike: 6, idioms: 6, sentences: 6, reading: 5, spelling: 5 },
  };
  const counts = countsByTotal[totalCount] || countsByTotal[20];

  const picked: QuestionItem[] = [];
  (Object.keys(counts) as KnowledgeCategory[]).forEach((cat) => {
    const pool = shuffle(getQuestionsByCategory(cat));
    picked.push(...pool.slice(0, counts[cat]));
  });
  return picked;
}

export interface MatchPair {
  id: string;
  left: string;
  right: string;
  groupLabel: string;
}

export function buildMatchingSet(
  theme: 'characters' | 'stories' | 'patterns' | 'radicals' | 'mixed'
): MatchPair[] {
  const charPairs: MatchPair[] = [
    { id: 'm:char:1', left: '孙中山', right: '勤学好问', groupLabel: '人物品质' },
    { id: 'm:char:2', left: '蚂蚁队长', right: '严于律己、以身作则', groupLabel: '人物品质' },
    { id: 'm:char:3', left: '小狗', right: '虚心好学、勤奋刻苦', groupLabel: '人物品质' },
    { id: 'm:char:4', left: '老屋', right: '心地善良、乐于助人', groupLabel: '人物品质' },
    { id: 'm:char:5', left: '犟龟陶陶', right: '坚定、永不放弃', groupLabel: '人物品质' },
    { id: 'm:char:6', left: '司马光', right: '机智勇敢、沉着冷静', groupLabel: '人物品质' },
    { id: 'm:char:7', left: '童第周', right: '自强不息、为国争光', groupLabel: '人物品质' },
    { id: 'm:char:8', left: '白求恩', right: '救死扶伤、坚守阵地', groupLabel: '人物品质' },
    { id: 'm:char:9', left: '赵一曼', right: '同甘共苦、不搞特殊', groupLabel: '人物品质' },
  ];

  const storyPairs: MatchPair[] = [
    { id: 'm:st:1', left: '《丑小鸭》', right: '《安徒生童话》（丹麦）', groupLabel: '快乐读书吧' },
    { id: 'm:st:2', left: '《一粒种子》', right: '《稻草人》（叶圣陶）', groupLabel: '快乐读书吧' },
    { id: 'm:st:3', left: '《白雪公主》', right: '《格林童话》（德国）', groupLabel: '快乐读书吧' },
    { id: 'm:st:4', left: '《飞鸟集》', right: '泰戈尔（印度）', groupLabel: '文学常识' },
    { id: 'm:st:5', left: '《大青树下的小学》', right: '团结友爱', groupLabel: '课文特点' },
    { id: 'm:st:6', left: '《富饶的西沙群岛》', right: '风景优美、物产丰富', groupLabel: '课文特点' },
    { id: 'm:st:7', left: '《海滨小城》', right: '又美丽又整洁', groupLabel: '课文特点' },
    { id: 'm:st:8', left: '《香港，璀璨的明珠》', right: '贸易港、美食天堂', groupLabel: '课文特点' },
  ];

  const patternPairs: MatchPair[] = [
    { id: 'm:pt:1', left: '摇头晃脑', right: '二四含身体部位', groupLabel: '词语结构' },
    { id: 'm:pt:2', left: '面红耳赤', right: '一三含身体部位', groupLabel: '词语结构' },
    { id: 'm:pt:3', left: '金光闪闪', right: 'ABCC 式', groupLabel: '词语结构' },
    { id: 'm:pt:4', left: '静悄悄', right: 'ABB 式', groupLabel: '词语结构' },
    { id: 'm:pt:5', left: '频频点头', right: 'AABC 式', groupLabel: '词语结构' },
    { id: 'm:pt:6', left: '自言自语', right: 'ABAC 式', groupLabel: '词语结构' },
    { id: 'm:pt:7', left: '春暖花开', right: '形容春天', groupLabel: '四季词语' },
    { id: 'm:pt:8', left: '层林尽染', right: '形容秋天', groupLabel: '四季词语' },
    { id: 'm:pt:9', left: '天寒地冻', right: '形容冬天', groupLabel: '四季词语' },
    { id: 'm:pt:10', left: '骄阳似火', right: '形容夏天', groupLabel: '四季词语' },
  ];

  const radicalPairs: MatchPair[] = [
    { id: 'm:rd:1', left: '咬、叼、嚼、咽', right: '口字旁 · 与吃有关', groupLabel: '偏旁归类' },
    { id: 'm:rd:2', left: '叫、喊、嚷、吼', right: '口字旁 · 与叫唤有关', groupLabel: '偏旁归类' },
    { id: 'm:rd:3', left: '啪、哗、吱、嗡', right: '口字旁 · 与声音有关', groupLabel: '偏旁归类' },
    { id: 'm:rd:4', left: '嘿、呢、吗、啊', right: '口字旁 · 与语气有关', groupLabel: '偏旁归类' },
    { id: 'm:rd:5', left: '鲤鱼、鲫鱼、鲨鱼', right: '鱼字旁 · 与鱼有关', groupLabel: '偏旁归类' },
    { id: 'm:rd:6', left: '田螺、蝌蚪、螃蟹', right: '虫字旁 · 与虫有关', groupLabel: '偏旁归类' },
    { id: 'm:rd:7', left: '睁眼、眨眼、瞅见', right: '目字旁 · 与眼睛有关', groupLabel: '偏旁归类' },
  ];

  if (theme === 'characters') return shuffle(charPairs).slice(0, 6);
  if (theme === 'stories') return shuffle(storyPairs).slice(0, 6);
  if (theme === 'patterns') return shuffle(patternPairs).slice(0, 6);
  if (theme === 'radicals') return shuffle(radicalPairs).slice(0, 6);
  return shuffle([
    ...shuffle(charPairs).slice(0, 2),
    ...shuffle(storyPairs).slice(0, 2),
    ...shuffle(patternPairs).slice(0, 1),
    ...shuffle(radicalPairs).slice(0, 1),
  ]);
}
