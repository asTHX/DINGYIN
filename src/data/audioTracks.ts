export interface AudioTrackSlot {
  id: string;
  label: string;
  sceneName: string;
  /**
   * 预置本地配乐路径（严禁硬编码第三方外链）。
   * 每个场景均拥有独立专属配乐，同时支持在「声音控制台」中自由替换为其他本地 MP3 / WAV 文件。
   */
  src?: string;
  srcTitle?: string;
  mood: string;
  recommendedGenre: string;
  bpmRange: string;
  searchKeywords: string;
  /** 风格高度统一的 Lyria 英文生成提示词（可直接复制至 Google Flow Music 批量生成对比） */
  lyriaPrompt: string;
  /** 免费内置 Web Audio 暗房声场参数（极克制环境底噪、呼吸式低频共鸣与微弱泛音） */
  ambientProfile: {
    noiseColor: 'pink' | 'brown';
    filterHz: number;
    droneHz: number;
    harmonicHz: number;
    shimmerHz: number;
    lfoRateHz: number;
    noiseGain: number;
    droneGain: number;
  };
}

export const AUDIO_TRACK_SLOTS: AudioTrackSlot[] = [
  {
    id: 'cover',
    label: '暗房门厅 · 序幕',
    sceneName: '封面与底片联络表',
    src: '/assets/aistudio/cover_darkroom_foyer.mp3',
    srcTitle: 'Darkroom Foyer.mp3',
    mood: '静止、克制、微弱显影液水气与暗室底噪',
    recommendedGenre: 'Minimal Archival Ambient / Reel-to-Reel Tape Loop',
    bpmRange: '58 BPM',
    searchKeywords: 'darkroom ambient minimal tape hiss felt piano drone',
    lyriaPrompt:
      'Minimalist archival darkroom ambient piece at 58 BPM, sparse muted upright felt piano single notes, warm sub-bass cello harmonic drone, faint reel-to-reel magnetic tape hiss and distant water tray resonance, restrained contemplative nostalgic mood, deep matte chamber reverb with long decay, intimate lo-fi acoustic clarity, instrumental only, no vocals, no drums.',
    ambientProfile: {
      noiseColor: 'brown',
      filterHz: 320,
      droneHz: 73.42, // D2
      harmonicHz: 110.0, // A2
      shimmerHz: 293.66, // D4
      lfoRateHz: 0.08,
      noiseGain: 0.02,
      droneGain: 0.017,
    },
  },
  {
    id: 'reel-01',
    label: '卷 01 · 梅雨层的电梯',
    sceneName: '1998 汉口旧百货梅雨季',
    src: '/assets/aistudio/reel_01_monsoon_elevator.mp3',
    srcTitle: 'Monsoon Elevator.mp3',
    mood: '潮湿、昏黄、老建筑井道共鸣与窗外细雨',
    recommendedGenre: 'Rain Chamber Ambient / Close-Mic Felt Piano',
    bpmRange: '64 BPM',
    searchKeywords: 'soft monsoon rain felt piano melancholic building ambient',
    lyriaPrompt:
      'Intimate melancholic chamber ambient at 64 BPM, close-mic dampened felt piano playing slow descending minor-seventh voicings, subtle bowed double bass hum evoking an old concrete elevator shaft, delicate filtered monsoon rainfall texture, humid 1990s nostalgic atmosphere, warm medium-hall wooden reverb, soft analog tape saturation, instrumental only, no vocals, no percussion.',
    ambientProfile: {
      noiseColor: 'pink',
      filterHz: 590,
      droneHz: 82.41, // E2
      harmonicHz: 123.47, // B2
      shimmerHz: 329.63, // E4
      lfoRateHz: 0.11,
      noiseGain: 0.026,
      droneGain: 0.015,
    },
  },
  {
    id: 'reel-02',
    label: '卷 02 · 末班渡轮的铁栏杆',
    sceneName: '2007 东渡码头夜航',
    src: '/assets/aistudio/Winter_Ferry_b9d58e66.mp3',
    srcTitle: 'Winter Ferry.mp3',
    mood: '冷雾、缓慢摇曳、远方水波与低沉船舱震动',
    recommendedGenre: 'Nocturne Solo Cello / Maritime Drone',
    bpmRange: '56 BPM',
    searchKeywords: 'night river fog solo cello minimalist maritime drone',
    lyriaPrompt:
      'Nocturnal maritime minimalist ambient at 56 BPM, slow expressive solo cello sustained low bow strokes with subtle rosin friction, deep muffled ship hull sub-harmonic rumble, cold river mist shimmer from bowed metallic harmonics, lonely late-night winter ferry mood, vast open-water cathedral reverb, dark silver-gelatin tonal restraint, instrumental only, no vocals.',
    ambientProfile: {
      noiseColor: 'brown',
      filterHz: 250,
      droneHz: 65.41, // C2
      harmonicHz: 98.0, // G2
      shimmerHz: 261.63, // C4
      lfoRateHz: 0.07,
      noiseGain: 0.03,
      droneGain: 0.019,
    },
  },
  {
    id: 'reel-03',
    label: '卷 03 · 散场前的蓝光',
    sceneName: '2014 地下录像厅熄灯前',
    src: '/assets/aistudio/reel_03_blue_light_vhs.mp3',
    srcTitle: 'Blue Light VHS.mp3',
    mood: '空旷、磁带微颤、老式放映机余温与余韵',
    recommendedGenre: 'VHS Tape Ambient / Warm Analog Pad / Cinema Postlude',
    bpmRange: '68 BPM',
    searchKeywords: 'vhs tape loop warm analog pad cinema postlude nostalgia',
    lyriaPrompt:
      'Wistful post-screening cinema ambient at 68 BPM, gently detuned warm analog tape pad with delicate VHS wow-and-flutter pitch drift, fragile electric piano harmonic echoes, soft low-pass filtered projector fan room tone, bittersweet empty underground theater atmosphere, spacious tiled hall reverb, dreamy muted high frequencies, instrumental only, no vocals, no beat.',
    ambientProfile: {
      noiseColor: 'pink',
      filterHz: 780,
      droneHz: 92.5, // F#2
      harmonicHz: 138.59, // C#3
      shimmerHz: 369.99, // F#4
      lfoRateHz: 0.13,
      noiseGain: 0.019,
      droneGain: 0.016,
    },
  },
  {
    id: 'reel-04',
    label: '卷 04 · 风眼经过七楼晾台',
    sceneName: '2021 台风眼静止白昼',
    src: '/assets/aistudio/reel_04_typhoon_eye.mp3',
    srcTitle: 'Typhoon Eye.mp3',
    mood: '气压骤降、透明、风暴中心的奇异宁静',
    recommendedGenre: 'Glass Harmonica / Airy Electro-Acoustic Minimalism',
    bpmRange: '62 BPM',
    searchKeywords: 'quiet wind glass harmonica airy minimal calm atmospheric',
    lyriaPrompt:
      'Suspended airy electro-acoustic ambient at 62 BPM, crystalline glass harmonica swells, delicate acoustic guitar natural harmonics, whisper-quiet high-altitude breeze resonance, surreal calm inside a typhoon eye with low barometric tension, wide transparent sky-like convolution reverb, silver-white minimalist stillness, instrumental only, no vocals, no rhythm section.',
    ambientProfile: {
      noiseColor: 'pink',
      filterHz: 460,
      droneHz: 98.0, // G2
      harmonicHz: 146.83, // D3
      shimmerHz: 392.0, // G4
      lfoRateHz: 0.09,
      noiseGain: 0.022,
      droneGain: 0.015,
    },
  },
  {
    id: 'reel-05',
    label: '卷 05 · 凌晨四点的冷库门',
    sceneName: '2003 铁西冷藏月台极寒夜',
    src: '/assets/aistudio/reel_05_cold_storage.mp3',
    srcTitle: 'Cold Storage 0412.mp3',
    mood: '凛冽、干脆、冻霜结冰声与微弱工业低鸣',
    recommendedGenre: 'Arctic Industrial Ambient / Bowed Vibraphone / Sub-Zero Drone',
    bpmRange: '52 BPM',
    searchKeywords: 'subzero frost ambient bowed vibraphone winter industrial minimal',
    lyriaPrompt:
      'Sub-zero nocturnal industrial ambient at 52 BPM, icy bowed vibraphone and celesta crystalline overtones, deep distant refrigeration compressor sub-drone, brittle frozen air crackle and crisp winter stillness, austere melancholic northern winter dawn mood, cold concrete warehouse reverb with sharp high-frequency tail, stark dynamic space, instrumental only, no vocals.',
    ambientProfile: {
      noiseColor: 'pink',
      filterHz: 920,
      droneHz: 61.74, // B1
      harmonicHz: 123.47, // B2
      shimmerHz: 493.88, // B4
      lfoRateHz: 0.06,
      noiseGain: 0.017,
      droneGain: 0.018,
    },
  },
  {
    id: 'reel-06',
    label: '卷 06 · 夏至正午的空泳池',
    sceneName: '2018 南湖露天标准池白昼',
    src: '/assets/aistudio/reel_06_solstice_pool.mp3',
    srcTitle: 'Solstice Dry Pool.mp3',
    mood: '高调明亮、炙热干燥、下沉瓷砖池底回声',
    recommendedGenre: 'Sun-Bleached Acoustic Minimalism / Sunken Tile Chamber',
    bpmRange: '72 BPM',
    searchKeywords: 'sun bleached minimal acoustic guitar marimba summer noon ambient',
    lyriaPrompt:
      'Sun-bleached minimalist acoustic ambient at 72 BPM, crisp nylon-string acoustic guitar harmonic plucks, soft resonant wooden marimba pulses, shimmering high-key warm tape haze, subtle sunken ceramic swimming pool slapback reflection, bright hypnotic midsummer noon stillness, dry crisp airiness with delicate tiled chamber echo, instrumental only, no vocals.',
    ambientProfile: {
      noiseColor: 'pink',
      filterHz: 680,
      droneHz: 110.0, // A2
      harmonicHz: 164.81, // E3
      shimmerHz: 440.0, // A4
      lfoRateHz: 0.14,
      noiseGain: 0.016,
      droneGain: 0.014,
    },
  },
  {
    id: 'reel-00x',
    label: '封存卷 00X · 暗房红灯下',
    sceneName: '隐藏终章 · 地下负一层水池间',
    src: '/assets/aistudio/reel_00x_safelight_epilogue.mp3',
    srcTitle: 'Safelight Epilogue.mp3',
    mood: '私密、微红微暖、计时器滴答与定影尾声',
    recommendedGenre: 'Intimate Piano Epilogue / Tape Memory / Darkroom Solitude',
    bpmRange: '54 BPM',
    searchKeywords: 'intimate felt piano epilogue darkroom clock tick warm ambient',
    lyriaPrompt:
      'Deeply intimate silver-gelatin epilogue at 54 BPM, tender close-mic solo felt piano with audible wooden key mechanics, faint soft analog darkroom timer pulse woven organically into the space, subtle warm harmonium breath sustaining underneath, quiet cathartic resolution and memory preservation mood, velvety small-room reverb, fragile analog tape warmth, instrumental only, no vocals.',
    ambientProfile: {
      noiseColor: 'brown',
      filterHz: 290,
      droneHz: 73.42, // D2
      harmonicHz: 146.83, // D3
      shimmerHz: 329.63, // E4
      lfoRateHz: 0.075,
      noiseGain: 0.019,
      droneGain: 0.016,
    },
  },
];

export function getAudioTrackSlot(slotId: string): AudioTrackSlot {
  return (
    AUDIO_TRACK_SLOTS.find((slot) => slot.id === slotId) ?? AUDIO_TRACK_SLOTS[0]
  );
}
