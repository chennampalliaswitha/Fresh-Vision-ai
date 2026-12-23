import { AttentionRegion, GradCamColormap } from '../types';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function sampleStops(t: number, stops: Array<[number, number, number, number]>): RgbColor {
  const clamped = Math.max(0, Math.min(1, t));
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, r0, g0, b0] = stops[i];
    const [t1, r1, g1, b1] = stops[i + 1];
    if (clamped >= t0 && clamped <= t1) {
      const u = (clamped - t0) / (t1 - t0 || 1);
      return {
        r: Math.round(lerp(r0, r1, u)),
        g: Math.round(lerp(g0, g1, u)),
        b: Math.round(lerp(b0, b1, u)),
      };
    }
  }
  const last = stops[stops.length - 1];
  return { r: last[1], g: last[2], b: last[3] };
}

const COLORMAPS: Record<GradCamColormap, Array<[number, number, number, number]>> = {
  jet: [
    [0.0, 0, 0, 128],
    [0.15, 0, 0, 255],
    [0.35, 0, 220, 255],
    [0.55, 60, 255, 80],
    [0.75, 255, 230, 0],
    [0.9, 255, 70, 0],
    [1.0, 160, 0, 0],
  ],
  turbo: [
    [0.0, 48, 18, 59],
    [0.2, 65, 69, 171],
    [0.4, 40, 188, 235],
    [0.6, 162, 252, 60],
    [0.8, 251, 128, 34],
    [1.0, 122, 4, 3],
  ],
  inferno: [
    [0.0, 0, 0, 4],
    [0.25, 87, 16, 110],
    [0.5, 188, 55, 84],
    [0.75, 249, 142, 9],
    [1.0, 252, 255, 164],
  ],
  viridis: [
    [0.0, 68, 1, 84],
    [0.25, 59, 82, 139],
    [0.5, 33, 145, 140],
    [0.75, 94, 201, 98],
    [1.0, 253, 231, 37],
  ],
};

export function mapActivationToRgb(value: number, colormap: GradCamColormap): RgbColor {
  return sampleStops(value, COLORMAPS[colormap]);
}

export function getColormapCssGradient(colormap: GradCamColormap): string {
  const stops = COLORMAPS[colormap]
    .map(([t, r, g, b]) => `rgb(${r}, ${g}, ${b}) ${Math.round(t * 100)}%`)
    .join(', ');
  return `linear-gradient(to right, ${stops})`;
}

/**
 * Computes the normalized activation field [0..1] at normalized coordinate (nx, ny)
 * by summing Gaussian kernels from the detected attention regions.
 */
export function evaluateActivation(
  nx: number,
  ny: number,
  regions: AttentionRegion[]
): number {
  let sum = 0;
  for (let i = 0; i < regions.length; i++) {
    const reg = regions[i];
    const dx = nx - reg.x;
    const dy = ny - reg.y;
    const sigma = Math.max(0.05, reg.radius * 0.65);
    const gaussian = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
    sum += gaussian * reg.weight;
  }
  // Soft saturate so overlapping regions glow strongly without harsh clipping
  return Math.min(1, 1 - Math.exp(-sum * 1.15));
}

export interface RenderGradCamOptions {
  canvas: HTMLCanvasElement;
  image: HTMLImageElement;
  regions: AttentionRegion[];
  colormap: GradCamColormap;
  opacity: number; // 0 to 1
  threshold: number; // 0 to 0.75
  showLabels: boolean;
  showHeatmap: boolean;
  freshness: 'Fresh' | 'Rotten';
}

export function renderGradCamCanvas({
  canvas,
  image,
  regions,
  colormap,
  opacity,
  threshold,
  showLabels,
  showHeatmap,
}: RenderGradCamOptions): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  // Draw base image preserving aspect ratio (cover/contain centered on neutral matte)
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 0, width, height);

  const imgRatio = image.naturalWidth / (image.naturalHeight || 1);
  const canvasRatio = width / height;
  let drawW = width;
  let drawH = height;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > canvasRatio) {
    drawH = width / imgRatio;
    offsetY = (height - drawH) / 2;
  } else {
    drawW = height * imgRatio;
    offsetX = (width - drawW) / 2;
  }

  ctx.drawImage(image, offsetX, offsetY, drawW, drawH);

  if (showHeatmap && regions.length > 0 && opacity > 0) {
    // Compute heatmap at a crisp 160px grid then upscale smoothly with bilinear filtering
    const hmW = 160;
    const hmH = Math.max(90, Math.round((drawH / drawW) * hmW));
    const offscreen = document.createElement('canvas');
    offscreen.width = hmW;
    offscreen.height = hmH;
    const octx = offscreen.getContext('2d');
    if (octx) {
      const imgData = octx.createImageData(hmW, hmH);
      const data = imgData.data;

      for (let py = 0; py < hmH; py++) {
        const ny = (py + 0.5) / hmH;
        for (let px = 0; px < hmW; px++) {
          const nx = (px + 0.5) / hmW;
          const act = evaluateActivation(nx, ny, regions);
          const idx = (py * hmW + px) * 4;

          if (act < threshold) {
            data[idx] = 0;
            data[idx + 1] = 0;
            data[idx + 2] = 0;
            data[idx + 3] = 0;
          } else {
            const normAct = Math.min(1, (act - threshold) / (1 - threshold || 1));
            const color = mapActivationToRgb(act, colormap);
            data[idx] = color.r;
            data[idx + 1] = color.g;
            data[idx + 2] = color.b;
            // Smooth alpha ramp so background remains clearly visible
            data[idx + 3] = Math.round(Math.pow(normAct, 0.78) * 255 * opacity);
          }
        }
      }
      octx.putImageData(imgData, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(offscreen, offsetX, offsetY, drawW, drawH);
      ctx.restore();
    }
  }

  if (showLabels && regions.length > 0) {
    ctx.save();
    ctx.font = '500 12px "IBM Plex Mono", monospace';
    regions.forEach((reg, idx) => {
      const cx = offsetX + reg.x * drawW;
      const cy = offsetY + reg.y * drawH;
      const tagText = `${idx + 1}. ${reg.label}`;
      const metrics = ctx.measureText(tagText);
      const padX = 7;
      const boxW = metrics.width + padX * 2;
      const boxH = 22;

      // Subtle crosshair marker
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      const bx = Math.min(Math.max(offsetX + 6, cx + 10), offsetX + drawW - boxW - 6);
      const by = Math.min(Math.max(offsetY + 6, cy - boxH / 2), offsetY + drawH - boxH - 6);

      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 4);
      ctx.fill();

      ctx.fillStyle = '#F8FAFC';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, bx + padX, by + boxH / 2 + 0.5);
    });
    ctx.restore();
  }
}
