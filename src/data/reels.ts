export type ReelCategory = '雨季' | '夜渡' | '声像' | '台风' | '极寒' | '白昼';

export type ArtworkSceneType =
  | 'elevator'
  | 'ferry'
  | 'cinema'
  | 'rooftop'
  | 'coldstorage'
  | 'pool'
  | 'epilogue';

export interface ExposureMoment {
  index: 0 | 1 | 2;
  timeLabel: string;
  evLabel: string;
  phaseTitle: string;
  fieldNote: string;
  /** Visual lighting modifiers applied live to the procedural artwork or uploaded photo */
  tone: {
    exposure: number; // -0.35 to +0.35
    contrast: number; // 0.85 to 1.32
    shadowTint: string;
    highlightAlpha: number;
  };
}

export interface ArchivalFootnote {
  id: string;
  marker: string;
  text: string;
}

export interface RedactedSegment {
  id: string;
  prefix: string;
  hiddenText: string;
  suffix: string;
}

export interface ArchivalReel {
  id: string;
  frameCode: string;
  volumeLabel: string;
  title: string;
  englishTitle: string;
  subtitle: string;
  category: ReelCategory;
  date: string;
  location: string;
  coordinates: string;
  readMinutes: number;
  filmStock: string;
  camera: string;
  exposureSpec: string;
  developerFormula: string;
  artworkType: ArtworkSceneType;
  /**
   * 预留实拍图替换接口：优先读取用户通过「导入本地视觉图」绑定的图片，
   * 或直接在此处填入本地静态资源路径。
   */
  imageUrl?: string;
  /** 海报排版的极简巨型字形/符号锚点 */
  posterGlyph: string;
  posterMeta: string;
  hiddenCaption: string;
  pullQuote: string;
  paragraphs: string[];
  /** 仅隐藏终章或特殊档案包含可点击显影的涂黑遮盖句 */
  redactedLines?: RedactedSegment[];
  footnotes: ArchivalFootnote[];
  exposureMoments: [ExposureMoment, ExposureMoment, ExposureMoment];
  stubLine: string;
  audioSlotId: string;
  isSecret?: boolean;
}

export const REEL_CATEGORIES: readonly ('全部' | ReelCategory)[] = [
  '全部',
  '雨季',
  '夜渡',
  '声像',
  '台风',
  '极寒',
  '白昼',
] as const;

