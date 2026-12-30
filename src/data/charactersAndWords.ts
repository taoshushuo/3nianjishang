export interface PolyphonicItem {
  char: string;
  readings: {
    pinyin: string;
    words: string[];
    tip?: string;
  }[];
}

export interface LookalikeGroup {
  id: string;
  chars: {
    char: string;
    word: string;
    hint: string;
  }[];
}

export interface SpellingWord {
  word: string;
  pinyin: string;
}

export const POLYPHONIC_CHARS: PolyphonicItem[] = [
  {
    char: '假',
    readings: [
      { pinyin: 'jiǎ', words: ['假如', '假扮', '假装', '假牙'], tip: '“不是真的”' },
      { pinyin: 'jià', words: ['假日', '放假', '假期'], tip: '“假日”' },
    ],
  },
  {
    char: '处',
    readings: [
      { pinyin: 'chù', words: ['四处', '到处', '住处'], tip: '指“地方”' },
      { pinyin: 'chǔ', words: ['处理', '处罚', '处分'], tip: '“处理安排”' },
    ],
  },
  {
    char: '中',
    readings: [
      { pinyin: 'zhōng', words: ['中间', '中国', '中秋', '中央'], tip: '“中间”' },
      { pinyin: 'zhòng', words: ['中伤', '中弹', '百发百中', '中枪'], tip: '“受到、正好对着”' },
    ],
  },
  {
    char: '几',
    readings: [
      { pinyin: 'jī', words: ['几乎', '茶几', '窗明几净'] },
      { pinyin: 'jǐ', words: ['几何', '几个', '几百'] },
    ],
  },
  {
    char: '答',
    readings: [
      { pinyin: 'dā', words: ['答应', '答理'] },
      { pinyin: 'dá', words: ['回答', '答题'] },
    ],
  },
  {
    char: '应',
    readings: [
      { pinyin: 'yīng', words: ['应该', '应当', '应许', '应有尽有'] },
      { pinyin: 'yìng', words: ['答应', '回应', '反应', '适应', '应付'] },
    ],
  },
  {
    char: '骨',
    readings: [
      { pinyin: 'gǔ', words: ['骨头', '骨气', '骨血', '骨干'] },
      { pinyin: 'gū', words: ['一骨碌', '骨朵儿'] },
    ],
  },
  {
    char: '卷',
    readings: [
      { pinyin: 'juàn', words: ['试卷', '考卷', '画卷'], tip: '与纸有关' },
      { pinyin: 'juǎn', words: ['花卷', '卷发', '卷纸'], tip: '东西是弯的' },
    ],
  },
  {
    char: '少',
    readings: [
      { pinyin: 'shào', words: ['少年', '少女'], tip: '指“年纪轻”' },
      { pinyin: 'shǎo', words: ['多少', '少数', '缺少'], tip: '指“数量少”' },
    ],
  },
  {
    char: '冲',
    readings: [
      { pinyin: 'chōng', words: ['冲水', '冲击', '冲洗'] },
      { pinyin: 'chòng', words: ['冲着', '冲劲'] },
    ],
  },
  {
    char: '系',
    readings: [
      { pinyin: 'xì', words: ['关系', '系列', '系统'] },
      { pinyin: 'jì', words: ['系鞋带', '系扣子'] },
    ],
  },
  {
    char: '吗',
    readings: [
      { pinyin: 'ma', words: ['好吗', '是吗', '对吗'], tip: '语气助词' },
      { pinyin: 'má', words: ['干吗'] },
    ],
  },
  {
    char: '弹',
    readings: [
      { pinyin: 'dàn', words: ['子弹', '导弹'] },
      { pinyin: 'tán', words: ['弹力', '反弹'] },
    ],
  },
  {
    char: '磨',
    readings: [
      { pinyin: 'mó', words: ['磨刀', '磨练', '磨灭'] },
      { pinyin: 'mò', words: ['石磨', '磨坊', '磨面'] },
    ],
  },
  {
    char: '挑',
    readings: [
      { pinyin: 'tiāo', words: ['挑选', '挑水', '挑食'] },
      { pinyin: 'tiǎo', words: ['挑战', '挑明', '挑灯'] },
    ],
  },
  {
    char: '挨',
    readings: [
      { pinyin: 'āi', words: ['挨近', '挨挨挤挤'] },
      { pinyin: 'ái', words: ['挨打', '挨骂'] },
    ],
  },
  {
    char: '圈',
    readings: [
      { pinyin: 'quān', words: ['圆圈', '光圈'] },
      { pinyin: 'juàn', words: ['羊圈', '猪圈'] },
    ],
  },
  {
    char: '压',
    readings: [
      { pinyin: 'yā', words: ['压力', '压迫'] },
      { pinyin: 'yà', words: ['压根', '压板'] },
    ],
  },
  {
    char: '悄',
    readings: [
      { pinyin: 'qiāo', words: ['静悄悄'] },
      { pinyin: 'qiǎo', words: ['悄然'] },
    ],
  },
  {
    char: '朝',
    readings: [
      { pinyin: 'zhāo', words: ['朝阳', '朝气'] },
      { pinyin: 'cháo', words: ['朝代', '王朝'] },
    ],
  },
  {
    char: '盛',
    readings: [
      { pinyin: 'shèng', words: ['盛开', '丰盛'] },
      { pinyin: 'chéng', words: ['盛饭', '盛放'] },
    ],
  },
  {
    char: '臂',
    readings: [
      { pinyin: 'bì', words: ['手臂'] },
      { pinyin: 'bei', words: ['胳臂'] },
    ],
  },
  {
    char: '兴',
    readings: [
      { pinyin: 'xīng', words: ['兴奋', '兴旺'] },
      { pinyin: 'xìng', words: ['高兴', '兴趣'] },
    ],
  },
  {
    char: '舍',
    readings: [
      { pinyin: 'shě', words: ['舍得', '取舍', '舍己为人'] },
      { pinyin: 'shè', words: ['宿舍', '校舍'] },
    ],
  },
  {
    char: '啦',
    readings: [
      { pinyin: 'lā', words: ['啦啦队', '哗啦'] },
      { pinyin: 'la', words: ['来啦', '好啦'], tip: '语气词' },
    ],
  },
  {
    char: '角',
    readings: [
      { pinyin: 'jiǎo', words: ['牛角', '角落', '角度'] },
      { pinyin: 'jué', words: ['角色', '主角', '配角'] },
    ],
  },
  {
    char: '大',
    readings: [
      { pinyin: 'dà', words: ['大家', '大地', '大人', '大小'] },
      { pinyin: 'dài', words: ['大夫'] },
    ],
  },
  {
    char: '呢',
    readings: [
      { pinyin: 'ní', words: ['呢绒', '呢喃'] },
      { pinyin: 'ne', words: ['你呢', '好呢'] },
    ],
  },
  {
    char: '没',
    readings: [
      { pinyin: 'méi', words: ['没有', '没事', '没空'] },
      { pinyin: 'mò', words: ['沉没', '淹没', '没收'] },
    ],
  },
  {
    char: '担',
    readings: [
      { pinyin: 'dān', words: ['担心', '担任', '分担'] },
      { pinyin: 'dàn', words: ['担子', '重担'] },
    ],
  },
  {
    char: '禁',
    readings: [
      { pinyin: 'jīn', words: ['禁受', '不禁', '情不自禁'] },
      { pinyin: 'jìn', words: ['禁止', '禁令', '禁区'] },
    ],
  },
  {
    char: '还',
    readings: [
      { pinyin: 'hái', words: ['还有', '还是', '还好'] },
      { pinyin: 'huán', words: ['归还', '还乡', '还手'] },
    ],
  },
  {
    char: '抹',
    readings: [
      { pinyin: 'mā', words: ['抹布', '抹桌子', '抹脸'], tip: '擦拭、轻按' },
      { pinyin: 'mǒ', words: ['涂抹', '抹黑', '抹杀'], tip: '涂、擦去' },
      { pinyin: 'mò', words: ['抹墙', '转弯抹角', '抹不开'] },
    ],
  },
  {
    char: '差',
    readings: [
      { pinyin: 'chā', words: ['差别', '差距', '差错'], tip: '不同、不相符' },
      { pinyin: 'chà', words: ['差不多', '差劲', '差生'], tip: '不好、不够标准' },
      { pinyin: 'chāi', words: ['出差', '差事'] },
      { pinyin: 'cī', words: ['参差不齐'], tip: '长短高低不一致' },
    ],
  },
  {
    char: '参',
    readings: [
      { pinyin: 'cān', words: ['参加', '参与', '参观', '参考'] },
      { pinyin: 'shēn', words: ['人参', '海参', '党参'], tip: '一种药材' },
      { pinyin: 'cēn', words: ['参差不齐'] },
    ],
  },
  {
    char: '漂',
    readings: [
      { pinyin: 'piāo', words: ['漂浮', '漂流', '漂泊', '漂走'] },
      { pinyin: 'piǎo', words: ['漂白', '漂洗', '漂染'], tip: '用水冲洗' },
      { pinyin: 'piào', words: ['漂亮'], tip: '形容好看' },
    ],
  },
];

