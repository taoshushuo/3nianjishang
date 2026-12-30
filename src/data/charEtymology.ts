export type EtymologyCategory = '象形' | '指事' | '会意' | '形声';

export interface ScriptGlyph {
  /** SVG 路径/形状指令，坐标系 0 0 100 100 */
  paths: string[];
  /** 可选圆形（如太阳圆心、眼睛瞳孔、铜粒） */
  circles?: { cx: number; cy: number; r: number; fill?: boolean }[];
  /** 说明标签（如“未见甲骨”或“早期合体”） */
  note?: string;
}

export interface CharPart {
  radical: string;
  role: string;
}

export interface CharEtymology {
  char: string;
  pinyin: string;
  category: EtymologyCategory;
  /** 来源板块提示 */
  sourceTag: '多音字' | '形近字' | '必考词';
  /** 造字理据（简明易懂） */
  origin: string;
  /** 从甲骨文/金文到现代楷书的演变要点 */
  evolutionNote: string;
  /** 构字部件拆解（会意/形声常用） */
  parts?: CharPart[];
  /** 商代甲骨文矢量图（如商代未见独立合体字则为空，页面诚实标注） */
  oracle?: ScriptGlyph;
  /** 西周金文矢量图 */
  bronze?: ScriptGlyph;
  /** 甲骨文阶段若不存在时的诚实说明 */
  oracleNote?: string;
  /** 金文阶段若不存在时的诚实说明 */
  bronzeNote?: string;
  /** 常见代表词 */
  sampleWord: string;
}

