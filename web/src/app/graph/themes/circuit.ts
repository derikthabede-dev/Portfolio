/* ==========================================================================
   THEME: CIRCUIT SYNAPSE
   You are the CPU, years are chips, links are PCB traces carrying packets.
   ========================================================================== */
import { label, fontSize, circlePath, roundRectPath, clippedImage } from '../draw';
import { GraphTheme, ScreenPoint } from '../types';

const GREEN = '#19ffa3', AMBER = '#ffcc00', CYAN = '#00d1ff';
const COLORS = [GREEN, GREEN, CYAN, AMBER];
const FONT = 'JetBrains Mono';
const colorFor = (depth: number): string => COLORS[Math.min(Math.max(depth, 0), COLORS.length - 1)];

type Point = [number, number];
let traces: Point[][] = [];

/** 45° PCB-style route between two points. */
function route(a: { x: number; y: number }, b: { x: number; y: number }): Point[] {
  const dx = b.x - a.x, dy = b.y - a.y;
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (ax > ay) return [[a.x, a.y], [a.x + Math.sign(dx) * (ax - ay), a.y], [b.x, b.y]];
  return [[a.x, a.y], [a.x, a.y + Math.sign(dy) * (ay - ax)], [b.x, b.y]];
}

function pointAlong(points: Point[], u: number): Point {
  const lengths: number[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const len = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    lengths.push(len);
    total += len;
  }
  let distance = u * total;
  for (let i = 0; i < lengths.length; i++) {
    if (distance <= lengths[i]) {
      const k = lengths[i] ? distance / lengths[i] : 0;
      return [points[i][0] + (points[i + 1][0] - points[i][0]) * k, points[i][1] + (points[i + 1][1] - points[i][1]) * k];
    }
    distance -= lengths[i];
  }
  return points[points.length - 1];
}

function strokePolyline(ctx: CanvasRenderingContext2D, points: Point[]): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function drawPins(ctx: CanvasRenderingContext2D, p: ScreenPoint, size: number, r: number, count: number): void {
  const half = size / 2, len = r * 0.22;
  for (let i = 0; i < count; i++) {
    const o = -half + (size * (i + 1)) / (count + 1);
    const pins: [number, number, number, number][] = [
      [p.x + o, p.y - half, p.x + o, p.y - half - len],
      [p.x + half, p.y + o, p.x + half + len, p.y + o],
      [p.x + o, p.y + half, p.x + o, p.y + half + len],
      [p.x - half, p.y + o, p.x - half - len, p.y + o]
    ];
    for (const [x1, y1, x2, y2] of pins) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }
}