export const LOOKALIKE_GROUPS: LookalikeGroup[] = [
  { id: 'la:1', chars: [{ char: '状', word: '形状', hint: '形___' }, { char: '壮', word: '壮大', hint: '___大' }] },
  { id: 'la:2', chars: [{ char: '杨', word: '杨树', hint: '___树' }, { char: '扬', word: '表扬', hint: '表___' }] },
  { id: 'la:3', chars: [{ char: '慌', word: '慌张', hint: '___张' }, { char: '荒', word: '荒野', hint: '___野' }] },
  { id: 'la:4', chars: [{ char: '郎', word: '新郎', hint: '新___' }, { char: '朗', word: '晴朗', hint: '晴___' }] },
  { id: 'la:5', chars: [{ char: '待', word: '等待', hint: '等___' }, { char: '持', word: '保持', hint: '保___' }] },
  { id: 'la:6', chars: [{ char: '及', word: '及时', hint: '___时' }, { char: '极', word: '北极', hint: '北___' }] },
  { id: 'la:7', chars: [{ char: '湿', word: '湿润', hint: '___润' }, { char: '温', word: '温度', hint: '___度' }] },
  { id: 'la:8', chars: [{ char: '厉', word: '厉害', hint: '___害' }, { char: '历', word: '日历', hint: '日___' }] },
  { id: 'la:9', chars: [{ char: '寒', word: '寒冷', hint: '___冷' }, { char: '赛', word: '比赛', hint: '比___' }] },
  { id: 'la:10', chars: [{ char: '未', word: '未来', hint: '___来' }, { char: '末', word: '末日', hint: '___日' }] },
  { id: 'la:11', chars: [{ char: '申', word: '申请', hint: '___请' }, { char: '伸', word: '伸手', hint: '___手' }] },
  { id: 'la:12', chars: [{ char: '介', word: '介意', hint: '___意' }, { char: '界', word: '世界', hint: '世___' }] },
  { id: 'la:13', chars: [{ char: '宫', word: '故宫', hint: '故___' }, { char: '官', word: '官员', hint: '___员' }] },
  { id: 'la:14', chars: [{ char: '晒', word: '晾晒', hint: '晾___' }, { char: '洒', word: '洒水', hint: '___水' }] },
  { id: 'la:15', chars: [{ char: '宗', word: '正宗', hint: '正___' }, { char: '棕', word: '棕色', hint: '___色' }] },
  { id: 'la:16', chars: [{ char: '式', word: '方式', hint: '方___' }, { char: '试', word: '试卷', hint: '___卷' }] },
  { id: 'la:17', chars: [{ char: '晴', word: '晴天', hint: '___天' }, { char: '睛', word: '眼睛', hint: '眼___' }] },
  { id: 'la:18', chars: [{ char: '族', word: '民族', hint: '民___' }, { char: '旅', word: '旅行', hint: '___行' }] },
  { id: 'la:19', chars: [{ char: '乙', word: '乙肝', hint: '___肝' }, { char: '忆', word: '回忆', hint: '回___' }] },
  { id: 'la:20', chars: [{ char: '庭', word: '家庭', hint: '家___' }, { char: '挺', word: '挺立', hint: '___立' }] },
  { id: 'la:21', chars: [{ char: '径', word: '路径', hint: '路___' }, { char: '经', word: '经过', hint: '___过' }] },
  { id: 'la:22', chars: [{ char: '洁', word: '洁白', hint: '___白' }, { char: '结', word: '团结', hint: '团___' }] },
  { id: 'la:23', chars: [{ char: '漂', word: '漂浮', hint: '___浮' }, { char: '飘', word: '飘扬', hint: '___扬' }] },
  { id: 'la:24', chars: [{ char: '指', word: '手指', hint: '手___' }, { char: '旨', word: '主旨', hint: '主___' }] },
  { id: 'la:25', chars: [{ char: '乏', word: '乏力', hint: '___力' }, { char: '泛', word: '广泛', hint: '广___' }] },
  { id: 'la:26', chars: [{ char: '占', word: '占领', hint: '___领' }, { char: '站', word: '站立', hint: '___立' }] },
  { id: 'la:27', chars: [{ char: '坡', word: '山坡', hint: '山___' }, { char: '波', word: '波浪', hint: '___浪' }] },
  { id: 'la:28', chars: [{ char: '粗', word: '粗心', hint: '___心' }, { char: '组', word: '小组', hint: '小___' }] },
  { id: 'la:29', chars: [{ char: '珠', word: '水珠', hint: '水___' }, { char: '蛛', word: '蜘蛛', hint: '蜘___' }] },
  { id: 'la:30', chars: [{ char: '粘', word: '粘贴', hint: '___贴' }, { char: '战', word: '战斗', hint: '___斗' }] },
  { id: 'la:31', chars: [{ char: '笛', word: '风笛', hint: '风___' }, { char: '油', word: '加油', hint: '加___' }, { char: '邮', word: '邮票', hint: '___票' }] },
  { id: 'la:32', chars: [{ char: '凉', word: '凉快', hint: '___快' }, { char: '惊', word: '惊讶', hint: '___讶' }, { char: '谅', word: '原谅', hint: '原___' }] },
  { id: 'la:33', chars: [{ char: '备', word: '准备', hint: '准___' }, { char: '思', word: '思考', hint: '___考' }, { char: '奋', word: '奋斗', hint: '___斗' }] },
  { id: 'la:58', chars: [{ char: '爬', word: '爬行', hint: '___行' }, { char: '肥', word: '肥胖', hint: '___胖' }, { char: '吧', word: '好吧', hint: '好___' }] },
  { id: 'la:59', chars: [{ char: '等', word: '等待', hint: '___待' }, { char: '持', word: '保持', hint: '保___' }, { char: '诗', word: '古诗', hint: '古___' }] },
  { id: 'la:60', chars: [{ char: '狂', word: '狂欢', hint: '___欢' }, { char: '汪', word: '汪洋', hint: '___洋' }, { char: '住', word: '住处', hint: '___处' }] },
  { id: 'la:34', chars: [{ char: '篮', word: '篮球', hint: '___球' }, { char: '蓝', word: '蓝色', hint: '___色' }] },
  { id: 'la:35', chars: [{ char: '耍', word: '玩耍', hint: '玩___' }, { char: '要', word: '不要', hint: '不___' }] },
  { id: 'la:36', chars: [{ char: '密', word: '茂密', hint: '茂___' }, { char: '蜜', word: '蜂蜜', hint: '蜂___' }] },
  { id: 'la:37', chars: [{ char: '扰', word: '打扰', hint: '打___' }, { char: '拢', word: '合拢', hint: '合___' }] },
  { id: 'la:38', chars: [{ char: '摇', word: '摇晃', hint: '___晃' }, { char: '遥', word: '遥远', hint: '___远' }] },
  { id: 'la:39', chars: [{ char: '羽', word: '羽毛', hint: '___毛' }, { char: '翠', word: '苍翠', hint: '苍___' }] },
  { id: 'la:40', chars: [{ char: '城', word: '城市', hint: '___市' }, { char: '诚', word: '诚心', hint: '___心' }] },
  { id: 'la:41', chars: [{ char: '钓', word: '钓鱼', hint: '___鱼' }, { char: '钩', word: '鱼钩', hint: '鱼___' }] },
  { id: 'la:42', chars: [{ char: '摘', word: '摘花', hint: '___花' }, { char: '滴', word: '水滴', hint: '水___' }] },
  { id: 'la:43', chars: [{ char: '蜡', word: '蜡烛', hint: '___烛' }, { char: '错', word: '不错', hint: '不___' }] },
  { id: 'la:44', chars: [{ char: '料', word: '肥料', hint: '肥___' }, { char: '抖', word: '抖动', hint: '___动' }] },
  { id: 'la:45', chars: [{ char: '淡', word: '淡水', hint: '___水' }, { char: '谈', word: '谈话', hint: '___话' }] },
  { id: 'la:46', chars: [{ char: '廷', word: '朝廷', hint: '朝___' }, { char: '庭', word: '庭院', hint: '___院' }] },
  { id: 'la:47', chars: [{ char: '滨', word: '海滨', hint: '海___' }, { char: '缤', word: '缤纷', hint: '___纷' }] },
  { id: 'la:48', chars: [{ char: '刮', word: '刮风', hint: '___风' }, { char: '乱', word: '凌乱', hint: '凌___' }] },
  { id: 'la:49', chars: [{ char: '器', word: '乐器', hint: '乐___' }, { char: '哭', word: '哭泣', hint: '___泣' }] },
  { id: 'la:50', chars: [{ char: '充', word: '充满', hint: '___满' }, { char: '允', word: '允许', hint: '___许' }] },
  { id: 'la:51', chars: [{ char: '瞪', word: '瞪眼', hint: '___眼' }, { char: '登', word: '登记', hint: '___记' }] },
  { id: 'la:52', chars: [{ char: '孝', word: '孝顺', hint: '___顺' }, { char: '考', word: '考试', hint: '___试' }] },
  { id: 'la:53', chars: [{ char: '列', word: '排列', hint: '排___' }, { char: '烈', word: '烈士', hint: '___士' }] },
  { id: 'la:54', chars: [{ char: '球', word: '皮球', hint: '皮___' }, { char: '救', word: '救命', hint: '___命' }] },
  { id: 'la:55', chars: [{ char: '努', word: '努力', hint: '___力' }, { char: '怒', word: '怒气', hint: '___气' }] },
  { id: 'la:56', chars: [{ char: '匆', word: '匆忙', hint: '___忙' }, { char: '勿', word: '请勿', hint: '请___喧哗' }] },
  { id: 'la:57', chars: [{ char: '退', word: '退学', hint: '___学' }, { char: '狠', word: '凶狠', hint: '凶___' }] },
];