export const ARCHIVAL_REELS: ArchivalReel[] = [
  {
    id: 'reel-01',
    frameCode: '01A',
    volumeLabel: '卷 01',
    title: '梅雨层的电梯',
    englishTitle: 'THE MONSOON ELEVATOR',
    subtitle: '停运前四天，老百货七楼铜制指针停在六与七之间。',
    category: '雨季',
    date: '1998.06.14',
    location: '汉口中山大道 · 永安旧百货七层',
    coordinates: '30°35′N 114°17′E',
    readMinutes: 5,
    filmStock: 'ILFORD HP5 PLUS 400',
    camera: 'Olympus OM-1 · 50mm f/1.8',
    exposureSpec: '1/15s · f/2.8 · ISO 400',
    developerFormula: 'D-76 (1+1) · 20°C · 11min',
    artworkType: 'elevator',
    imageUrl: undefined,
    posterGlyph: '六·七',
    posterMeta: '6.5F · 94% RH · 14:12',
    hiddenCaption:
      '附签残字：「雨下到第十一天，电梯工把折叠铁门锁在六层半，说钢缆受潮会打滑。下班前他往门缝里塞了一张旧挂历纸，防铁锈滴到鞋面上。」',
    pullQuote: '整栋楼的湿度都积在井道里，每次开门，都有一股陈旧的棉布、缝纫机油与樟脑丸往外退。',
    paragraphs: [
      '这卷胶片是从拆迁前的百货大楼杂物间找出来的，外筒缠着半截发黄的医用胶布，上面用褪色的蓝圆珠笔写着「六月十四，阴，雨未停」。冲出来的前七张全是糊掉的柜台、叠成小山的塑料防尘布，以及一条沿着墙根爬上来的深色水线，只有编号 01A 这一格，稳稳地停在电梯门前的半圆铜盘上。',
      '一九九八年的梅雨季长得出奇，连柜台里压在玻璃板底下的价目单都卷了边。老式手拉闸门电梯还没有装电子数字屏，楼层是一排半圆形的蚀刻铜字，一根黑色钢针像旧钟摆一样慢吞吞地滑过去。按下呼梯钮后，先听见上方机房里继电器「嗒」地合上一声，再是铁链拖过滑轮的闷响，像水底有人缓慢拉起一条生锈的铁锚。',
      '电梯厢里常年垫着一块洗得发白的橡胶防滑毯，雨天胶鞋踩上去会发出轻微的吸盘声。开电梯的师傅姓陈，个子不高，总穿一件洗出毛边的灰的确良衬衫，左手虎口贴着膏药。每次拉合那扇菱形铁栅门，他都不看乘客，只侧耳听井道里钢缆松紧的声响，仿佛凭声音就能分辨外面雨势是大了还是小了。',
      '七楼原本卖缝纫机配件、铜扣与老式双铃闹钟，搬空以后只剩两张蒙灰的玻璃柜台，里面还留着几枚掉进木槽缝隙的暗扣。午后两点，外面天空黑得像傍晚，走廊尽头的日光灯管在镇流器里嗡嗡作响，闪三下，灭半秒，把潮湿的水汽照成一层摸不着的灰雾。',
      '拍摄者在便签背面记了一句很短的话：「楼下已经贴了清场告示，可三楼卖纽扣的周阿姨还是准时把卷帘门摇上去一半，拿报纸把柜台擦了一遍。她说下雨天回家也是对着一屋子晾不干的衣服，不如听听电梯上下。」这帧底片按下快门时，铜盘上的黑色钢针正好越过「6」，离「7」还差半指宽的距离。',
    ],
    footnotes: [
      {
        id: 'fn-01-1',
        marker: '注 01',
        text: '永安旧百货建于 1957 年，原装双层折叠铁栅电梯于 1998 年 6 月 18 日正式断电停运，拆除时铜制楼层半圆盘去向不明。',
      },
      {
        id: 'fn-01-2',
        marker: '注 02',
        text: '底片片基边缘存在轻微受潮水渍与霉斑，系在未密封牛皮纸袋中存放超过二十年所致，扫描与定影时特意予以保留。',
      },
    ],
    exposureMoments: [
      {
        index: 0,
        timeLabel: '13:40 · 停运前午后',
        evLabel: '-1.0 EV',
        phaseTitle: '水汽压低走廊亮度',
        fieldNote:
          '走廊日光灯尚未点亮，电梯井道里渗出冷灰色漫射光，金属折叠栅表面凝着一层擦不净的细水珠。',
        tone: {
          exposure: -0.22,
          contrast: 0.94,
          shadowTint: '#161D24',
          highlightAlpha: 0.14,
        },
      },
      {
        index: 1,
        timeLabel: '14:12 · 快门释放时刻',
        evLabel: '0.0 EV',
        phaseTitle: '灯管稳定后的银盐反差',
        fieldNote:
          '头顶旧灯管闪烁三次后彻底亮起，铜制楼层指针在潮湿石灰墙面投下一道清晰斜影。',
        tone: {
          exposure: 0,
          contrast: 1.08,
          shadowTint: '#1B222A',
          highlightAlpha: 0.34,
        },
      },
      {
        index: 2,
        timeLabel: '14:48 · 暴雨骤停片刻',
        evLabel: '+1.2 EV',
        phaseTitle: '天井云缝透入的冷白光',
        fieldNote:
          '云层短暂裂开一道灰白缝隙，七楼高窗把整条空荡走廊照得像一张过曝的相纸，水洼反光直打天花板。',
        tone: {
          exposure: 0.24,
          contrast: 1.18,
          shadowTint: '#252E38',
          highlightAlpha: 0.62,
        },
      },
    ],
    stubLine: '钢针停在六与七之间，雨声留在井道深处。',
    audioSlotId: 'reel-01',
  },
  {
    id: 'reel-02',
    frameCode: '02A',
    volumeLabel: '卷 02',
    title: '末班渡轮的铁栏杆',
    englishTitle: 'LAST FERRY RAILING',
    subtitle: '二十三点十五分，江雾盖过对岸灯火，柴油味顺着甲板吹进来。',
    category: '夜渡',
    date: '2007.11.29',
    location: '东渡码头三号泊位 · 浦江夜航',
    coordinates: '31°14′N 121°29′E',
    readMinutes: 5,
    filmStock: 'KODAK TRI-X 400 (PUSHED 800)',
    camera: 'Nikon FM2 · 35mm f/2',
    exposureSpec: '1/8s · f/2.0 · ISO 800',
    developerFormula: 'Rodinal (1+50) · 20°C · 14min',
    artworkType: 'ferry',
    imageUrl: undefined,
    posterGlyph: '夜渡',
    posterMeta: '23:15 · 12 MIN · PUSH +1',
    hiddenCaption:
      '附签残字：「靠岸前五分钟，站我旁边的骑车人把半截没抽完的烟掐灭在掌心，仔细弹净烟灰，又放回棉袄外兜里。」',
    pullQuote: '江面宽得没有参照物，只有栏杆上补过三层的厚油漆，证明我们正在向另一边缓慢平移。',
    paragraphs: [
      '二〇〇七年十一月底，入冬第一场寒潮刚过。这卷迫冲到八百度的黑白胶卷，被夹在一个边缘发脆的塑封渡船月票套里，片头留着几道细碎的低温静电划痕。显影后颗粒粗重得像撒了一把湿盐，恰好贴合那晚江面随风斜吹的冷雾。',
      '末班渡轮在二十三点十五分准时解缆。下层铁甲板停着十几辆挂着挡风被的电动车，还有一辆盖着绿帆布的蓝色农用车，帆布缝隙里探出几捆带着泥星的霜打青菜。柴油机在船腹底下低沉地抖动，震感顺着鞋底传到膝盖，连带手扶的铁栏杆也微微发麻。',
      '上层客舱亮着两盏发绿的节能灯，塑料联排椅冷得坐不住人。四个乘客各自隔开两排，没人低头看手机，也没人开口说话。玻璃窗很快蒙起厚厚一层白气，靠窗的妇人用袖口蹭开巴掌大一块透明，外头黑漆漆的，只能照见她自己发白的额角。',
      '推开吱呀作响的铁舱门站在船尾，风反而比想象中安静。对岸高楼的灯火全被低垂的江雾揉成模糊的灰白光团，倒映在墨色江面上，被船尾螺旋桨搅碎，拉成一条条断续的银线。铁栏杆上挂着一只救生圈，白漆剥落了一角，露出底下深褐色的木胎。',
      '整趟航程不过十二分钟。临近对岸泊位时，船身微微向右倾斜，水手甩出沾满江水的粗麻缆绳，沉闷地砸在岸边木桩上。那个一直扶着铁栏杆望水的年轻人推起凤凰牌旧自行车，车铃在铁跳板落地的震动中无意响了半声——清脆，短促，几乎还没散开就被人群推车上岸的嘈杂声盖住了。',
    ],
    footnotes: [
      {
        id: 'fn-02-1',
        marker: '注 01',
        text: '因江面夜间光线极弱，本卷采用 Rodinal 迫冲一档（Push +1）工艺，暗部呈现明显的银盐粗颗粒与硬调反差。',
      },
      {
        id: 'fn-02-2',
        marker: '注 02',
        text: '东渡三号夜航渡轮线于 2011 年越江隧道全线通车后缩减班次，末班发船时间提前至二十一点整。',
      },
    ],
    exposureMoments: [
      {
        index: 0,
        timeLabel: '23:15 · 离岸解缆',
        evLabel: '-1.5 EV',
        phaseTitle: '码头探照灯退入雾墙',
        fieldNote:
          '船体缓缓离开泊位，岸边高压钠灯迅速缩成一粒昏黄光点，只在湿滑铁甲板上留下一道斜光。',
        tone: {
          exposure: -0.28,
          contrast: 0.96,
          shadowTint: '#0D131A',
          highlightAlpha: 0.16,
        },
      },
      {
        index: 1,
        timeLabel: '23:21 · 江心雾带',
        evLabel: '0.0 EV',
        phaseTitle: '航标灯与水纹的银灰切面',
        fieldNote:
          '渡轮切入江心深水航道，远方绿色浮标与碎裂波光在栏杆铁锈边缘划出一道极细的亮线。',
        tone: {
          exposure: 0,
          contrast: 1.12,
          shadowTint: '#141D26',
          highlightAlpha: 0.36,
        },
      },
      {
        index: 2,
        timeLabel: '23:27 · 靠岸前夕',
        evLabel: '+1.0 EV',
        phaseTitle: '对岸泊位泛光灯亮起',
        fieldNote:
          '铁跳板缓缓降下，码头高杆灯直射船头，厚重江雾在强光里显出向内卷动的丝絮。',
        tone: {
          exposure: 0.2,
          contrast: 1.22,
          shadowTint: '#1E2833',
          highlightAlpha: 0.58,
        },
      },
    ],
    stubLine: '十二分钟的江雾，足够把一天的疲惫留在水中央。',
    audioSlotId: 'reel-02',
  },
  {
    id: 'reel-03',
    frameCode: '03A',
    volumeLabel: '卷 03',
    title: '散场前的蓝光',
    englishTitle: 'BLUE LIGHT BEFORE CLOSING',
    subtitle: '录像厅停业前最后一晚，放映机散热风扇仍在空椅后转动。',
    category: '声像',
    date: '2014.08.03',
    location: '胜利路地下人防商业街 · 19 号厅',
    coordinates: '32°03′N 118°47′E',
    readMinutes: 5,
    filmStock: 'FUJIFILM NEOPAN 1600',
    camera: 'Contax T2 · 38mm f/2.8',
    exposureSpec: '1/30s · f/2.8 · ISO 1600',
    developerFormula: 'Xtol (Stock) · 20°C · 7.5min',
    artworkType: 'cinema',
    imageUrl: undefined,
    posterGlyph: '蓝屏',
    posterMeta: 'HALL 19 · VHS · 23:04',
    hiddenCaption:
      '附签残字：「磁带卷到片尾演职员表，机器没自动停，无信号蓝屏照亮了第三排那把螺丝松掉的木扶手。」',
    pullQuote: '所有人都离开之后，光束里漂浮的灰尘反而有了自己的节奏，像一段没有配乐的默片。',
    paragraphs: [
      '地下通道的水磨石台阶常年渗水，贴着墙根摆着一排装满石灰的塑料桶。到了八月伏天，走下二十三级台阶，气温立刻比地面低六七度。胜利路十九号录像厅门口挂着一块手写红漆木牌，边角已经被潮气泡得起皮，一直撑到二〇一四年夏天才正式贴出转让告示。',
      '厅里一共摆着六排深蓝色人造革联排椅，扶手是刷过清漆的旧杂木，靠背被无数个夏天的汗水磨得发亮，坐下去能听见里面弹簧疲惫的轻响。那晚最后放的是一盘画质发虚的老港片，磁带走到一半轻微走调，片中人的对白偶尔拖慢半拍，像隔着一层厚毛玻璃在隔壁房间说话。',
      '十点四十不到，前排那对一直在剥瓜子的年轻情侣提前起身，推开门帘时，走廊昏暗的日光灯光斜切进来一秒，很快又被厚重的军绿色帆布帘合上。整间地下空间彻底空了下来，只剩墙角那台老式立式空调在吹着略带铁锈味的冷风。',
      '放映员姓老郑，戴一副镜腿缠着黑胶布的老花镜。他没有立刻拉闸，只是靠在墙洞后方的木凳上，慢悠悠地把保温杯盖子拧开散热。他说这台录像机修过三次磁头，拆掉以后大概再也不会通电，不如让它自己把片尾字幕走完，算是有始有终。',
      '快门按在蓝屏切出的第七秒。没有人物，没有对白，只有一道笔直的青灰色光柱从后墙方孔里斜穿下来，把空气里浮动的微尘照得清晰可见，顺带照亮第三排那张微微歪斜的木扶手。第二天清晨八点，门外那块红漆木牌被两把螺丝刀卸了下来。',
    ],
    footnotes: [
      {
        id: 'fn-03-1',
        marker: '注 01',
        text: 'Fujifilm Neopan 1600 已于 2009 年全面停产，此卷拍摄时已过期五年，片基灰雾度偏高，但暗调层次依然完整。',
      },
      {
        id: 'fn-03-2',
        marker: '注 02',
        text: '胜利路人防地下商业街现已改建为地铁换乘联络通道，原十九号铺位现为封闭式应急消防门。',
      },
    ],
    exposureMoments: [
      {
        index: 0,
        timeLabel: '22:50 · 片尾字幕滚动',
        evLabel: '-1.2 EV',
        phaseTitle: '微弱银幕反光中的座椅轮廓',
        fieldNote:
          '黑色片尾缓缓上移，厅内近乎全黑，只有金属椅脚与磨亮的皮面反射出几道极细的冷光。',
        tone: {
          exposure: -0.24,
          contrast: 0.98,
          shadowTint: '#0E141C',
          highlightAlpha: 0.18,
        },
      },
      {
        index: 1,
        timeLabel: '23:04 · 蓝屏信号切出',
        evLabel: '0.0 EV',
        phaseTitle: '放映窗斜射的柱状尘埃',
        fieldNote:
          '磁带走到尽头切出无信号蓝屏，整个空间被一层克制的青灰色均质光线彻底填满。',
        tone: {
          exposure: 0,
          contrast: 1.12,
          shadowTint: '#162436',
          highlightAlpha: 0.44,
        },
      },
      {
        index: 2,
        timeLabel: '23:12 · 检修白炽灯打开',
        evLabel: '+1.4 EV',
        phaseTitle: '散场后的裸露墙面与旧票根',
        fieldNote:
          '放映员推开总闸边的墙壁开关，散落在地面的粉红纸质手撕票根第一次显露出来。',
        tone: {
          exposure: 0.28,
          contrast: 1.15,
          shadowTint: '#232830',
          highlightAlpha: 0.66,
        },
      },
    ],
    stubLine: '机器走完最后一格磁带，光柱替观众坐完了尾声。',
    audioSlotId: 'reel-03',
  },
  {
    id: 'reel-04',
    frameCode: '04A',
    volumeLabel: '卷 04',
    title: '风眼经过七楼晾台',
    englishTitle: 'EYE OF THE TYPHOON, 7F ROOF',
    subtitle: '暴雨在十五分钟内彻底止住，塑料夹子悬在静止的白昼里。',
    category: '台风',
    date: '2021.09.12',
    location: '滨海新村七栋顶层公共晾台',
    coordinates: '24°28′N 118°05′E',
    readMinutes: 5,
    filmStock: 'FOMAPAN 200 CREATIVE',
    camera: 'Pentax MX · 40mm f/2.8',
    exposureSpec: '1/125s · f/8.0 · ISO 200',
    developerFormula: 'HC-110 (Dil. B) · 20°C · 6min',
    artworkType: 'rooftop',
    imageUrl: undefined,
    posterGlyph: '九六八',
    posterMeta: '968 hPa · CALM EYE · 10:09',
    hiddenCaption:
      '附签残字：「气压低到耳膜发胀，可对面四楼居然有人推开铝合金纱窗，朝楼下喊了一句：水退了，快把门口沙袋收回来。」',
    pullQuote: '风暴中心并不黑暗，它像一间没有屋顶的白色摄影棚，连受惊的鸽子都暂时停在屋檐底下。',
    paragraphs: [
      '台风登陆前夜，整栋七层老楼的铝合金推拉窗都在持续低鸣，玻璃被阵风推得向室内微微弓起。住户们早已把阳台的三角梅、发财树和塑料水桶全搬进狭窄楼梯间，只在顶层公共晾台上留着那根生锈的镀锌钢丝，以及七八个忘了取下的塑料衣夹。',
      '第二天上午十点零五分，持续了一整夜的狂风像是被人突然按了暂停键。雨点不是慢慢变小，而是齐刷刷地断在半空，屋檐排水管里原本急促的水柱几秒内退化成断断续续的滴答声。推开沉重的铁皮防火门走上天台，迎面扑来一股混着海水咸味、湿水泥与折断榕树枝叶的潮热空气。',
      '头顶低垂的灰云裂出一个巨大的圆形缺口，阳光没有直射下来，而是隔着高空极薄的乳白云层均匀地洒满水泥地面。整片天台像一块巨大的柔光板，把所有尖锐的影子都抹平了。洼地积水纹丝不动，像一面面平放的锡纸镜子，清晰映出对面居民楼的水塔、太阳能真空管与斜斜拉过天空的旧天线。',
      '整条街区安静得近乎失真。平时总在楼下鸣笛的洒水车和菜场三轮车全不见踪影，连远方码头的龙门吊也静止成一排铅灰色的几何支架。唯一在动的，只有两只不知从哪栋阁楼钻出来的灰鸽子，贴着湿透的女儿墙小步走来走去，啄食积水边缘的草籽。',
      '这种奇异的停顿只维持了不到十四分钟。东南方向的海面上重新卷起一堵厚重的灰黑色雨帘，低沉的风声先从楼道通风井钻了上来。拍摄者在退回防火门前拍完了这卷底片的最后一格——画面正中央，一只被风吹掉半边弹簧的红色塑料夹子，正稳稳地悬在铅白色的水平线上。',
    ],
    footnotes: [
      {
        id: 'fn-04-1',
        marker: '注 01',
        text: '据当日气象观测站实录，台风眼于 10:03 至 10:19 过境该街区，海平面中心气压骤降至 968 百帕。',
      },
      {
        id: 'fn-04-2',
        marker: '注 02',
        text: '本卷原片为该批馆藏中唯一在漫射白昼下以小光圈（f/8）拍摄的底片，水泥肌理与云隙锐度极高。',
      },
    ],
    exposureMoments: [
      {
        index: 0,
        timeLabel: '09:56 · 狂风眼墙边缘',
        evLabel: '-1.0 EV',
        phaseTitle: '铅灰云层压境的天台积水',
        fieldNote:
          '雨幕仍斜斜扫过女儿墙，水塔阴影几乎与暗沉云底融为一体，晾衣绳剧烈震颤。',
        tone: {
          exposure: -0.2,
          contrast: 1.05,
          shadowTint: '#161C22',
          highlightAlpha: 0.2,
        },
      },
      {
        index: 1,
        timeLabel: '10:09 · 台风眼悬停时刻',
        evLabel: '0.0 EV',
        phaseTitle: '无风白昼与镜面积水',
        fieldNote:
          '天空呈现奇异的乳白散射光，积水纹丝不动，晾衣绳在静止空气中划出一条笔直弧线。',
        tone: {
          exposure: 0.04,
          contrast: 1.06,
          shadowTint: '#202830',
          highlightAlpha: 0.48,
        },
      },
      {
        index: 2,
        timeLabel: '10:18 · 二次雨墙逼近前',
        evLabel: '+0.8 EV',
        phaseTitle: '强侧光勾勒的云洞边缘',
        fieldNote:
          '高空光束斜切过对面水塔，几秒后东南方向的雨声便重新推近整条街区。',
        tone: {
          exposure: 0.22,
          contrast: 1.24,
          shadowTint: '#1A2028',
          highlightAlpha: 0.7,
        },
      },
    ],
    stubLine: '在两场暴雨之间，天空借给了屋顶十五分钟静止的白昼。',
    audioSlotId: 'reel-04',
  },
  {
    id: 'reel-05',
    frameCode: '05A',
    volumeLabel: '卷 05',
    title: '凌晨四点的冷库门',
    englishTitle: 'COLD STORAGE DOCK, 04:12 AM',
    subtitle: '零下十八度的白雾从铁门缝泄出，装卸工靠着保温杯等第一辆货车。',
    category: '极寒',
    date: '2003.01.19',
    location: '铁西肉联厂三号冷藏月台',
    coordinates: '41°48′N 123°21′E',
    readMinutes: 5,
    filmStock: 'ILFORD DELTA 3200',
    camera: 'Leica M6 · 28mm f/2.8',
    exposureSpec: '1/60s · f/2.8 · ISO 1600',
    developerFormula: 'DD-X (1+4) · 20°C · 9min',
    artworkType: 'coldstorage',
    imageUrl: undefined,
    posterGlyph: '-18°',
    posterMeta: '04:12 AM · DOCK 03 · FROST',
    hiddenCaption:
      '附签残字：「冻库胶条结了三指厚的白霜，开门得拿木杠撬。老宋把棉手套脱下来垫在茶缸底下，说铁皮太吸热。」',
    pullQuote: '冷到一定程度，世界反而没有声音，只有鞋底压碎冰渣时像咬开一块干脆的糖。',
    paragraphs: [
      '这卷底片装在一个已经生锈的圆形铝制暗盒里，盒底垫着半张一九九九年的旧粮票，大概是当年防潮用的。拍摄时间是一月大寒前夜，凌晨四点十二分，室外零下二十二度，比三号冷库里面还要冷上四度。',
      '肉联厂的混凝土月台离地面齐腰高，沿着屋檐挂着四盏外壳发黑的高压钠灯。冷库厚重的双层铁门平时用一根粗铁闩别着，门框四周的黑色橡胶密封条早已冻成硬邦邦的石头，结满一层毛茸茸的霜花，靠近了能闻见极淡的氨水与冻肉的清腥气。',
      '装卸班的师傅们每天四点钟到岗，个个套着过膝的军大衣，腰上扎一条尼龙包装带防灌风。搬运用的防水橡胶围裙只要在风口站上十分钟，就会硬得像一块薄铁板，弯腰时发出咔嚓咔嚓的脆响。',
      '那天第一辆拉货的解放牌卡车晚点了二十五分钟。大家缩在背风的砖墙根底下，谁也不肯先回值班室——屋里炉火太暖，进去烤热了再出来更受不了。开叉车的老宋拧开那只掉了半边漆的绿色保温杯，一口滚烫的茉莉花茶倒进塑料盖里，白汽瞬间蹿起半人高，立刻被寒风剪成细碎的冰晶。',
      '这张底片拍在卡车远光灯刚拐进厂区大门的一瞬。两道刺眼的白光穿透月台弥漫的寒雾，把悬在冷库门框上的冰棱照得像一排玻璃管风琴。老宋端着茶盖回头看了一眼，呼出的白气正好遮住他半张脸，只留下一双被灯光映亮的眼睛。',
    ],
    footnotes: [
      {
        id: 'fn-05-1',
        marker: '注 01',
        text: '由于拍摄环境低于零下二十度，机械快门帘幕出现极轻微迟滞，导致画面右侧约有 1/3 档自然暗角加深。',
      },
      {
        id: 'fn-05-2',
        marker: '注 02',
        text: '三号冷藏库建于 1974 年，现已整体停用并保留红砖外壳作为工业遗址仓房。',
      },
    ],
    exposureMoments: [
      {
        index: 0,
        timeLabel: '03:55 · 月台待车',
        evLabel: '-1.4 EV',
        phaseTitle: '冻霜门框与暗沉钠灯',
        fieldNote:
          '厂区院墙外一片漆黑，仅有屋檐下老旧钠灯投出微弱冷灰轮廓，霜面反出针尖般的晶点。',
        tone: {
          exposure: -0.26,
          contrast: 1.04,
          shadowTint: '#0C141C',
          highlightAlpha: 0.16,
        },
      },
      {
        index: 1,
        timeLabel: '04:12 · 卡车远光入场',
        evLabel: '0.0 EV',
        phaseTitle: '白雾被车灯切开的冷冽层次',
        fieldNote:
          '远光灯斜穿月台寒雾，茶杯蒸气与铁门白霜同时被点亮，呈现刀刻般的银盐锐度。',
        tone: {
          exposure: 0.02,
          contrast: 1.18,
          shadowTint: '#12202E',
          highlightAlpha: 0.46,
        },
      },
      {
        index: 2,
        timeLabel: '04:28 · 铁门撬开瞬间',
        evLabel: '+1.1 EV',
        phaseTitle: '库内冷气倾泻的过曝雾幕',
        fieldNote:
          '厚铁门被木杠撬开一道宽缝，库内白色冷气贴地涌出，整片月台地面瞬间化作耀眼霜白。',
        tone: {
          exposure: 0.24,
          contrast: 1.26,
          shadowTint: '#1A2D3D',
          highlightAlpha: 0.68,
        },
      },
    ],
    stubLine: '在零下二十度的月台上，一口热茶的白雾是最短的日出。',
    audioSlotId: 'reel-05',
  },
  {
    id: 'reel-06',
    frameCode: '06A',
    volumeLabel: '卷 06',
    title: '夏至正午的空泳池',
    englishTitle: 'DRY POOL AT SUMMER SOLSTICE',
    subtitle: '拆除前的露天标准池彻底抽干，正午强光把瓷砖晒成一张空白相纸。',
    category: '白昼',
    date: '2018.06.21',
    location: '南湖工人体育场 · 露天 50 米池',
    coordinates: '22°32′N 114°03′E',
    readMinutes: 4,
    filmStock: 'ILFORD PAN F PLUS 50',
    camera: 'Hasselblad 500C/M · 80mm f/2.8',
    exposureSpec: '1/500s · f/11 · ISO 50',
    developerFormula: 'Perceptol (1+1) · 20°C · 12min',
    artworkType: 'pool',
    imageUrl: undefined,
    posterGlyph: '白昼',
    posterMeta: '36.8°C · 12:04 · HIGH-KEY',
    hiddenCaption:
      '附签残字：「池底深水区两米二的位置躺着一只褪了色的网球，大概是去年秋天从隔壁球场翻过铁丝网滚进来的。」',
    pullQuote: '没有水以后，泳道线才显出它原本的样子——八条笔直的深蓝标尺，丈量着正午滚烫的空气。',
    paragraphs: [
      '和前面几卷躲在阴影、夜雾或雨幕里的底片完全不同，这卷低感五十度黑白胶卷拍在全年太阳最高的一天。二〇一八年夏至，中午十二点零四分，地面温度接近三十七度，连看门的大爷都躲进铁皮岗亭里吹电扇打盹。',
      '工人体育场这座露天标准池建于八十年代末，池壁贴着一寸见方的浅青色小瓷砖，深水区一侧的出发台早就卸掉了不锈钢护栏，只留下十六个对称的膨胀螺丝孔。五月底最后一次清淤抽水以后，池底再也没有注满过。',
      '顺着池边锈迹斑斑的金属扶梯走下去，脚底下突然安静得像踏进一座下沉的露天剧场。马路上的公交车声和树梢上的蝉鸣被两米深的池壁挡在上方，只剩热空气在发白的瓷砖表面微微扭曲，散发出一股晒透了的漂白粉余味。',
      '正午的日光几乎垂直落下，池壁只在东侧留出一条不足一掌宽的窄阴影。失去水波折射以后，池底那八条深蓝色的泳道线显得格外锋利，像建筑制图桌上一张被强光照穿的硫酸纸。在深水区排水铁栅旁边，一只晒脱了绿毛的旧网球稳稳地卡在瓷砖缝里。',
      '按下快门时，摄影师特意多给了一档曝光。冲洗出来的底片通体明亮，几乎找不到纯黑的阴影——与暗房里常见的沉郁底调截然相反，它像一段被强光漂白过的午后，明亮得让人几乎睁不开眼。',
    ],
    footnotes: [
      {
        id: 'fn-06-1',
        marker: '注 01',
        text: 'Ilford Pan F Plus 50 颗粒极其细腻，本卷刻意采用高调（High-Key）曝光策略，以保留烈日下白瓷砖的微妙灰阶。',
      },
      {
        id: 'fn-06-2',
        marker: '注 02',
        text: '该露天池于 2018 年秋拆除改建为地下停车场与下沉广场，原出发台数字编号砖由体育场退休救生员收藏。',
      },
    ],
    exposureMoments: [
      {
        index: 0,
        timeLabel: '11:30 · 烈日爬升',
        evLabel: '-0.6 EV',
        phaseTitle: '池壁西侧尚存的几何斜影',
        fieldNote:
          '太阳尚未到达天顶，深水区西墙投下一条整齐的灰蓝色直角暗带，网球还躲在阴影边缘。',
        tone: {
          exposure: -0.1,
          contrast: 1.02,
          shadowTint: '#CBD4DE',
          highlightAlpha: 0.42,
        },
      },
      {
        index: 1,
        timeLabel: '12:04 · 夏至正午天顶',
        evLabel: '+0.4 EV',
        phaseTitle: '无影白昼与漂白瓷砖网格',
        fieldNote:
          '阳光垂直切入池底，几乎所有影子消失殆尽，八条泳道线在耀眼灰白中显得像钢笔刻痕。',
        tone: {
          exposure: 0.12,
          contrast: 1.12,
          shadowTint: '#DCE2E8',
          highlightAlpha: 0.72,
        },
      },
      {
        index: 2,
        timeLabel: '12:40 · 热浪眩光极值',
        evLabel: '+1.6 EV',
        phaseTitle: '接近过曝临界的高调相纸',
        fieldNote:
          '浅水区釉面反射出近乎纯白的眩光，唯有出发台边缘的深色水位刻度线仍在空气中悬浮。',
        tone: {
          exposure: 0.28,
          contrast: 1.2,
          shadowTint: '#E9EDF2',
          highlightAlpha: 0.92,
        },
      },
    ],
    stubLine: '抽干以后，八条泳道线在正午强光里显得比水还要清澈。',
    audioSlotId: 'reel-06',
  },
];

