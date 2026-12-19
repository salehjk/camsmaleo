import type { CropQuad, FilterMode, Point2D, SignatureOverlay } from '../types/scanner';

/**
 * Computes a coarse local-background luminance grid to estimate uneven paper lighting/shadows.
 */
function estimateBackgroundLuminance(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  gridSize = 16
): Float32Array {
  const cols = Math.max(2, Math.ceil(width / gridSize));
  const rows = Math.max(2, Math.ceil(height / gridSize));
  const grid = new Float32Array(cols * rows);

  for (let gy = 0; gy < rows; gy++) {
    const y0 = gy * gridSize;
    const y1 = Math.min(height, y0 + gridSize);
    for (let gx = 0; gx < cols; gx++) {
      const x0 = gx * gridSize;
      const x1 = Math.min(width, x0 + gridSize);

      // Estimate local paper brightness using 85th percentile luminance inside the block
      const samples: number[] = [];
      const step = Math.max(1, Math.floor((y1 - y0) / 4));
      for (let y = y0; y < y1; y += step) {
        for (let x = x0; x < x1; x += step) {
          const idx = (y * width + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
          // Prefer low-saturation paper pixels for background estimate
          if (sat < 0.25) {
            samples.push(0.299 * r + 0.587 * g + 0.114 * b);
          }
        }
      }

      if (samples.length === 0) {
        grid[gy * cols + gx] = 225;
      } else {
        samples.sort((a, b) => a - b);
        const p85 = samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.85))];
        grid[gy * cols + gx] = Math.max(115, p85);
      }
    }
  }

  // Smooth the grid with a 3x3 box pass to avoid tile seams
  const smoothed = new Float32Array(cols * rows);
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ny = gy + dy;
          const nx = gx + dx;
          if (ny >= 0 && ny < rows && nx >= 0 && nx < cols) {
            sum += grid[ny * cols + nx];
            count++;
          }
        }
      }
      smoothed[gy * cols + gx] = sum / count;
    }
  }

  return smoothed;
}

function sampleBilinearGrid(
  grid: Float32Array,
  cols: number,
  rows: number,
  x: number,
  y: number,
  gridSize: number
): number {
  const fx = Math.max(0, Math.min(cols - 1.0001, x / gridSize));
  const fy = Math.max(0, Math.min(rows - 1.0001, y / gridSize));
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(cols - 1, x0 + 1);
  const y1 = Math.min(rows - 1, y0 + 1);
  const dx = fx - x0;
  const dy = fy - y0;

  const v00 = grid[y0 * cols + x0];
  const v10 = grid[y0 * cols + x1];
  const v01 = grid[y1 * cols + x0];
  const v11 = grid[y1 * cols + x1];

  return (
    v00 * (1 - dx) * (1 - dy) +
    v10 * dx * (1 - dy) +
    v01 * (1 - dx) * dy +
    v11 * dx * dy
  );
}

/**
 * Pure RGBA pixel filter processor. Runs identically in browser Canvas and Node unit tests.
 * - magic_color: Whitens dim/shadowed gray paper background to crisp white while preserving
 *   and subtly boosting vibrant chromatic ink (official stamps, logos, blue/red signatures).
 * - bw_sharp: High-contrast photocopy appearance using local background normalization.
 * - grayscale: Balanced luminance conversion with gentle document contrast boost.
 * - remove_shadow: Evens out uneven lighting/shadows while retaining natural color tones.
 */