export const IDIOM_CATEGORIES = [
  {
    title: '一三近义、二四含身体部位',
    items: ['摇头晃脑', '披头散发', '张牙舞爪', '提心吊胆'],
    extra: ['改头换面', '张口结舌', '指手画脚', '交头接耳'],
  },
  {
    title: '二四近义、一三含身体部位',
    items: ['面红耳赤', '手忙脚乱', '手疾眼快', '口干舌燥'],
    extra: ['心灵手巧', '眉开眼笑', '口是心非', '心直口快', '眉清目秀'],
  },
  {
    title: '带数字的四字词',
    items: ['百发百中', '百战百胜', '百依百顺', '四面八方', '四通八达', '四平八稳', '七上八下', '七嘴八舌', '七手八脚'],
    extra: ['千变万化', '千家万户', '千军万马', '九死一生', '九牛一毛', '五湖四海', '五花八门', '十全十美', '一心一意', '三心二意', '五光十色', '五颜六色'],
  },
];

export const SEASON_WORDS = [
  { season: '春', words: ['暖和', '春光明媚', '草长莺飞', '春暖花开', '鸟语花香', '万象更新'] },
  { season: '夏', words: ['炎热', '烈日炎炎', '骄阳似火', '挥汗如雨', '烈日当空'] },
  { season: '秋', words: ['凉爽', '秋高气爽', '天高云淡', '秋风习习', '一叶知秋', '金桂飘香', '层林尽染', '五谷丰登', '果实累累', '春华秋实'] },
  { season: '冬', words: ['寒冷', '天寒地冻', '大雪纷飞', '冰天雪地', '鹅毛大雪'] },
];

