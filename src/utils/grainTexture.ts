let cachedNoiseUrl: string | null = null;

/**
 * 离屏一次性生成静态银盐相纸颗粒噪点贴图（128×128 平铺），
 * 严禁每帧重绘 SVG feTurbulence，保证移动端 60fps 流畅滚动。
 */
export function getStaticGrainDataUrl(): string {
  if (cachedNoiseUrl) return cachedNoiseUrl;
  if (typeof document === 'undefined') return '';

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  // Deterministic PRNG for consistent museum paper grain
  let seed = 19980614;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < data.length; i += 4) {
    const v = Math.floor(nextRand() * 255);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 28;
  }

  ctx.putImageData(imgData, 0, 0);
  cachedNoiseUrl = canvas.toDataURL('image/png');
  return cachedNoiseUrl;
}