export function applyFilterToRgba(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  mode: FilterMode
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  if (mode === 'original') {
    out.set(src);
    return out;
  }

  const gridSize = Math.max(8, Math.min(28, Math.floor(Math.min(width, height) / 14) || 8));
  const cols = Math.max(2, Math.ceil(width / gridSize));
  const rows = Math.max(2, Math.ceil(height / gridSize));
  const needsBg = mode === 'magic_color' || mode === 'bw_sharp' || mode === 'remove_shadow';
  const bgGrid = needsBg ? estimateBackgroundLuminance(src, width, height, gridSize) : null;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = src[i];
      const g = src[i + 1];
      const b = src[i + 2];
      const a = src[i + 3];

      if (mode === 'grayscale') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // S-curve document contrast boost
        const boosted = Math.max(0, Math.min(255, (lum - 128) * 1.24 + 134));
        out[i] = boosted;
        out[i + 1] = boosted;
        out[i + 2] = boosted;
        out[i + 3] = a;
        continue;
      }

      const localBg = bgGrid
        ? sampleBilinearGrid(bgGrid, cols, rows, x, y, gridSize)
        : 225;

      // Normalized relative channels against local paper brightness
      const scale = 255 / Math.max(100, localBg);
      const nr = Math.min(255, r * scale);
      const ng = Math.min(255, g * scale);
      const nb = Math.min(255, b * scale);

      if (mode === 'remove_shadow') {
        const blend = 0.82;
        out[i] = Math.min(255, Math.round(r * (1 - blend) + nr * blend));
        out[i + 1] = Math.min(255, Math.round(g * (1 - blend) + ng * blend));
        out[i + 2] = Math.min(255, Math.round(b * (1 - blend) + nb * blend));
        out[i + 3] = a;
        continue;
      }

      if (mode === 'bw_sharp') {
        const nLum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
        // Crisp photocopy threshold with smooth anti-aliased edge band
        let v: number;
        if (nLum >= 202) {
          v = 255;
        } else if (nLum <= 145) {
          v = Math.max(0, Math.round((nLum / 145) * 42));
        } else {
          v = Math.round(((nLum - 145) / (202 - 145)) * 213 + 42);
        }
        out[i] = v;
        out[i + 1] = v;
        out[i + 2] = v;
        out[i + 3] = a;
        continue;
      }

      // mode === 'magic_color'
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = maxC - minC;
      const sat = maxC === 0 ? 0 : chroma / maxC;
      const nLum = 0.299 * nr + 0.587 * ng + 0.114 * nb;

      // Chromatic pixel (official stamp, colored logo, blue/red ink)
      if (chroma >= 26 && sat >= 0.18) {
        // Preserve authentic hue, gently brighten paper contribution & sharpen chroma
        const mean = (nr + ng + nb) / 3;
        const satBoost = 1.18;
        const cr = Math.max(0, Math.min(255, mean + (nr - mean) * satBoost));
        const cg = Math.max(0, Math.min(255, mean + (ng - mean) * satBoost));
        const cb = Math.max(0, Math.min(255, mean + (nb - mean) * satBoost));
        out[i] = Math.round(cr);
        out[i + 1] = Math.round(cg);
        out[i + 2] = Math.round(cb);
        out[i + 3] = a;
      } else {
        // Neutral paper or black/dark text ink
        if (nLum >= 205) {
          // Pure white paper background
          out[i] = 255;
          out[i + 1] = 255;
          out[i + 2] = 255;
        } else if (nLum <= 125) {
          // Deep crisp ink text
          const ink = Math.max(10, Math.round(nLum * 0.72));
          out[i] = ink;
          out[i + 1] = ink;
          out[i + 2] = ink;
        } else {
          // Smooth contrast ramp between text edge and white paper
          const t = (nLum - 125) / (205 - 125);
          const v = Math.round(90 + t * t * (255 - 90));
          out[i] = v;
          out[i + 1] = v;
          out[i + 2] = v;
        }
        out[i + 3] = a;
      }
    }
  }

  return out;
}

/**
 * Solves 3x3 projective homography mapping unit square (0,0)-(1,0)-(1,1)-(0,1)
 * onto an arbitrary quadrilateral in source pixel coordinates.
 * Used for 4-corner perspective document straightening.
 */
export function computeUnitSquareToQuadHomography(
  tl: Point2D,
  tr: Point2D,
  br: Point2D,
  bl: Point2D
): [number, number, number, number, number, number, number, number, number] {
  const dx1 = tr.x - br.x;
  const dx2 = bl.x - br.x;
  const dx3 = tl.x - tr.x + br.x - bl.x;

  const dy1 = tr.y - br.y;
  const dy2 = bl.y - br.y;
  const dy3 = tl.y - tr.y + br.y - bl.y;

  const denom = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(denom) < 1e-9) {
    // Degenerate fallback to affine approximation
    return [
      tr.x - tl.x,
      bl.x - tl.x,
      tl.x,
      tr.y - tl.y,
      bl.y - tl.y,
      tl.y,
      0,
      0,
      1,
    ];
  }

  const g = (dx3 * dy2 - dx2 * dy3) / denom;
  const h = (dx1 * dy3 - dx3 * dy1) / denom;

  const a = tr.x - tl.x + g * tr.x;
  const b = bl.x - tl.x + h * bl.x;
  const c = tl.x;

  const d = tr.y - tl.y + g * tr.y;
  const e = bl.y - tl.y + h * bl.y;
  const f = tl.y;

  return [a, b, c, d, e, f, g, h, 1];
}