export const RADICAL_GROUPS = [
  {
    radical: '口字旁（与“嘴巴”有关）',
    subGroups: [
      { label: '与吃的动作有关', words: ['咬', '叼', '嚼', '咽', '啃', '吞', '含', '吐', '吃'] },
      { label: '与叫唤的动作有关', words: ['叫', '喊', '嚷', '吼', '吵', '啼', '唤'] },
      { label: '与声音有关', words: ['啪', '哗', '吱', '嗡', '嘟', '呜', '嘀', '喵', '咕', '咩'] },
      { label: '与语气有关', words: ['嘿', '呢', '吗', '啊', '呀'] },
    ],
  },
  {
    radical: '鱼字旁（与“鱼”有关）',
    subGroups: [{ label: '例词', words: ['鲤鱼', '鲫鱼', '鲨鱼', '鲈鱼'] }],
  },
  {
    radical: '虫字旁（与“虫”有关）',
    subGroups: [{ label: '例词', words: ['田螺', '蝌蚪', '螃蟹'] }],
  },
  {
    radical: '目字旁（与“眼睛”有关）',
    subGroups: [{ label: '例词', words: ['睁眼', '眨眼', '眼眶', '目瞪口呆', '瞅见', '耳闻目睹', '瞧见', '怒目圆睁'] }],
  },
];

