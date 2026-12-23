export type VisualFilterPreset =
  | 'darkroom-silver'
  | 'selenium-cool'
  | 'frost-cyan'
  | 'highkey-baryta'
  | 'safelight-red';

export interface VisualAssetSlot {
  id: string;
  title: string;
  usage: string;
  aspectRatio: '9:16' | '4:3' | '3:4' | '1:1';
  caption: string;
  /**
   * 预置本地实拍图路径（严禁填写第三方外部 URL）。
   * 若用户通过「导入本地视觉图」上传新图，将优先覆盖此处默认底片；
   * 留空时自动回落至纯代码生成式银盐艺术与实验排版海报。
   */
  src?: string;
  filterPreset: VisualFilterPreset;
}

export const VISUAL_ASSET_SLOTS: VisualAssetSlot[] = [
  {
    id: 'cover',
    title: '暗房入口 · 主封面',
    usage: '开场封面全屏氛围底图',
    aspectRatio: '9:16',
    caption: '暗房放大机镜头光晕与微弱红灯渗光',
    src: '/assets/aistudio/cover_2ffb6a8d.jpg',
    filterPreset: 'darkroom-silver',
  },
  {
    id: 'reel-01',
    title: '卷 01 · 梅雨层的电梯',
    usage: '卷宗 01 主配图与联络表缩略图',
    aspectRatio: '4:3',
    caption: '1998 老百货七楼铜制楼层指针与梅雨潮雾',
    src: '/assets/aistudio/reel-01_1e33628e.jpg',
    filterPreset: 'darkroom-silver',
  },
  {
    id: 'reel-02',
    title: '卷 02 · 末班渡轮的铁栏杆',
    usage: '卷宗 02 主配图与联络表缩略图',
    aspectRatio: '4:3',
    caption: '2007 寒潮夜航江雾与湿滑铁栏杆',
    src: '/assets/aistudio/reel-02_d0f35f83.jpg',
    filterPreset: 'selenium-cool',
  },
  {
    id: 'reel-03',
    title: '卷 03 · 散场前的蓝光',
    usage: '卷宗 03 主配图与联络表缩略图',
    aspectRatio: '4:3',
    caption: '2014 地下录像厅空椅与放映窗口蓝光尘埃',
    src: '/assets/aistudio/reel-03_440d4802.jpg',
    filterPreset: 'selenium-cool',
  },
  {
    id: 'reel-04',
    title: '卷 04 · 风眼经过七楼晾台',
    usage: '卷宗 04 主配图与联络表缩略图',
    aspectRatio: '4:3',
    caption: '2021 台风眼静止白昼下的天台积水与晾衣绳',
    src: '/assets/aistudio/reel-04_85686e32.jpg',
    filterPreset: 'darkroom-silver',
  },
  {
    id: 'reel-05',
    title: '卷 05 · 凌晨四点的冷库门',
    usage: '卷宗 05 主配图与联络表缩略图',
    aspectRatio: '4:3',
    caption: '2003 东北冷库装卸月台、白霜与钠灯寒雾',
    src: '/assets/aistudio/reel-05_1eb8c8d2.jpg',
    filterPreset: 'frost-cyan',
  },
  {
    id: 'reel-06',
    title: '卷 06 · 夏至正午的空泳池',
    usage: '卷宗 06 主配图与联络表缩略图',
    aspectRatio: '4:3',
    caption: '2018 废弃露天泳池正午高反差白瓷砖与干涸深水区',
    src: '/assets/aistudio/reel-06_493aa9e1.jpg',
    filterPreset: 'highkey-baryta',
  },
  {
    id: 'reel-00x',
    title: '封存卷 00X · 暗房红灯下的最后一张',
    usage: '隐藏终章彩蛋主配图',
    aspectRatio: '4:3',
    caption: '暗房安全红灯下悬挂滴水的 135 胶卷与显影盘',
    src: '/assets/aistudio/reel-00x_42d16e7f.jpg',
    filterPreset: 'safelight-red',
  },
];

export function getVisualAssetSlot(slotId: string): VisualAssetSlot {
  return (
    VISUAL_ASSET_SLOTS.find((slot) => slot.id === slotId) ??
    VISUAL_ASSET_SLOTS[0]
  );
}