export const CHAR_ETYMOLOGY_LIST: CharEtymology[] = [
  // ================= 象形字 (12) =================
  {
    char: '大',
    pinyin: 'dà / dài',
    category: '象形',
    sourceTag: '多音字',
    sampleWord: '大家 · 大夫',
    origin: '像一个正面站立、张开双臂双腿的成年人，本义指“高大、成年人”。',
    evolutionNote: '甲骨文用尖瘦线条勾出人形，金文把头部与手臂画得更饱满，楷书简化成“横、撇、捺”三笔。',
    oracle: {
      paths: [
        'M 50 16 L 50 56',
        'M 50 30 L 22 44',
        'M 50 30 L 78 44',
        'M 50 56 L 26 84',
        'M 50 56 L 74 84',
      ],
      circles: [{ cx: 50, cy: 19, r: 4, fill: true }],
    },
    bronze: {
      paths: [
        'M 50 16 C 50 34, 50 48, 50 56',
        'M 22 42 C 32 30, 68 30, 78 42',
        'M 50 54 C 42 66, 34 76, 24 85',
        'M 50 54 C 58 66, 66 76, 76 85',
      ],
      circles: [{ cx: 50, cy: 20, r: 6, fill: true }],
    },
  },
  {
    char: '羽',
    pinyin: 'yǔ',
    category: '象形',
    sourceTag: '形近字',
    sampleWord: '羽毛 · 羽翼',
    origin: '并列画出两片下垂的鸟类羽毛，细斜线描绘出羽片纹理。',
    evolutionNote: '甲骨文和金文都很像两片飘逸的长羽，楷书规整为左右对称的两个“习”形部件。',
    oracle: {
      paths: [
        'M 42 20 C 44 44, 34 68, 22 82',
        'M 40 34 L 25 38',
        'M 38 48 L 22 52',
        'M 34 62 L 19 66',
        'M 78 20 C 80 44, 70 68, 58 82',
        'M 76 34 L 61 38',
        'M 74 48 L 58 52',
        'M 70 62 L 55 66',
      ],
    },
    bronze: {
      paths: [
        'M 24 24 C 40 20, 46 38, 42 78',
        'M 38 38 L 23 45',
        'M 38 54 L 23 62',
        'M 58 24 C 74 20, 80 38, 76 78',
        'M 72 38 L 57 45',
        'M 72 54 L 57 62',
      ],
    },
  },
  {
    char: '角',
    pinyin: 'jiǎo / jué',
    category: '象形',
    sourceTag: '多音字',
    sampleWord: '牛角 · 角色',
    origin: '像一只尖弯的动物兽角，中间的横纹表现角的天然节理。',
    evolutionNote: '甲骨文尖角斜指上方，金文竖起并加上横格纹，楷书演变成上“⺈”下“用”的字形。',
    oracle: {
      paths: [
        'M 34 80 C 30 56, 36 30, 62 16',
        'M 54 80 C 52 58, 58 34, 62 16',
        'M 35 64 L 53 60',
        'M 36 48 L 55 44',
        'M 42 34 L 58 30',
        'M 34 80 L 54 80',
      ],
    },
    bronze: {
      paths: [
        'M 36 82 C 30 58, 36 32, 50 16 C 64 32, 70 58, 64 82 Z',
        'M 35 46 L 65 46',
        'M 35 62 L 65 62',
        'M 50 46 L 50 82',
      ],
    },
  },
  {
    char: '骨',
    pinyin: 'gǔ / gū',
    category: '象形',
    sourceTag: '多音字',
    sampleWord: '骨头 · 一骨碌',
    origin: '甲骨文画的是动物骨头关节相连的样子，金文在下面加了“肉（月）”表示带肉的骨架。',
    evolutionNote: '从独体象形骨节发展为上“冎”下“月”的合体字，一看就知道与身体有关。',
    parts: [
      { radical: '冎', role: '象骨节相连之形' },
      { radical: '月（肉）', role: '表示肌肉骨骼相连' },
    ],
    oracle: {
      paths: [
        'M 40 20 L 60 20 L 58 44 L 42 44 Z',
        'M 28 44 L 72 44',
        'M 32 44 L 32 56',
        'M 68 44 L 68 56',
        'M 44 44 L 44 76',
        'M 56 44 L 56 76',
        'M 38 78 L 62 78',
      ],
    },
    bronze: {
      paths: [
        'M 38 18 L 62 18 L 60 38 L 40 38 Z',
        'M 26 40 L 74 40',
        'M 26 40 L 26 52',
        'M 74 40 L 74 52',
        'M 38 52 L 62 52 L 62 84 C 54 84, 46 84, 38 84 Z',
        'M 40 66 L 60 66',
      ],
    },
  },
  {
    char: '鱼',
    pinyin: 'yú',
    category: '象形',
    sourceTag: '必考词',
    sampleWord: '捕鱼 · 鲤鱼',
    origin: '竖着画一条游鱼：尖尖的鱼头、带鳞纹的鱼身，底部是张开的分叉鱼尾。',
    evolutionNote: '甲骨文像一幅生动的鱼形简笔画；金文线条更圆浑，楷书把鱼尾规整成底部的“一”横。',
    oracle: {
      paths: [
        'M 50 16 L 66 36 C 72 50, 66 64, 50 74 C 34 64, 28 50, 34 36 Z',
        'M 36 44 L 64 44',
        'M 35 56 L 65 56',
        'M 50 36 L 50 68',
        'M 50 74 L 34 86',
        'M 50 74 L 66 86',
      ],
      circles: [{ cx: 50, cy: 29, r: 3, fill: true }],
    },
    bronze: {
      paths: [
        'M 50 16 L 68 34 L 64 64 L 50 74 L 36 64 L 32 34 Z',
        'M 34 46 L 66 46',
        'M 36 58 L 64 58',
        'M 50 36 L 50 72',
        'M 42 74 L 30 85 L 50 78 L 70 85 L 58 74',
      ],
    },
  },
  {
    char: '目',
    pinyin: 'mù',
    category: '象形',
    sourceTag: '必考词',
    sampleWord: '怒目圆睁 · 耳闻目睹',
    origin: '画的是一只横着的眼睛，外面是眼眶轮廓，中间的圆点代表黑眼珠。',
    evolutionNote: '古字是横着的眼睛；后来为了排版美观，金文后期到小篆把它竖了起来，成了今天的“目”。',
    oracle: {
      paths: [
        'M 16 50 C 32 30, 68 30, 84 50 C 68 70, 32 70, 16 50 Z',
      ],
      circles: [{ cx: 50, cy: 50, r: 10 }],
    },
    bronze: {
      paths: [
        'M 34 18 L 66 18 L 66 82 L 34 82 Z',
        'M 36 38 C 46 32, 54 32, 64 38',
        'M 36 62 C 46 68, 54 68, 64 62',
      ],
      circles: [{ cx: 50, cy: 50, r: 7, fill: true }],
    },
  },
  {
    char: '手',
    pinyin: 'shǒu',
    category: '象形',
    sourceTag: '必考词',
    sampleWord: '手术 · 手指',
    origin: '画一只张开五指的手掌与手腕，清晰呈现出手指舒展的姿态。',
    evolutionNote: '金文把五指画成左右对称的叉形，楷书将指头拉平成两横，手腕弯成竖钩。',
    oracle: {
      paths: [
        'M 50 86 L 50 32',
        'M 50 56 L 26 42',
        'M 50 44 L 30 24',
        'M 50 56 L 74 42',
        'M 50 44 L 70 24',
        'M 50 32 L 50 16',
      ],
    },
    bronze: {
      paths: [
        'M 50 84 C 50 62, 50 44, 50 20',
        'M 50 58 C 36 58, 28 50, 22 38',
        'M 50 40 C 38 38, 30 30, 26 18',
        'M 50 58 C 64 58, 72 50, 78 38',
        'M 50 40 C 62 38, 70 30, 74 18',
      ],
    },
  },
  {
    char: '心',
    pinyin: 'xīn',
    category: '象形',
    sourceTag: '必考词',
    sampleWord: '恒心 · 诚心',
    origin: '模拟人类心脏的轮廓与内部心室线条，后来引申为思想与情感。',
    evolutionNote: '甲骨文像一颗立着的心脏，金文逐渐倾斜舒展，楷书凝练为“卧钩与三点”。',
    oracle: {
      paths: [
        'M 50 20 C 70 22, 74 52, 52 80 C 30 56, 28 32, 42 22',
        'M 48 34 C 52 46, 52 56, 48 66',
        'M 44 20 L 40 14',
        'M 56 20 L 62 14',
      ],
    },
    bronze: {
      paths: [
        'M 26 42 C 26 70, 56 80, 76 62 C 80 54, 72 40, 62 34',
        'M 44 28 C 44 42, 48 52, 56 58',
        'M 22 50 L 18 60',
        'M 78 40 L 84 48',
      ],
    },
  },
  {
    char: '门',
    pinyin: 'mén',
    category: '象形',
    sourceTag: '必考词',
    sampleWord: '门板 · 门口',
    origin: '正面画出左右两扇对开的木门，中间留出供人进出的缝隙。',
    evolutionNote: '繁体“門”完整保留了两扇门扉的对称结构，简化字“门”勾勒出简洁的门框轮廓。',
    oracle: {
      paths: [
        'M 22 22 L 44 22 L 44 82 L 22 82 Z',
        'M 22 42 L 44 42',
        'M 22 62 L 44 62',
        'M 56 22 L 78 22 L 78 82 L 56 82 Z',
        'M 56 42 L 78 42',
        'M 56 62 L 78 62',
      ],
    },
    bronze: {
      paths: [
        'M 20 20 L 44 20 L 44 82 L 20 82 Z',
        'M 20 38 L 44 38',
        'M 20 56 L 44 56',
        'M 56 20 L 80 20 L 80 82 L 56 82 Z',
        'M 56 38 L 80 38',
        'M 56 56 L 80 56',
      ],
    },
  },
  {
    char: '牙',
    pinyin: 'yá',
    category: '象形',
    sourceTag: '必考词',
    sampleWord: '牙齿 · 牙刷',
    origin: '生动画出上下两颗交错咬合的尖利臼齿，强调牙齿咬合的锋利特征。',
    evolutionNote: '甲骨文像上下错开的尖牙，金文加稳底部底座，楷书整理成四笔方正字形。',
    oracle: {
      paths: [
        'M 28 24 C 34 46, 52 54, 72 28',
        'M 28 74 C 46 46, 64 46, 72 74',
        'M 28 24 L 28 42',
        'M 72 56 L 72 74',
      ],
    },
    bronze: {
      paths: [
        'M 28 22 L 72 22',
        'M 34 22 L 34 52 L 66 52 L 66 80',
        'M 66 22 L 66 36',
        'M 56 52 L 30 78',
      ],
    },
  },
  {
    char: '齿',
    pinyin: 'chǐ',
    category: '象形',
    sourceTag: '必考词',
    sampleWord: '牙齿 · 齿痕',
    origin: '甲骨文像张开的嘴巴里露出上下整齐的门牙，金文在上方添了“止”作声符。',
    evolutionNote: '从纯象形演变出“上止下齿”的形声结构，繁体“齒”还能一眼看见排排牙齿。',
    parts: [
      { radical: '止', role: '表音（古音近 zhǐ/chǐ）' },
      { radical: '口与牙形', role: '象张口露齿' },
    ],
    oracle: {
      paths: [
        'M 24 38 L 76 38 L 72 80 L 28 80 Z',
        'M 26 58 L 74 58',
        'M 40 38 L 40 58',
        'M 60 38 L 60 58',
        'M 40 58 L 40 80',
        'M 60 58 L 60 80',
      ],
    },
    bronze: {
      paths: [
        'M 50 14 L 50 32',
        'M 50 22 L 64 22',
        'M 32 32 L 68 32',
        'M 24 42 L 76 42 L 72 82 L 28 82 Z',
        'M 26 62 L 74 62',
        'M 42 42 L 42 82',
        'M 58 42 L 58 82',
      ],
    },
  },
  {
    char: '石',
    pinyin: 'shí',
    category: '象形',
    sourceTag: '必考词',
    sampleWord: '石径 · 石头',
    origin: '上方一横一撇画出陡峭的山崖，下方方框表示山崖下坠落的一块大岩石。',
    evolutionNote: '甲骨文和金文的构形几乎一脉相承，三千年里模样变化极小，是最容易认的古汉字之一。',
    oracle: {
      paths: [
        'M 26 22 L 76 22',
        'M 26 22 L 20 82',
        'M 42 46 L 72 46 L 70 74 L 44 74 Z',
      ],
    },
    bronze: {
      paths: [
        'M 24 22 L 78 22',
        'M 24 22 C 22 48, 20 68, 18 82',
        'M 40 44 C 52 40, 66 42, 74 48 L 72 74 C 60 78, 46 78, 40 72 Z',
      ],
    },
  },
  {
    char: '田',
    pinyin: 'tián',
    category: '象形',
    sourceTag: '必考词',
    sampleWord: '田螺 · 田野',
    origin: '像一块四面围起、被纵横田埂整齐划分开的农田。',
    evolutionNote: '从商代甲骨文一直到今天的楷书，“田”的外框加十字田埂几乎没有变化。',
    oracle: {
      paths: [
        'M 24 24 L 76 24 L 76 76 L 24 76 Z',
        'M 50 24 L 50 76',
        'M 24 50 L 76 50',
      ],
    },
    bronze: {
      paths: [
        'M 22 22 L 78 22 L 78 78 L 22 78 Z',
        'M 50 22 L 50 78',
        'M 22 50 L 78 50',
      ],
    },
  },

  // ================= 指事字 (4) =================
  {
    char: '中',
    pinyin: 'zhōng / zhòng',
    category: '指事',
    sourceTag: '多音字',
    sampleWord: '中间 · 百发百中',
    origin: '竖画是一根插地的旗杆，上下飘着旗带，正中的圆圈明确指出“居中”的位置。',
    evolutionNote: '金文简化了多余旗带，楷书将旗杆与正中圆圈演变成方框加一竖。',
    oracle: {
      paths: [
        'M 50 14 L 50 86',
        'M 50 18 C 60 12, 64 22, 68 18',
        'M 50 82 C 40 88, 36 78, 32 82',
      ],
      circles: [{ cx: 50, cy: 50, r: 13 }],
    },
    bronze: {
      paths: [
        'M 50 14 L 50 86',
        'M 30 38 L 70 38 L 70 62 L 30 62 Z',
      ],
    },
  },
  {
    char: '末',
    pinyin: 'mò',
    category: '指事',
    sourceTag: '形近字',
    sampleWord: '周末 · 末日',
    origin: '画一棵大树（木），在树梢最高处加一长横，专门标示“树木的顶端、尽头”。',
    evolutionNote: '与“未”长得很像！记住指事位置：“末”上横长（标在树梢），所以是“末尾”。',
    oracle: {
      paths: [
        'M 50 18 L 50 84',
        'M 24 22 L 76 22',
        'M 50 40 L 26 24',
        'M 50 40 L 74 24',
        'M 50 56 L 26 78',
        'M 50 56 L 74 78',
      ],
    },
    bronze: {
      paths: [
        'M 50 18 L 50 84',
        'M 22 28 L 78 28',
        'M 28 46 L 72 46',
        'M 50 46 L 26 78',
        'M 50 46 L 74 78',
      ],
    },
  },
  {
    char: '未',
    pinyin: 'wèi',
    category: '指事',
    sourceTag: '形近字',
    sampleWord: '未来 · 从未',
    origin: '画一棵大树（木），在上方添一短横表示枝叶重重叠叠、滋味还未散尽，引申为“将来、还没有”。',
    evolutionNote: '上横短代表嫩枝刚长、尚未长到尽头，刚好和上横长的“末”形成一组完美辨析！',
    oracle: {
      paths: [
        'M 50 18 L 50 84',
        'M 50 34 L 26 20',
        'M 50 34 L 74 20',
        'M 50 48 L 24 38',
        'M 50 48 L 76 38',
        'M 50 58 L 28 80',
        'M 50 58 L 72 80',
      ],
    },
    bronze: {
      paths: [
        'M 50 18 L 50 84',
        'M 34 30 L 66 30',
        'M 22 48 L 78 48',
        'M 50 48 L 26 80',
        'M 50 48 L 74 80',
      ],
    },
  },
  {
    char: '少',
    pinyin: 'shào / shǎo',
    category: '指事',
    sourceTag: '多音字',
    sampleWord: '少年 · 多少',
    origin: '原本是表示微粒细小的三点（小），再额外添上一撇点，强调数量“更少”。',
    evolutionNote: '由三点扩成四笔，楷书把右下新增的斜撇拉长托住上面的“小”。',
    oracle: {
      paths: [
        'M 50 26 L 50 34',
        'M 34 38 L 30 48',
        'M 66 38 L 70 48',
        'M 52 54 L 46 66',
      ],
      circles: [
        { cx: 50, cy: 26, r: 2.5, fill: true },
        { cx: 34, cy: 40, r: 2.5, fill: true },
        { cx: 66, cy: 40, r: 2.5, fill: true },
        { cx: 50, cy: 64, r: 2.5, fill: true },
      ],
    },
    bronze: {
      paths: [
        'M 50 20 L 50 46',
        'M 32 34 L 26 48',
        'M 68 34 L 74 48',
        'M 66 50 C 56 64, 42 74, 24 82',
      ],
    },
  },

  // ================= 会意字 (12) =================
  {
    char: '朝',
    pinyin: 'zhāo / cháo',
    category: '会意',
    sourceTag: '多音字',
    sampleWord: '朝阳 · 朝代',
    origin: '太阳（日）从茂盛的草丛中缓缓升起，右侧还挂着一弯将隐的残月，合起来就是“清晨、朝阳”。',
    evolutionNote: '甲骨文画面感极强，日月同辉写尽黎明；楷书左边保留“十日十”，右边“月”规整定型。',
    parts: [
      { radical: '日+草丛', role: '旭日初升' },
      { radical: '月', role: '残月未落' },
    ],
    oracle: {
      paths: [
        'M 20 32 L 32 22 L 42 32',
        'M 20 74 L 32 82 L 42 74',
        'M 70 26 C 58 40, 58 62, 70 76 C 66 60, 66 42, 70 26 Z',
      ],
      circles: [{ cx: 32, cy: 52, r: 12 }],
    },
    bronze: {
      paths: [
        'M 32 18 L 32 84',
        'M 18 32 L 46 32',
        'M 20 42 L 44 42 L 44 62 L 20 62 Z',
        'M 18 72 L 46 72',
        'M 62 24 L 78 24 L 78 78 L 62 78 Z',
        'M 62 44 L 78 44',
        'M 62 60 L 78 60',
      ],
    },
  },
  {
    char: '及',
    pinyin: 'jí',
    category: '会意',
    sourceTag: '形近字',
    sampleWord: '及时 · 来得及',
    origin: '左边是一个向前走的人，右边是一只从身后伸出的手（又），紧紧抓住了他，表示“追上、赶及”。',
    evolutionNote: '理解了“手追上人”的画面，就不会再和带木字旁的“极（北极）”弄混了！',
    parts: [
      { radical: '人', role: '前面行走的人' },
      { radical: '又（手）', role: '从后追赶抓住的手' },
    ],
    oracle: {
      paths: [
        'M 38 22 C 30 38, 28 54, 34 80',
        'M 34 38 L 22 52',
        'M 74 36 C 62 44, 50 48, 38 44',
        'M 58 44 L 54 78',
      ],
    },
    bronze: {
      paths: [
        'M 38 20 C 30 38, 28 58, 32 80',
        'M 36 40 L 22 58',
        'M 42 36 C 56 36, 66 44, 62 60 C 56 70, 44 74, 38 78',
        'M 42 48 L 68 80',
      ],
    },
  },
  {
    char: '系',
    pinyin: 'xì / jì',
    category: '会意',
    sourceTag: '多音字',
    sampleWord: '关系 · 系鞋带',
    origin: '上方是一只手（丿），下面垂挂着一束打结相连的丝线（丝），表示“连接、捆系”。',
    evolutionNote: '“手提丝线”既能引申出抽象的“关系（xì）”，也能表示具体动作“系鞋带（jì）”。',
    parts: [
      { radical: '丿（手）', role: '手提动作' },
      { radical: '丝', role: '垂挂的丝线' },
    ],
    oracle: {
      paths: [
        'M 34 18 C 46 22, 58 26, 66 20',
        'M 50 24 L 40 38 L 60 44 L 38 58 L 62 64 L 50 72',
        'M 50 72 L 50 86',
        'M 40 78 L 32 86',
        'M 60 78 L 68 86',
      ],
    },
    bronze: {
      paths: [
        'M 64 16 C 52 22, 38 24, 28 24',
        'M 48 24 L 36 38 L 60 42 L 34 56 L 62 62 L 50 72',
        'M 50 72 L 50 86',
        'M 38 76 L 28 84',
        'M 62 76 L 72 84',
      ],
    },
  },
  {
    char: '寒',
    pinyin: 'hán',
    category: '会意',
    sourceTag: '形近字',
    sampleWord: '寒冷 · 寒假',
    origin: '房屋（宀）里，一个人缩在厚厚的草堆中取暖，脚下还凝结着两块冰（冫），一眼看懂“天寒地冻”。',
    evolutionNote: '楷书底部保留的那两点，正是商周古字里代表冰雪的“冫”！',
    parts: [
      { radical: '宀', role: '屋顶避风' },
      { radical: '艹与人', role: '裹草御寒' },
      { radical: '冫', role: '冰霜寒气' },
    ],
    oracle: {
      paths: [
        'M 22 32 L 50 16 L 78 32',
        'M 26 42 L 74 42',
        'M 50 32 L 50 64',
        'M 34 38 L 34 56',
        'M 66 38 L 66 56',
        'M 50 56 L 34 68',
        'M 50 56 L 66 68',
        'M 38 74 L 46 78',
        'M 54 74 L 62 78',
      ],
    },
    bronze: {
      paths: [
        'M 20 34 L 20 24 L 50 14 L 80 24 L 80 34',
        'M 28 42 L 72 42',
        'M 28 54 L 72 54',
        'M 38 34 L 38 62',
        'M 62 34 L 62 62',
        'M 50 62 L 30 74',
        'M 50 62 L 70 74',
        'M 42 74 L 56 78',
        'M 40 82 L 58 86',
      ],
    },
  },
  {
    char: '族',
    pinyin: 'zú',
    category: '会意',
    sourceTag: '形近字',
    sampleWord: '民族 · 汉族',
    origin: '飘扬的旗帜（㫃）下面放着一支利箭（矢），表示同一旗号下共同行动的氏族部落。',
    evolutionNote: '看清右边是“矢（箭）”，就能轻松与右为“氏变形”的“旅（旅行）”区分！',
    parts: [
      { radical: '方（㫃）', role: '部落旗帜' },
      { radical: '矢', role: '箭头利箭' },
    ],
    oracle: {
      paths: [
        'M 30 16 L 30 82',
        'M 30 22 C 42 20, 50 28, 44 38 C 38 44, 30 42, 30 42',
        'M 66 36 L 66 80',
        'M 56 46 L 66 34 L 76 46',
        'M 58 68 L 66 78 L 74 68',
      ],
    },
    bronze: {
      paths: [
        'M 28 18 L 28 82',
        'M 28 24 C 42 22, 48 32, 40 42',
        'M 66 34 L 66 80',
        'M 54 46 L 66 32 L 78 46',
        'M 52 60 L 80 60',
        'M 66 60 L 52 80',
        'M 66 60 L 80 80',
      ],
    },
  },
  {
    char: '旅',
    pinyin: 'lǚ',
    category: '会意',
    sourceTag: '形近字',
    sampleWord: '旅行 · 旅游',
    origin: '飘扬的旗帜（㫃）下面跟着两个并肩行走的人（从），本义是结队出征，引申为“旅行”。',
    evolutionNote: '右边原本是“两人随行”的简形，所以和外出游玩、旅行有关。',
    parts: [
      { radical: '方（㫃）', role: '引路旗帜' },
      { radical: '二人（从）', role: '结伴同行的人' },
    ],
    oracle: {
      paths: [
        'M 28 16 L 28 82',
        'M 28 22 C 44 20, 50 30, 42 40',
        'M 60 36 L 54 58 L 48 76',
        'M 54 54 L 62 68',
        'M 76 38 L 70 60 L 64 78',
        'M 70 56 L 78 70',
      ],
    },
    bronze: {
      paths: [
        'M 26 18 L 26 82',
        'M 26 24 C 44 20, 50 32, 42 44',
        'M 58 32 L 76 32',
        'M 58 46 C 64 56, 60 70, 52 82',
        'M 72 44 C 72 60, 74 72, 82 82',
      ],
    },
  },
  {
    char: '孝',
    pinyin: 'xiào',
    category: '会意',
    sourceTag: '形近字',
    sampleWord: '孝顺 · 孝心',
    origin: '上面是一位驼背拄杖的老人（耂），下面是一个张开双臂搀扶的孩子（子），形象写出“孝顺长辈”。',
    evolutionNote: '对比“考”：下面有“子”搀扶就是“孝（孝顺）”；下面换成“丂”就是“考（考试）”。',
    parts: [
      { radical: '耂', role: '年长的老人' },
      { radical: '子', role: '敬爱搀扶的晚辈' },
    ],
    oracle: {
      paths: [
        'M 50 16 L 50 40',
        'M 32 30 L 68 30',
        'M 64 18 C 48 34, 34 46, 22 56',
        'M 50 56 L 50 84',
        'M 36 66 L 64 66',
      ],
      circles: [{ cx: 50, cy: 52, r: 5, fill: true }],
    },
    bronze: {
      paths: [
        'M 50 16 L 50 38',
        'M 30 30 L 70 30',
        'M 66 20 C 52 34, 36 46, 22 56',
        'M 42 52 L 58 52 L 50 64 L 50 84',
        'M 32 68 L 68 68',
      ],
    },
  },
  {
    char: '登',
    pinyin: 'dēng',
    category: '会意',
    sourceTag: '形近字',
    sampleWord: '登记 · 登山',
    origin: '上面是左右两只脚印（癶）踩阶而上，中间双手端起盛满食物的礼器（豆），表示“登上、进献”。',
    evolutionNote: '加目字旁变成“瞪（瞪眼）”，不加目字旁就是攀登、登记的“登”。',
    parts: [
      { radical: '癶', role: '迈步向上的双脚' },
      { radical: '豆', role: '高脚器皿' },
    ],
    oracle: {
      paths: [
        'M 36 18 L 28 32',
        'M 64 18 L 72 32',
        'M 38 40 L 62 40 L 58 58 L 42 58 Z',
        'M 50 58 L 50 76',
        'M 32 78 L 68 78',
      ],
    },
    bronze: {
      paths: [
        'M 38 16 L 26 32',
        'M 62 16 L 74 32',
        'M 34 38 L 66 38',
        'M 38 48 L 62 48 L 62 62 L 38 62 Z',
        'M 50 62 L 50 78',
        'M 30 80 L 70 80',
      ],
    },
  },
  {
    char: '金',
    pinyin: 'jīn',
    category: '会意',
    sourceTag: '必考词',
    sampleWord: '金黄 · 金属',
    origin: '上方尖顶象征地面覆盖，中间“土”形表矿脉，左右两点是埋藏在泥土里的闪烁金属矿粒。',
    evolutionNote: '“土里藏着两点闪光的矿”，一眼记牢金字为什么有两个点！',
    parts: [
      { radical: '亼', role: '覆盖的土丘' },
      { radical: '土', role: '矿层大地' },
      { radical: '两点', role: '金属矿粒' },
    ],
    oracle: {
      paths: [
        'M 22 40 L 50 18 L 78 40',
        'M 50 38 L 50 78',
        'M 34 56 L 66 56',
        'M 28 78 L 72 78',
      ],
      circles: [
        { cx: 34, cy: 68, r: 3.5, fill: true },
        { cx: 66, cy: 68, r: 3.5, fill: true },
      ],
    },
    bronze: {
      paths: [
        'M 20 42 L 50 16 L 80 42',
        'M 38 44 L 62 44',
        'M 50 44 L 50 78',
        'M 34 58 L 66 58',
        'M 26 78 L 74 78',
      ],
      circles: [
        { cx: 32, cy: 68, r: 4, fill: true },
        { cx: 68, cy: 68, r: 4, fill: true },
      ],
    },
  },
  {
    char: '战',
    pinyin: 'zhàn',
    category: '形声',
    sourceTag: '形近字',
    sampleWord: '战斗 · 战士',
    origin: '右边是锋利的长柄兵器“戈”表意，左边“单（占）”在古字里既表声也像带叉的古代武器。',
    evolutionNote: '看到右边“戈”，就知道与兵器、战斗有关；不要与米字旁的“粘”混在一起。',
    parts: [
      { radical: '占（单）', role: '表音（古形近叉器）' },
      { radical: '戈', role: '长柄兵器（表意）' },
    ],
    oracle: {
      paths: [
        'M 30 22 L 30 78',
        'M 20 34 L 40 34',
        'M 22 46 L 38 46 L 38 62 L 22 62 Z',
        'M 64 16 L 64 82',
        'M 50 38 L 80 38',
        'M 64 56 L 78 68',
      ],
    },
    bronze: {
      paths: [
        'M 32 20 L 32 80',
        'M 22 36 L 42 36 L 42 54 L 22 54 Z',
        'M 20 68 L 44 68',
        'M 62 16 C 62 44, 66 66, 78 82',
        'M 50 38 L 80 38',
        'M 78 52 L 58 76',
      ],
    },
  },
  {
    char: '盛',
    pinyin: 'shèng / chéng',
    category: '形声',
    sourceTag: '多音字',
    sampleWord: '盛开 · 盛饭',
    origin: '底下的“皿”是盛放食物的大盘子（表意），上面的“成”表示圆满充足并提示读音。',
    evolutionNote: '“盘里装得满满的”，所以既能读“盛饭（chéng）”，也能引申为“盛开、丰盛（shèng）”。',
    parts: [
      { radical: '成', role: '表音兼“满、成”义' },
      { radical: '皿', role: '器皿碗盘（表意）' },
    ],
    bronzeNote: '商代常见单字“皿”，西周金文起合体为上“成”下“皿”。',
    oracleNote: '商代甲骨文尚未见“盛”合体，多用单字“皿”表示器皿。',
    bronze: {
      paths: [
        'M 30 22 L 70 22',
        'M 32 22 L 32 50',
        'M 32 36 L 46 36 L 46 50',
        'M 58 14 C 58 32, 64 46, 74 54',
        'M 22 60 L 78 60 L 72 80 L 28 80 Z',
        'M 42 60 L 42 80',
        'M 58 60 L 58 80',
      ],
    },
  },
  {
    char: '舍',
    pinyin: 'shě / shè',
    category: '象形',
    sourceTag: '多音字',
    sampleWord: '校舍 · 舍得',
    origin: '上方尖顶是盖好的屋顶，中间横梁立柱支撑，下面方框像屋基或入口，本义是“房屋、居所”。',
    evolutionNote: '古字像一座简朴的小茅屋，所以“宿舍、校舍”都用“舍（shè）”。',
    bronze: {
      paths: [
        'M 20 38 L 50 16 L 80 38',
        'M 50 26 L 50 60',
        'M 32 46 L 68 46',
        'M 32 60 L 68 60 L 68 82 L 32 82 Z',
      ],
    },
    oracleNote: '甲骨文多见近似“余”的茅屋构形，西周金文逐渐定型为“舍”。',
  },

  // ================= 形声字（含经典形近对比 4 字） =================
  {
    char: '晴',
    pinyin: 'qíng',
    category: '形声',
    sourceTag: '形近字',
    sampleWord: '晴天 · 晴朗',
    origin: '左边的“日”表示太阳（意符），右边的“青”提示读音（声符），雨停日出天空青朗就是“晴”。',
    evolutionNote: '合体形声字出现较晚，记住“太阳出来才放晴”，就不会和目字旁的“睛”混淆。',
    parts: [
      { radical: '日', role: '表意（太阳、天气）' },
      { radical: '青', role: '表音（qīng → qíng）' },
    ],
    oracleNote: '“晴”为后起合体形声字，商代甲骨文仅单见“日”与“青”部件。',
    bronzeNote: '左“日”右“青”结构定型于战国至秦汉时期。',
  },
  {
    char: '睛',
    pinyin: 'jīng',
    category: '形声',
    sourceTag: '形近字',
    sampleWord: '眼睛 · 定睛',
    origin: '左边的“目”代表眼睛（意符），右边的“青”提示读音（声符），合起来指清澈明亮的眼珠。',
    evolutionNote: '与“晴”同声不同旁：看天空太阳用“日（晴）”，看人眼瞳用“目（睛）”。',
    parts: [
      { radical: '目', role: '表意（眼睛）' },
      { radical: '青', role: '表音（qīng → jīng）' },
    ],
    oracleNote: '“睛”为后起合体形声字，商代甲骨文仅见“目”（横眼形）。',
    bronzeNote: '左“目”右“青”结构定型于战国至秦汉时期。',
  },
  {
    char: '波',
    pinyin: 'bō',
    category: '形声',
    sourceTag: '形近字',
    sampleWord: '波浪 · 波纹',
    origin: '左边的“氵（水）”表示水面（意符），右边的“皮”提示读音，水皮起伏滚动就是“波”。',
    evolutionNote: '与“坡”共享声符“皮”：水面上翻起的是“波（氵）”，泥土上隆起的是“坡（土）”。',
    parts: [
      { radical: '氵', role: '表意（水流）' },
      { radical: '皮', role: '表音（pí → bō）' },
    ],
    oracleNote: '“波”为战国秦汉定型的形声字，甲骨文时期已见“水”部件。',
    bronzeNote: '左“水”右“皮”的合体结构在秦篆及隶书中正式定型。',
  },
  {
    char: '坡',
    pinyin: 'pō',
    category: '形声',
    sourceTag: '形近字',
    sampleWord: '山坡 · 斜坡',
    origin: '左边的“土”表示土地（意符），右边的“皮”提示读音，倾斜隆起的土堆就是“坡”。',
    evolutionNote: '用偏旁辨析：泥土筑起“山坡”，三点水掀起“波浪”，一字不错！',
    parts: [
      { radical: '土', role: '表意（山土）' },
      { radical: '皮', role: '表音（pí → pō）' },
    ],
    oracleNote: '“坡”为后起形声字，甲骨文时期已见“土”部件（土堆形）。',
    bronzeNote: '左“土”右“皮”结构于战国至秦汉间普及定型。',
  },
];

export const CHAR_ETYMOLOGY_MAP: Record<string, CharEtymology> = CHAR_ETYMOLOGY_LIST.reduce(
  (acc, item) => {
    acc[item.char] = item;
    return acc;
  },
  {} as Record<string, CharEtymology>
);

export function getCharEtymology(char: string): CharEtymology | undefined {
  return CHAR_ETYMOLOGY_MAP[char];
}

export function getWordEtymologyChars(word: string): CharEtymology[] {
  const seen = new Set<string>();
  const list: CharEtymology[] = [];
  for (const ch of word) {
    if (!seen.has(ch) && CHAR_ETYMOLOGY_MAP[ch]) {
      seen.add(ch);
      list.push(CHAR_ETYMOLOGY_MAP[ch]);
    }
  }
  return list;
}