export const SPECIAL_PATTERNS = [
  {
    pattern: 'AABB',
    words: ['高高兴兴', '急急忙忙', '舒舒服服', '迷迷糊糊', '安安静静', '明明白白', '平平常常', '飘飘摇摇', '祖祖辈辈', '来来往往', '葱葱茏茏', '密密层层', '严严实实', '轻轻柔柔', '敲敲打打', '蹦蹦跳跳'],
  },
  { pattern: 'ABAB', words: ['哼哧哼哧', '雪白雪白'] },
  { pattern: '拟声词 ABAB', words: ['沙啦沙啦', '叮咚叮咚', '咯吱咯吱'] },
  { pattern: '拟声词 AABB', words: ['滴滴答答', '叮叮咚咚', '叽叽喳喳', '吱吱呀呀'] },
  { pattern: 'ABCC', words: ['金光闪闪', '死气沉沉', '议论纷纷', '可怜巴巴', '怒气冲冲', '得意洋洋', '银光闪闪'] },
  { pattern: 'AABC', words: ['连连点头', '频频点头', '高高飘扬', '闪闪发光', '哈哈大笑'] },
  { pattern: 'ABAC', words: ['糊里糊涂', '自言自语', '百发百中', '百战百胜', '百依百顺', '满街满院', '各种各样'] },
  { pattern: '又*又*', words: ['又瘦又长', '又大又圆', '又高又胖', '又酸又甜', '又香又脆', '又松又软'] },
  {
    pattern: 'ABB',
    words: ['亮晶晶', '湿漉漉', '油亮亮', '孤零零', '笑眯眯', '白花花', '黄澄澄', '慢悠悠', '甜津津', '懒洋洋', '圆溜溜', '静悄悄', '慢腾腾', '颤巍巍', '兴冲冲', '空荡荡', '乱糟糟', '闹哄哄', '唧哩哩'],
  },
];

