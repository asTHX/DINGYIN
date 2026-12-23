export interface ImportedVisualInfo {
  slotId: string;
  fileName: string;
  objectUrl: string;
}

/**
 * 本地视觉图槽位管理器：使用 URL.createObjectURL 无痛绑定实拍图，
 * 替换或清除时妥善释放 Blob URL，防止内存泄漏。
 */
class VisualAssetStore {
  private map: Map<string, ImportedVisualInfo> = new Map();

  public importImage(slotId: string, file: File): ImportedVisualInfo {
    const prev = this.map.get(slotId);
    if (prev) {
      URL.revokeObjectURL(prev.objectUrl);
    }
    const info: ImportedVisualInfo = {
      slotId,
      fileName: file.name,
      objectUrl: URL.createObjectURL(file),
    };
    this.map.set(slotId, info);
    return info;
  }

  public clearImage(slotId: string): void {
    const prev = this.map.get(slotId);
    if (prev) {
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
      URL.revokeObjectURL(item.objectUrl);
    }
    this.map.clear();
  }
}

export const visualAssetStore = new VisualAssetStore();
