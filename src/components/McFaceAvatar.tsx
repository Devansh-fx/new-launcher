import { useEffect, useState } from 'react';
import { renderSkinHeadDataUrl } from '../utils/mcSkinTexture';

interface McFaceAvatarProps {
  skinPresetId: string;
  customSkinDataUrl?: string;
  alt: string;
  className?: string;
}

const remoteHeadCache = new Map<string, string>();

/**
 * Renders an authentic 8x8 Minecraft head + outer hat overlay pixel avatar
 * from either a built-in preset or an uploaded / Mojang-proxied 64x64 or 64x32 PNG.
 */
export function McFaceAvatar({ skinPresetId, customSkinDataUrl, alt, className = 'w-6 h-6 rounded-[2px]' }: McFaceAvatarProps) {
  const [src, setSrc] = useState<string>(() => {
    if (customSkinDataUrl && remoteHeadCache.has(customSkinDataUrl)) {
      return remoteHeadCache.get(customSkinDataUrl)!;
    }
    return renderSkinHeadDataUrl(skinPresetId);
  });

  useEffect(() => {
    if (!customSkinDataUrl) {
      setSrc(renderSkinHeadDataUrl(skinPresetId));
      return;
    }
    if (remoteHeadCache.has(customSkinDataUrl)) {
      setSrc(remoteHeadCache.get(customSkinDataUrl)!);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const out = document.createElement('canvas');
      out.width = 64;
      out.height = 64;
      const ctx = out.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 8, 8, 8, 8, 0, 0, 64, 64);

      // Legacy 64x32 skins (e.g. Notch) sometimes fill the hat region with a flat opaque color (often black).
      // Only composite the outer hat layer when it contains transparency or varied pixel colors.
      const hatCheck = document.createElement('canvas');
      hatCheck.width = 8;
      hatCheck.height = 8;
      const hctx = hatCheck.getContext('2d');
      let drawHat = true;
      if (hctx) {
        hctx.imageSmoothingEnabled = false;
        hctx.drawImage(img, 40, 8, 8, 8, 0, 0, 8, 8);
        const px = hctx.getImageData(0, 0, 8, 8).data;
        let hasAlpha = false;
        let allSame = true;
        for (let i = 0; i < px.length; i += 4) {
          if (px[i + 3] < 250) {
            hasAlpha = true;
            break;
          }
          if (i > 0 && (px[i] !== px[0] || px[i + 1] !== px[1] || px[i + 2] !== px[2])) {
            allSame = false;
          }
        }
        if (!hasAlpha && allSame) {
          drawHat = false;
        }
      }
      if (drawHat) {
        ctx.drawImage(img, 40, 8, 8, 8, 0, 0, 64, 64);
      }
      try {
        const dataUrl = out.toDataURL('image/png');
        remoteHeadCache.set(customSkinDataUrl, dataUrl);
        setSrc(dataUrl);
      } catch {
        setSrc(renderSkinHeadDataUrl(skinPresetId));
      }
    };
    img.onerror = () => {
      if (!cancelled) setSrc(renderSkinHeadDataUrl(skinPresetId));
    };
    img.src = customSkinDataUrl;
    return () => {
      cancelled = true;
    };
  }, [skinPresetId, customSkinDataUrl]);

  return <img src={src} alt={alt} className={`pixelated bg-[#08090B] object-cover ${className}`} />;
}
