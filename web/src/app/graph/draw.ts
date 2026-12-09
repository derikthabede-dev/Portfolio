/* ==========================================================================
   DRAW HELPERS — small canvas utilities shared by every theme.
   ========================================================================== */

export const TAU = Math.PI * 2;

export interface LabelOptions {
  size?: number;
  weight?: number;
  font?: string;
  color?: string;
  alpha?: number;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
  glow?: string | null;
  blur?: number;
  letterSpacing?: number;
  /** Shrinks the font until the text fits this width. */
  maxWidth?: number | null;
}

export function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, options: LabelOptions = {}): void {
  const {
    size = 12, weight = 600, font = 'sans-serif', color = '#fff', alpha = 1,
    align = 'center', baseline = 'top', glow = null, blur = 8, letterSpacing = 0, maxWidth = null
  } = options;

  const family = `'${font}', ${/mono/i.test(font) ? 'monospace' : 'sans-serif'}`;
  let fontSize = size;

  ctx.save();
  ctx.font = `${weight} ${fontSize}px ${family}`;
  if (maxWidth) {
    const width = ctx.measureText(text).width;
    if (width > maxWidth) {
      fontSize = Math.max(8, (fontSize * maxWidth) / width);
      ctx.font = `${weight} ${fontSize}px ${family}`;
    }
  }
  ctx.globalAlpha = alpha;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (letterSpacing) ctx.letterSpacing = `${letterSpacing}px`;
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = blur;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export const fontSize = (radius: number, min = 10, max = 17, factor = 0.32): number =>
  Math.max(min, Math.min(max, radius * factor));

export function circlePath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
}

export function hexPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rotation = 0): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = rotation + Math.PI / 6 + (i * Math.PI) / 3;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Draws an image "cover"-fitted inside whatever path buildPath() creates. */
export function clippedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  buildPath: () => void,
  alpha = 1
): void {
  if (!img) return;
  ctx.save();
  buildPath();
  ctx.clip();
  const scale = Math.max((size * 2) / img.width, (size * 2) / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.globalAlpha *= alpha;
  ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
  ctx.restore();
}

/** "Derik Thabede" → "DT" */
export const initials = (name: string): string =>
  name.split(/\s+/).filter(Boolean).map(word => word[0]).join('').slice(0, 3).toUpperCase();