export const FOUR_CHAR_BANK = [
  '昂首挺胸', '昂首阔步', '名扬四海', '神采飞扬', '铜墙铁壁', '鸦雀无声', '一字不漏',
  '勤学好问', '盛气凌人', '与日俱增', '你挤我碰', '五彩缤纷', '忐忑不安', '满怀信心',
  '日夜不停', '居高临下', '惹人讨厌', '美味可口', '非洗不可', '大吃一惊', '细嚼慢咽',
  '严于律己', '一视同仁', '以身作则', '一本正经', '引人注目', '风景优美', '物产丰富',
  '五光十色', '瑰丽无比', '高低不平', '成群结队', '密不透风', '酸甜可口', '景色诱人',
  '举世闻名', '琳琅满目', '应有尽有', '当之无愧', '一应俱全', '大饱口福', '美食盛宴',
  '美不胜收', '流连忘返', '绚丽多姿', '五颜六色', '奔流不息', '高楼大厦', '流光溢彩',
  '五洲四海', '璀璨夺目', '色彩斑斓', '呢喃细语', '汹涌澎湃', '波澜壮阔', '浮云飞鸟',
  '虾蟹游鱼', '走兽昆虫', '花草树木', '世界万物', '高空盘旋', '展翅滑翔', '猛扑而下',
  '雄健勇猛', '井然有序', '两军对垒', '勇敢忠贞', '暑寒荣枯', '各不相让', '雨后春笋',
  '格外鲜美', '高大挺拔', '超凡脱俗', '秋高气爽', '分门别类', '再三恳求', '贫穷落后',
  '耐心细致', '不声不响', '不慌不忙', '刻苦钻研', '反复实践', '不甘落后', '自强不息',
  '为国争光', '气焰嚣张', '当头一棒', '硝烟滚滚', '弹片纷飞', '争分夺秒', '三天三夜',
  '怒目圆睁', '目瞪口呆', '耳闻目睹', '千姿百态',
];