export const circuitTheme: GraphTheme = {
  key: 'circuit',
  name: 'Circuit Synapse',
  kickers: ['CPU · CORE PROFILE', 'CHIP · YEAR', 'MODULE · CHAPTER', 'REGISTER · ENTRY', 'BIT · DETAIL'],
  hint: '$ click chip to enter · click parent chip / RET / Esc to exit · scroll to zoom',
  layout: { mode: '2d', rootRadius: 100, childRatio: 0.32, distance: 2.6 },

  init() {
    traces = Array.from({ length: 60 }, () => {
      let x = Math.random() * 2000, y = Math.random() * 1400;
      const points: Point[] = [[x, y]];
      for (let j = 0; j < 4; j++) {
        const dir = (Math.floor(Math.random() * 8) * Math.PI) / 4;
        const len = 40 + Math.random() * 160;
        x += Math.round(Math.cos(dir)) * len;
        y += Math.round(Math.sin(dir)) * len;
        points.push([x, y]);
      }
      return points;
    });
  },

  background(ctx, { W, H, cam, view }) {
    ctx.fillStyle = '#020b08';
    ctx.fillRect(0, 0, W, H);

    const ox = -(cam.x * cam.scale * 0.05) % 28, oy = -(cam.y * cam.scale * 0.05) % 28;
    ctx.fillStyle = 'rgba(25,255,163,.10)';
    for (let x = ox; x < W; x += 28) for (let y = oy; y < H; y += 28) ctx.fillRect(x, y, 1.2, 1.2);

    ctx.save();
    ctx.translate(-(cam.x * cam.scale * 0.03) % 2000, -(cam.y * cam.scale * 0.03) % 1400);
    ctx.strokeStyle = 'rgba(25,255,163,.07)';
    ctx.lineWidth = 2;
    for (const trace of traces) {
      strokePolyline(ctx, trace);
      const [ex, ey] = trace[trace.length - 1];
      circlePath(ctx, ex, ey, 3);
      ctx.stroke();
    }
    ctx.restore();

    const glow = ctx.createRadialGradient(view.cx, view.cy, 0, view.cx, view.cy, Math.max(W, H) * 0.6);
    glow.addColorStop(0, 'rgba(25,255,163,.07)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  },

  edge(ctx, a, b, alpha, { t }, node) {
    const points = route(a, b);
    const color = colorFor(node.depth);

    ctx.save();
    ctx.globalAlpha = alpha * 0.7;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, Math.min(3, b.r * 0.1));
    ctx.lineJoin = 'round';
    strokePolyline(ctx, points);
    ctx.globalAlpha = alpha * 0.18;
    ctx.lineWidth *= 4;
    ctx.stroke();

    // via at the bend
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#020b08';
    ctx.lineWidth = 1.2;
    circlePath(ctx, points[1][0], points[1][1], Math.max(2, b.r * 0.12));
    ctx.fill();
    ctx.stroke();

    // data packets
    ctx.fillStyle = AMBER;
    ctx.shadowColor = AMBER;
    ctx.shadowBlur = 10;
    for (let k = 0; k < 2; k++) {
      const [x, y] = pointAlong(points, (t * 0.00028 + node.seed * 0.19 + k * 0.5) % 1);
      const s = Math.max(2, Math.min(5, b.r * 0.13));
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
    ctx.restore();
  },

  node(ctx, node, p, alpha, flags, { t }) {
    const color = colorFor(node.depth);
    const r = p.r;
    const size = r * 1.7;
    const half = size / 2;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, r * 0.05);
    drawPins(ctx, p, size, r, node.depth === 0 ? 8 : node.depth === 1 ? 5 : 3);

    roundRectPath(ctx, p.x - half, p.y - half, size, size, Math.max(2, r * 0.12));
    const body = ctx.createLinearGradient(p.x - half, p.y - half, p.x + half, p.y + half);
    body.addColorStop(0, '#0d2a20');
    body.addColorStop(1, '#03130d');
    ctx.fillStyle = body;
    ctx.fill();
    ctx.shadowColor = color;
    ctx.shadowBlur = flags.focus || flags.hover ? 28 : 12;
    ctx.lineWidth = Math.max(1, r * 0.045);
    ctx.stroke();
    ctx.shadowBlur = 0;

    const die = size * 0.62;
    clippedImage(ctx, node.image, p.x, p.y, die / 2, () => roundRectPath(ctx, p.x - die / 2, p.y - die / 2, die, die, 3));
    ctx.globalAlpha = alpha * 0.35;
    ctx.strokeRect(p.x - die / 2, p.y - die / 2, die, die);

    // status LED
    ctx.globalAlpha = alpha * (flags.focus ? (Math.sin(t * 0.01) > 0 ? 1 : 0.25) : 0.8);
    ctx.fillStyle = flags.focus ? AMBER : color;
    circlePath(ctx, p.x - half + r * 0.22, p.y - half + r * 0.22, Math.max(1.5, r * 0.07));
    ctx.fill();
    ctx.restore();

    const labelY = p.y + half + r * 0.25;
    if (r > 45) {
      if (!node.image) {
        label(ctx, node.depth === 0 ? node.short : node.title, p.x, p.y, {
          size: fontSize(r, 12, node.depth === 0 ? r * 0.4 : 26, node.depth === 0 ? 0.4 : 0.24),
          font: FONT, weight: 700, baseline: 'middle', color: '#eafff4', glow: color, alpha, maxWidth: r * 1.4
        });
      } else {
        label(ctx, node.title, p.x, labelY + 26, { size: 15, font: FONT, weight: 700, color: '#eafff4', alpha });
      }
      if (node.subtitle) label(ctx, node.subtitle, p.x, labelY + 8, { size: 12, font: FONT, color, alpha: alpha * 0.85 });
    } else if (r > 4 && alpha > 0.25) {
      const small = fontSize(r, 10, 14, 0.4);
      label(ctx, node.title, p.x, labelY + 6, { size: small, font: FONT, weight: 700, color: r > 14 ? '#eafff4' : color, alpha: alpha * 0.95 });
      if (r > 14 && node.subtitle) label(ctx, node.subtitle, p.x, labelY + 9 + small, { size: 10, font: FONT, color, alpha: alpha * 0.75 });
    }
    if (node.depth === 1 && r > 22) {
      label(ctx, `U${node.index + 1}`, p.x + half - 4, p.y - half + 4, { size: fontSize(r, 8, 11, 0.12), font: FONT, align: 'right', color, alpha: alpha * 0.7 });
    }
  },

  dock(ctx, d, { t }) {
    ctx.save();
    ctx.globalAlpha = d.alpha;
    ctx.strokeStyle = AMBER;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = t * 0.03;
    strokePolyline(ctx, route(d.from, d));
    ctx.setLineDash([]);

    const size = d.r * 1.7 * (d.hover ? 1.1 : 1);
    roundRectPath(ctx, d.x - size / 2, d.y - size / 2, size, size, 4);
    ctx.fillStyle = '#1a1500';
    ctx.fill();
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2;
    ctx.shadowColor = AMBER;
    ctx.shadowBlur = 20;
    ctx.stroke();
    ctx.restore();

    label(ctx, '◄ RET', d.x, d.y, { size: 11, font: FONT, weight: 700, baseline: 'middle', color: AMBER, alpha: d.alpha });
    label(ctx, d.node.depth ? d.node.title : 'CPU', d.x, d.y + size / 2 + 8, { size: 10.5, font: FONT, color: AMBER, alpha: d.alpha });
  }
};