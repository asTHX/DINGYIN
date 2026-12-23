import { VISUAL_ASSET_SLOTS } from '../data/visualAssets';

export interface ImportedVisualInfo {
  slotId: string;
  fileName: string;
  objectUrl: string;
}

/**
 * 本地视觉图槽位管理器 + 持久化内存图片预加载缓存：
 * 1. 启动时将全部预置底片预加载并 decode() 驻留在内存 Map 中，防止页面/分类切换时浏览器回收解码位图导致黑屏闪烁；
 * 2. 支持用户通过 URL.createObjectURL 无痛替换任意实拍图，替换或清除时妥善释放 Blob URL。
 */
class VisualAssetStore {
  private map: Map<string, ImportedVisualInfo> = new Map();
  private preloadedImages: Map<string, HTMLImageElement> = new Map();

  public preloadUrl(url: string): void {
    if (typeof window === 'undefined' || !url) return;
    if (this.preloadedImages.has(url)) return;

    const img = new window.Image();
    img.decoding = 'async';
    img.src = url;
    this.preloadedImages.set(url, img);

    if (typeof img.decode === 'function') {
      img.decode().catch(() => {
        // Ignore decode rejection for offline/aborted loads; <img> will still render normally
      });
    }
  }

  public preloadBuiltInAssets(): void {
    for (const slot of VISUAL_ASSET_SLOTS) {
      if (slot.src) {
        this.preloadUrl(slot.src);
      }
    }
  }

  public importImage(slotId: string, file: File): ImportedVisualInfo {
    const prev = this.map.get(slotId);
    if (prev) {
      this.preloadedImages.delete(prev.objectUrl);
      URL.revokeObjectURL(prev.objectUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    const info: ImportedVisualInfo = {
      slotId,
      fileName: file.name,
      objectUrl,
    };
    this.map.set(slotId, info);
    this.preloadUrl(objectUrl);
    return info;
  }

  public clearImage(slotId: string): void {
    const prev = this.map.get(slotId);
    if (prev) {
      this.preloadedImages.delete(prev.objectUrl);
      URL.revokeObjectURL(prev.objectUrl);
      this.map.delete(slotId);
    }
  }

  public getSnapshot(): Record<string, ImportedVisualInfo> {
    const out: Record<string, ImportedVisualInfo> = {};
    for (const [k, v] of this.map.entries()) {
      out[k] = v;
    }
    return out;
  }

  public dispose(): void {
    for (const item of this.map.values()) {
      this.preloadedImages.delete(item.objectUrl);
      URL.revokeObjectURL(item.objectUrl);
    }
    this.map.clear();
  }
}

export const visualAssetStore = new VisualAssetStore();