export const HIGH_FREQ_WORDS: string[] = [
  '恒心', '神圣', '萌发', '妥当', '车轴', '阁楼', '培植', '培养', '厘米', '声明', '主旨', '乏力', '介绍',
  '宗旨', '可怜', '葫芦', '救命', '湿润', '朗读', '风霜', '轰动', '规则', '凌乱', '碰见', '邮票',
  '香甜', '仙子', '粗壮', '穿戴', '招引', '丰收', '明朗', '平展', '知觉', '简直', '注意', '拼命', '咱们',
  '消化', '做梦', '清晨', '墙壁', '蜘蛛', '蜡烛', '旅行', '作声', '狂风', '清凉', '孔雀', '颜料',
  '放晴', '荒野', '风笛', '迟到', '凉爽', '普通', '来得及', '牙齿', '苍翠', '蒲公英', '玩耍', '使劲',
  '观察', '合拢', '茂密', '严实', '药材', '密封', '饮料', '奥秘', '井然有序', '跌落', '考试', '迅速',
  '田螺', '螃蟹', '鲤鱼', '鲫鱼', '鲨鱼', '睁眼', '眨眼', '瞅见', '怒目圆睁', '耳闻目睹', '温柔',
  '倒映', '留学', '连续', '陆续',
];

export const SPELLING_WORDS: SpellingWord[] = [
  { word: '美妙', pinyin: 'měi miào' },
  { word: '捕鱼', pinyin: 'bǔ yú' },
  { word: '短笛', pinyin: 'duǎn dí' },
  { word: '深浅', pinyin: 'shēn qiǎn' },
  { word: '拼命', pinyin: 'pīn mìng' },
  { word: '合拢', pinyin: 'hé lǒng' },
  { word: '晨读', pinyin: 'chén dú' },
  { word: '石径', pinyin: 'shí jìng' },
  { word: '初夏', pinyin: 'chū xià' },
  { word: '庭院', pinyin: 'tíng yuàn' },
  { word: '跌落', pinyin: 'diē luò' },
  { word: '玩耍', pinyin: 'wán shuǎ' },
  { word: '脑袋', pinyin: 'nǎo dai' },
  { word: '郊外', pinyin: 'jiāo wài' },
  { word: '离别', pinyin: 'lí bié' },
  { word: '保持', pinyin: 'bǎo chí' },
  { word: '寒假', pinyin: 'hán jià' },
  { word: '兴趣', pinyin: 'xìng qù' },
  { word: '旅游', pinyin: 'lǚ yóu' },
  { word: '霜冻', pinyin: 'shuāng dòng' },
  { word: '救命', pinyin: 'jiù mìng' },
  { word: '装扮', pinyin: 'zhuāng bàn' },
  { word: '规则', pinyin: 'guī zé' },
  { word: '柔软', pinyin: 'róu ruǎn' },
  { word: '赠送', pinyin: 'zèng sòng' },
  { word: '鼓舞', pinyin: 'gǔ wǔ' },
  { word: '捕捉', pinyin: 'bǔ zhuō' },
  { word: '投票', pinyin: 'tóu piào' },
  { word: '翅膀', pinyin: 'chì bǎng' },
  { word: '汽笛', pinyin: 'qì dí' },
  { word: '敬礼', pinyin: 'jìng lǐ' },
  { word: '朗读', pinyin: 'lǎng dú' },
  { word: '绒毛', pinyin: 'róng máo' },
  { word: '肯定', pinyin: 'kěn dìng' },
  { word: '乐器', pinyin: 'yuè qì' },
  { word: '茫然', pinyin: 'máng rán' },
  { word: '苍翠', pinyin: 'cāng cuì' },
  { word: '加紧', pinyin: 'jiā jǐn' },
  { word: '早晨', pinyin: 'zǎo chen' },
  { word: '功课', pinyin: 'gōng kè' },
  { word: '流泪', pinyin: 'liú lèi' },
  { word: '草堆', pinyin: 'cǎo duī' },
  { word: '潮湿', pinyin: 'cháo shī' },
  { word: '海滨', pinyin: 'hǎi bīn' },
  { word: '散发', pinyin: 'sàn fā' },
  { word: '沉默', pinyin: 'chén mò' },
  { word: '墙壁', pinyin: 'qiáng bì' },
  { word: '斜线', pinyin: 'xié xiàn' },
  { word: '服装', pinyin: 'fú zhuāng' },
  { word: '脚印', pinyin: 'jiǎo yìn' },
  { word: '准备', pinyin: 'zhǔn bèi' },
  { word: '宝贵', pinyin: 'bǎo guì' },
  { word: '手术', pinyin: 'shǒu shù' },
  { word: '遍布', pinyin: 'biàn bù' },
  { word: '帆船', pinyin: 'fān chuán' },
  { word: '抖落', pinyin: 'dǒu luò' },
  { word: '清凉', pinyin: 'qīng liáng' },
  { word: '暖和', pinyin: 'nuǎn huo' },
  { word: '当然', pinyin: 'dāng rán' },
  { word: '痛苦', pinyin: 'tòng kǔ' },
  { word: '观察', pinyin: 'guān chá' },
  { word: '哈欠', pinyin: 'hā qian' },
  { word: '交错', pinyin: 'jiāo cuò' },
  { word: '要好', pinyin: 'yào hǎo' },
  { word: '战斗', pinyin: 'zhàn dòu' },
  { word: '门板', pinyin: 'mén bǎn' },
  { word: '金黄', pinyin: 'jīn huáng' },
  { word: '假装', pinyin: 'jiǎ zhuāng' },
  { word: '羽毛', pinyin: 'yǔ máo' },
  { word: '风景', pinyin: 'fēng jǐng' },
  { word: '事业', pinyin: 'shì yè' },
  { word: '积累', pinyin: 'jī lěi' },
  { word: '激烈', pinyin: 'jī liè' },
  { word: '寒霜', pinyin: 'hán shuāng' },
  { word: '英勇', pinyin: 'yīng yǒng' },
  { word: '翠绿', pinyin: 'cuì lǜ' },
  { word: '汉族', pinyin: 'hàn zú' },
  { word: '冷淡', pinyin: 'lěng dàn' },
  { word: '飘落', pinyin: 'piāo luò' },
  { word: '油库', pinyin: 'yóu kù' },
  { word: '晨雾', pinyin: 'chén wù' },
  { word: '饮料', pinyin: 'yǐn liào' },
];
