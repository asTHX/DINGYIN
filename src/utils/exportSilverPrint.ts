import type { ArchivalReel } from '../data/reels';

interface ExportSilverPrintOptions {
  reel: ArchivalReel;
  imageUrl?: string;
  viewingNote: string;
  isDeveloped: boolean;
}

function loadImageForCanvas(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const chars = Array.from(text.replace(/\r?\n/g, ' ').trim());
  if (chars.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const ch of chars) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

/**
 * 使用离屏 Canvas 合成高清银盐印样 PNG（1200×1620，含相纸白边、影像、私人手记、EXIF 参数与朱砂「已定影」印章）
 */
export async function exportSilverPrintPng({
  reel,
  imageUrl,
  viewingNote,
  isDeveloped,
}: ExportSilverPrintOptions): Promise<{ fileName: string; dataUrl: string }> {
  const width = 1200;
  const height = 1620;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // 1. Warm Baryta Fiber Archival Paper Base
  ctx.fillStyle = '#F3F0E9';
  ctx.fillRect(0, 0, width, height);

  // Subtle paper fiber grain texture
  ctx.fillStyle = 'rgba(26, 25, 23, 0.025)';
  for (let i = 0; i < 4200; i++) {
    const x = (i * 197.3) % width;
    const y = (i * 353.7) % height;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  // Outer museum double hairline border
  ctx.strokeStyle = 'rgba(26, 25, 23, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // 2. Top Archival Header
  const padX = 88;
  const contentW = width - padX * 2;
  ctx.fillStyle = '#5A5750';
  ctx.font = '500 20px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('FIXER · SILVER GELATIN CONTACT PRINT', padX, 102);

  ctx.fillStyle = '#C8372D';
  ctx.textAlign = 'right';
  ctx.fillText(`${reel.frameCode} · ${reel.date}`, width - padX, 102);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(26, 25, 23, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, 122);
  ctx.lineTo(width - padX, 122);
  ctx.stroke();

  // 3. Photographic Plate Area (4:3, centered with subtle dark rebate frame)
  const plateX = padX;
  const plateY = 158;
  const plateW = contentW;
  const plateH = Math.round((plateW * 3) / 4);

  ctx.fillStyle = '#141312';
  ctx.fillRect(plateX - 8, plateY - 8, plateW + 16, plateH + 16);

  const img = imageUrl ? await loadImageForCanvas(imageUrl) : null;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plateX, plateY, plateW, plateH);
  ctx.clip();

  if (img && img.naturalWidth > 0) {
    // Center-crop cover draw
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = plateW / plateH;
    let drawW = plateW;
    let drawH = plateH;
    let offsetX = plateX;
    let offsetY = plateY;
    if (imgRatio > boxRatio) {
      drawW = plateH * imgRatio;
      offsetX = plateX - (drawW - plateW) / 2;
    } else {
      drawH = plateW / imgRatio;
      offsetY = plateY - (drawH - plateH) / 2;
    }

    if (!isDeveloped) {
      ctx.filter = 'invert(0.86) grayscale(1) contrast(1.36) brightness(0.76) blur(10px)';
    } else if (reel.artworkType === 'epilogue') {
      ctx.filter = 'grayscale(1) brightness(1.32) contrast(1.04)';
    } else if (reel.artworkType === 'pool') {
      ctx.filter = 'grayscale(1) contrast(1.06) brightness(1.02)';
    } else {
      ctx.filter = 'contrast(1.05)';
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    ctx.filter = 'none';

    if (isDeveloped && reel.artworkType === 'epilogue') {
      ctx.globalCompositeOperation = 'color';
      const redGrad = ctx.createLinearGradient(plateX, plateY, plateX + plateW, plateY + plateH);
      redGrad.addColorStop(0, 'rgba(214, 54, 44, 0.84)');
      redGrad.addColorStop(1, 'rgba(158, 28, 24, 0.76)');
      ctx.fillStyle = redGrad;
      ctx.fillRect(plateX, plateY, plateW, plateH);

      ctx.globalCompositeOperation = 'screen';
      const glow = ctx.createRadialGradient(
        plateX + plateW * 0.52,
        plateY + plateH * 0.25,
        20,
        plateX + plateW * 0.52,
        plateY + plateH * 0.25,
        plateW * 0.65
      );
      glow.addColorStop(0, 'rgba(232, 74, 62, 0.26)');
      glow.addColorStop(1, 'rgba(232, 74, 62, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(plateX, plateY, plateW, plateH);
      ctx.globalCompositeOperation = 'source-over';
    }
  } else {
    ctx.fillStyle = '#1D1B1A';
    ctx.fillRect(plateX, plateY, plateW, plateH);
    ctx.fillStyle = '#EAE7E1';
    ctx.font = '500 54px "Noto Serif SC", "Songti SC", Georgia, serif';
    ctx.fillText(reel.posterGlyph, plateX + 48, plateY + plateH - 54);
  }
  ctx.restore();

  // 4. Title & English Subhead
  const titleY = plateY + plateH + 86;
  ctx.fillStyle = '#1A1917';
  ctx.font = '600 44px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.fillText(`${reel.volumeLabel} · ${reel.title}`, padX, titleY);

  ctx.fillStyle = '#66625A';
  ctx.font = 'italic 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(reel.englishTitle, padX, titleY + 42);

  // 5. Personal Viewing Note (or Stub Line fallback)
  const noteBoxY = titleY + 76;
  ctx.strokeStyle = 'rgba(26, 25, 23, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, noteBoxY);
  ctx.lineTo(width - padX, noteBoxY);
  ctx.stroke();

  const trimmedNote = viewingNote.trim();
  const noteLabel = trimmedNote ? 'PERSONAL VIEWING NOTE · 观片手记' : 'ARCHIVAL STUB · 暗房附签';
  const noteBody = trimmedNote || reel.stubLine;

  ctx.fillStyle = '#66625A';
  ctx.font = '500 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(noteLabel, padX, noteBoxY + 38);

  ctx.fillStyle = '#2B2926';
  ctx.font = '400 28px "Noto Serif SC", "Songti SC", Georgia, serif';
  const lines = wrapTextLines(ctx, noteBody, contentW - 210, 4);
  lines.forEach((line, idx) => {
    ctx.fillText(line, padX, noteBoxY + 86 + idx * 44);
  });

  // 6. Vermilion / Ink Archival Seal Stamp ("已定影" or "待显影")
  const stampX = width - padX - 134;
  const stampY = noteBoxY + 56;
  ctx.save();
  ctx.translate(stampX + 60, stampY + 60);
  ctx.rotate(-0.11);
  const sealColor = isDeveloped ? '#C8372D' : '#5A5750';
  ctx.strokeStyle = sealColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(-56, -56, 112, 112);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-48, -48, 96, 96);

  ctx.fillStyle = sealColor;
  ctx.textAlign = 'center';
  ctx.font = '600 28px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.fillText(isDeveloped ? '已定影' : '待显影', 0, -4);
  ctx.font = '500 14px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(reel.frameCode, 0, 28);
  ctx.restore();
  ctx.textAlign = 'left';

  // 7. Bottom Technical EXIF & Chemistry Footer
  const footerY = height - 156;
  ctx.strokeStyle = 'rgba(26, 25, 23, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, footerY);
  ctx.lineTo(width - padX, footerY);
  ctx.stroke();

  ctx.fillStyle = '#5A5750';
  ctx.font = '400 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(`FILM   ${reel.filmStock}`, padX, footerY + 38);
  ctx.fillText(`CAMERA ${reel.camera}`, padX, footerY + 68);
  ctx.fillText(`EXIF   ${reel.exposureSpec}  ·  ${reel.coordinates}`, padX, footerY + 98);

  const fileName = `FIXER-${reel.frameCode}-${reel.id}.png`;
  const dataUrl = canvas.toDataURL('image/png');

  // Trigger clean client-side download (no window.open / window.alert)
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  return { fileName, dataUrl };
}