/**
 * 隐藏互动彩蛋：探索解锁的封存终章卷宗（00X）
 * 触发条件：累计显影 ≥ 3 卷底片，或在联络表/关于面板连续轻触光圈标识 5 次解锁暗门。
 */
export const SECRET_EPILOGUE_REEL: ArchivalReel = {
  id: 'reel-00x',
  frameCode: '00X',
  volumeLabel: '封存卷',
  title: '暗房红灯下的最后一张',
  englishTitle: 'THE LAST SHEET UNDER SAFELIGHT',
  subtitle: '没有寄出的工作便笺，留在显影盘旁的白色瓷砖台面上。',
  category: '声像',
  date: '2026.02.09',
  location: '无名暗室 · 地下负一层水池间',
  coordinates: 'UNLISTED · DARKROOM 00',
  readMinutes: 3,
  filmStock: 'BARYTA FIBER TEST STRIP',
  camera: 'Durst M605 Enlarger · 50mm f/5.6',
  exposureSpec: '14.0s · f/8.0 · SAFELIGHT',
  developerFormula: 'Multigrade (1+9) · 20°C · 2min',
  artworkType: 'epilogue',
  imageUrl: undefined,
  posterGlyph: '00X',
  posterMeta: 'DECLASSIFIED · SAFELIGHT ONLY',
  hiddenCaption:
    '暗房工作台纸条：「洗完这六卷别人的底片，才发现相机包夹层里还压着一格自己忘了过片的尾巴。」',
  pullQuote: '我们以为自己在替旧物整理档案，其实只是借别人的快门，给遗忘补上一道定影液。',
  paragraphs: [
    '你推开了暗室最里侧的红帘。这格编号 00X 的测试条原本并不在馆藏目录里，它被夹在显影配方本的最后一页，纸角还留着两个不锈钢夹子的咬痕。',
    '在暗房里工作久了，眼睛会慢慢习惯红色安全灯的亮度。所有色彩都退成明暗层次，只剩计时器的滴答声、流水冲过水洗槽的细响，以及相纸浸入定影盘时轻轻下沉的那一秒。',
    '整理完前六卷来历各异的胶卷之后，暗室管理员在熄灯前顺手拍下了自己眼前的水槽、塑料夹子与微微晃动的红色灯泡。下面三行被黑墨涂盖的便笺，轻触即可逐条显露原文。',
  ],
  redactedLines: [
    {
      id: 'red-01',
      prefix: '其一：',
      hiddenText: '真正让人不舍得倒掉显影液的，往往不是构图完美的瞬间，而是快门按偏了半秒却恰好留住天气的那一格。',
      suffix: '',
    },
    {
      id: 'red-02',
      prefix: '其二：',
      hiddenText: '每一卷标着「无主」的底片背后，其实都有人认真对过一次焦，只是搬家那天纸箱装得太满。',
      suffix: '',
    },
    {
      id: 'red-03',
      prefix: '其三：',
      hiddenText: '如果你已经替这些陌生时刻完成了定影，现在可以把暗房的门留一条缝——外面的日光不会再把它们晒白。',
      suffix: '',
    },
  ],
  footnotes: [
    {
      id: 'fn-00x-1',
      marker: '密注 01',
      text: '本卷仅在显影至少 3 卷馆藏底片，或于暗房标识处连续叩门 5 次后解封。',
    },
  ],
  exposureMoments: [
    {
      index: 0,
      timeLabel: '00:00 · 红灯开启',
      evLabel: '-1.0 EV',
      phaseTitle: '微弱红光里的空白相纸',
      fieldNote: '安全灯点亮，水池边缘泛出极低饱和度的暗红边线，相纸静静等待曝光。',
      tone: {
        exposure: -0.08,
        contrast: 1.0,
        shadowTint: '#170B0C',
        highlightAlpha: 0.25,
      },
    },
    {
      index: 1,
      timeLabel: '00:14 · 放大机曝光结束',
      evLabel: '0.0 EV',
      phaseTitle: '药盘轻晃中的潜影浮现',
      fieldNote: '十四秒计时器鸣响，放大机镜头合拢，银盐颗粒在药水里缓慢聚合成线条。',
      tone: {
        exposure: 0.06,
        contrast: 1.04,
        shadowTint: '#240E10',
        highlightAlpha: 0.48,
      },
    },
    {
      index: 2,
      timeLabel: '00:42 · 定影完成开灯',
      evLabel: '+1.0 EV',
      phaseTitle: '白炽灯下彻底稳定的黑白层次',
      fieldNote: '拉亮头顶日光灯，相纸不再惧怕强光，所有细节终于彻底定影留存。',
      tone: {
        exposure: 0.2,
        contrast: 1.08,
        shadowTint: '#2B1B1D',
        highlightAlpha: 0.68,
      },
    },
  ],
  stubLine: '定影完成之后，时间就不再惧怕打开灯。',
  audioSlotId: 'reel-00x',
  isSecret: true,
};

export const ALL_REELS_INCLUDING_SECRET: ArchivalReel[] = [
  ...ARCHIVAL_REELS,
  SECRET_EPILOGUE_REEL,
];