/**
 * Maps a normalized destination point (u, v) in [0, 1] x [0, 1]
 * through a 3x3 homography matrix to source coordinates (sx, sy).
 */
export function mapHomographyPoint(
  H: readonly number[],
  u: number,
  v: number
): Point2D {
  const w = H[6] * u + H[7] * v + H[8];
  const invW = Math.abs(w) < 1e-9 ? 1 : 1 / w;
  return {
    x: (H[0] * u + H[1] * v + H[2]) * invW,
    y: (H[3] * u + H[4] * v + H[5]) * invW,
  };
}

function isNearFullCrop(crop: CropQuad): boolean {
  const eps = 0.008;
  return (
    Math.abs(crop.topLeft.x) < eps &&
    Math.abs(crop.topLeft.y) < eps &&
    Math.abs(crop.topRight.x - 1) < eps &&
    Math.abs(crop.topRight.y) < eps &&
    Math.abs(crop.bottomRight.x - 1) < eps &&
    Math.abs(crop.bottomRight.y - 1) < eps &&
    Math.abs(crop.bottomLeft.x) < eps &&
    Math.abs(crop.bottomLeft.y - 1) < eps
  );
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Full browser canvas pipeline:
 * 1. Perspective-warps the 4-corner crop quad onto a flat rectangle
 * 2. Applies 90-degree rotation if requested
 * 3. Runs pixel-level document filter (Magic Color / B&W Sharp / Grayscale / Remove Shadow)
 * 4. Composites optional handwritten signature & timestamp overlays
 */
export async function renderProcessedPageCanvas(options: {
  rawDataUrl: string;
  filter: FilterMode;
  rotation: 0 | 90 | 180 | 270;
  crop: CropQuad;
  signature?: SignatureOverlay;
  timestampOverlay?: string;
  maxDimension?: number;
  jpegQuality?: number;
}): Promise<{ dataUrl: string; width: number; height: number }> {
  const {
    rawDataUrl,
    filter,
    rotation,
    crop,
    signature,
    timestampOverlay,
    maxDimension = 1240,
    jpegQuality = 0.88,
  } = options;

  const img = await loadImageElement(rawDataUrl);
  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);

  // Draw source onto working canvas capped to prevent mobile memory spikes
  const srcScale = Math.min(1, maxDimension / Math.max(1, srcW, srcH));
  const wSrcW = Math.max(1, Math.round(srcW * srcScale));
  const wSrcH = Math.max(1, Math.round(srcH * srcScale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = wSrcW;
  srcCanvas.height = wSrcH;
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!srcCtx) {
    return { dataUrl: rawDataUrl, width: wSrcW, height: wSrcH };
  }
  srcCtx.drawImage(img, 0, 0, wSrcW, wSrcH);

  let flatCanvas = srcCanvas;

  // Step 1: 4-corner perspective straightening when crop is active
  if (!isNearFullCrop(crop)) {
    const tl = { x: crop.topLeft.x * wSrcW, y: crop.topLeft.y * wSrcH };
    const tr = { x: crop.topRight.x * wSrcW, y: crop.topRight.y * wSrcH };
    const br = { x: crop.bottomRight.x * wSrcW, y: crop.bottomRight.y * wSrcH };
    const bl = { x: crop.bottomLeft.x * wSrcW, y: crop.bottomLeft.y * wSrcH };

    const topW = Math.hypot(tr.x - tl.x, tr.y - tl.y);
    const botW = Math.hypot(br.x - bl.x, br.y - bl.y);
    const leftH = Math.hypot(bl.x - tl.x, bl.y - tl.y);
    const rightH = Math.hypot(br.x - tr.x, br.y - tr.y);

    const rawOutW = Math.max(64, Math.round((topW + botW) / 2));
    const rawOutH = Math.max(64, Math.round((leftH + rightH) / 2));
    const outScale = Math.min(1, maxDimension / Math.max(rawOutW, rawOutH));
    const outW = Math.max(64, Math.round(rawOutW * outScale));
    const outH = Math.max(64, Math.round(rawOutH * outScale));

    const H = computeUnitSquareToQuadHomography(tl, tr, br, bl);
    const srcImgData = srcCtx.getImageData(0, 0, wSrcW, wSrcH).data;

    const dstCanvas = document.createElement('canvas');
    dstCanvas.width = outW;
    dstCanvas.height = outH;
    const dstCtx = dstCanvas.getContext('2d', { willReadFrequently: true })!;
    const dstImg = dstCtx.createImageData(outW, outH);
    const dstData = dstImg.data;

    const invW = 1 / Math.max(1, outW - 1);
    const invH = 1 / Math.max(1, outH - 1);

    for (let y = 0; y < outH; y++) {
      const v = y * invH;
      for (let x = 0; x < outW; x++) {
        const u = x * invW;
        const pt = mapHomographyPoint(H, u, v);
        const sx = Math.max(0, Math.min(wSrcW - 1, pt.x));
        const sy = Math.max(0, Math.min(wSrcH - 1, pt.y));

        const x0 = Math.floor(sx);
        const y0 = Math.floor(sy);
        const x1 = Math.min(wSrcW - 1, x0 + 1);
        const y1 = Math.min(wSrcH - 1, y0 + 1);
        const dx = sx - x0;
        const dy = sy - y0;

        const i00 = (y0 * wSrcW + x0) * 4;
        const i10 = (y0 * wSrcW + x1) * 4;
        const i01 = (y1 * wSrcW + x0) * 4;
        const i11 = (y1 * wSrcW + x1) * 4;
        const di = (y * outW + x) * 4;

        for (let c = 0; c < 3; c++) {
          const val =
            srcImgData[i00 + c] * (1 - dx) * (1 - dy) +
            srcImgData[i10 + c] * dx * (1 - dy) +
            srcImgData[i01 + c] * (1 - dx) * dy +
            srcImgData[i11 + c] * dx * dy;
          dstData[di + c] = Math.round(val);
        }
        dstData[di + 3] = 255;
      }
    }

    dstCtx.putImageData(dstImg, 0, 0);
    flatCanvas = dstCanvas;
  }

  // Step 2: Apply 90° multiples rotation
  let workCanvas = flatCanvas;
  if (rotation !== 0) {
    const rotCanvas = document.createElement('canvas');
    const swapped = rotation === 90 || rotation === 270;
    rotCanvas.width = swapped ? flatCanvas.height : flatCanvas.width;
    rotCanvas.height = swapped ? flatCanvas.width : flatCanvas.height;
    const rCtx = rotCanvas.getContext('2d', { willReadFrequently: true })!;
    rCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
    rCtx.rotate((rotation * Math.PI) / 180);
    rCtx.drawImage(flatCanvas, -flatCanvas.width / 2, -flatCanvas.height / 2);
    workCanvas = rotCanvas;
  }

  // Step 3: Pixel-level document filter
  const wCtx = workCanvas.getContext('2d', { willReadFrequently: true })!;
  if (filter !== 'original') {
    const imgData = wCtx.getImageData(0, 0, workCanvas.width, workCanvas.height);
    const filtered = applyFilterToRgba(imgData.data, workCanvas.width, workCanvas.height, filter);
    imgData.data.set(filtered);
    wCtx.putImageData(imgData, 0, 0);
  }

  // Step 4: Optional handwritten signature overlay
  if (signature?.dataUrl) {
    try {
      const sigImg = await loadImageElement(signature.dataUrl);
      const sx = signature.x * workCanvas.width;
      const sy = signature.y * workCanvas.height;
      const sw = signature.width * workCanvas.width;
      const sh = signature.height * workCanvas.height;
      wCtx.drawImage(sigImg, sx, sy, sw, sh);
    } catch {
      // Ignore invalid signature image gracefully
    }
  }

  // Step 5: Optional user-requested timestamp stamp (only if explicitly enabled via Stempel Waktu tool)
  if (timestampOverlay) {
    const fontSize = Math.max(14, Math.round(workCanvas.width * 0.024));
    wCtx.save();
    wCtx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
    const metrics = wCtx.measureText(timestampOverlay);
    const padX = fontSize * 0.6;
    const padY = fontSize * 0.4;
    const boxW = metrics.width + padX * 2;
    const boxH = fontSize + padY * 2;
    const bx = workCanvas.width - boxW - fontSize;
    const by = workCanvas.height - boxH - fontSize;
    wCtx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    wCtx.fillRect(bx, by, boxW, boxH);
    wCtx.fillStyle = '#F8FAFC';
    wCtx.fillText(timestampOverlay, bx + padX, by + fontSize + padY * 0.55);
    wCtx.restore();
  }

  return {
    dataUrl: workCanvas.toDataURL('image/jpeg', jpegQuality),
    width: workCanvas.width,
    height: workCanvas.height,
  };
}
