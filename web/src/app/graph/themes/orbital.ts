/* ==========================================================================
   THEME: ORBITAL SYSTEM
   You are the sun, years are ringed planets, chapters are moons that orbit.
   ========================================================================== */
import { TAU, label, fontSize, circlePath, clippedImage } from '../draw';
import { GraphTheme } from '../types';

const FONT = 'Space Grotesk';
const PALETTES: [string, string, string][] = [
  ['#fff3c4', '#ffb347', '#ff6a1a'],
  ['#ffd28a', '#ff8f3d', '#5a1d06'],
  ['#ffe9c4', '#d9a066', '#3a2412'],
  ['#ffffff', '#ffcf7a', '#6b3b10']
];
const paletteFor = (depth: number): [string, string, string] => PALETTES[Math.min(depth, PALETTES.length - 1)];

interface Dust { x: number; y: number; size: number; alpha: number }
let dust: Dust[] = [];

export const orbitalTheme: GraphTheme = {
  key: 'orbital',
  name: 'Orbital System',
  kickers: ['THE SUN', 'PLANET · YEAR', 'MOON · CHAPTER', 'SATELLITE · ENTRY', 'DETAIL'],
  hint: 'Click a planet or moon to fly in · click the parent (or the ↩ sun) to retrace · scroll to zoom',
  layout: {
    mode: '2d', rootRadius: 100, childRatio: 0.3, distance: 2.75, fullCircle: true,
    spin: (node, t) => ((t / 1000) * 0.035 * (node.depth % 2 ? -1 : 1)) / (1 + node.depth * 0.4)
  },

  init() {
    dust = Array.from({ length: 300 }, () => ({ x: Math.random(), y: Math.random(), size: Math.random() * 1.3 + 0.2, alpha: Math.random() }));
  },

  background(ctx, { W, H, t, view }) {
    ctx.fillStyle = '#060403';
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(view.cx, view.cy, 0, view.cx, view.cy, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(255,120,40,0.13)');
    g.addColorStop(0.5, 'rgba(120,40,10,0.06)');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (const d of dust) {
      ctx.globalAlpha = d.alpha * 0.6;
      ctx.fillStyle = '#ffe2b8';
      ctx.fillRect((d.x * W + t * 0.004 * d.size) % W, d.y * H, d.size, d.size);
    }
    ctx.globalAlpha = 1;
  },

  /** Orbit rings around every visible parent. */
  underlay(ctx, { t, nodes, focus, cam }) {
    for (const node of nodes) {
      if (!node.children.length || node.alpha < 0.04) continue;
      const p = node.screen;
      const R = node.r * 2.75 * cam.scale;
      if (R < 6) continue;
      const isFocus = node === focus;

      ctx.save();
      ctx.globalAlpha = Math.min(1, node.alpha) * (isFocus ? 0.55 : 0.25);
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = isFocus ? 1.2 : 0.8;
      ctx.setLineDash(isFocus ? [] : [2, 6]);
      circlePath(ctx, p.x, p.y, R);
      ctx.stroke();

      if (isFocus) {
        ctx.globalAlpha = 0.25;
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * TAU + t * 0.00003;
          const len = i % 6 ? 4 : 10;
          ctx.beginPath();
          ctx.moveTo(p.x + Math.cos(a) * (R + 6), p.y + Math.sin(a) * (R + 6));
          ctx.lineTo(p.x + Math.cos(a) * (R + 6 + len), p.y + Math.sin(a) * (R + 6 + len));
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  },

  edge(ctx, a, b, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.18;
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  },

  node(ctx, node, p, alpha, flags, { t }) {
    const [light, mid, dark] = paletteFor(node.depth);
    const r = p.r;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (node.depth === 0) {
      for (let i = 0; i < 3; i++) {
        const rr = r * (1.6 + i * 0.45 + Math.sin(t * 0.0015 + i) * 0.06);
        const corona = ctx.createRadialGradient(p.x, p.y, r * 0.8, p.x, p.y, rr);
        corona.addColorStop(0, 'rgba(255,170,60,.35)');
        corona.addColorStop(1, 'transparent');
        ctx.fillStyle = corona;
        circlePath(ctx, p.x, p.y, rr);
        ctx.fill();
      }
      ctx.shadowColor = '#ff8a2a';
      ctx.shadowBlur = 60;
    } else {
      const glow = ctx.createRadialGradient(p.x, p.y, r * 0.9, p.x, p.y, r * 1.9);
      glow.addColorStop(0, mid + '40');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      circlePath(ctx, p.x, p.y, r * 1.9);
      ctx.fill();
    }

    // light comes from the parent (the "sun" direction)
    let lx = -0.4, ly = -0.4;
    if (node.parent) {
      const pp = node.parent.screen;
      const len = Math.hypot(pp.x - p.x, pp.y - p.y) || 1;
      lx = ((pp.x - p.x) / len) * 0.55;
      ly = ((pp.y - p.y) / len) * 0.55;
    }
    const body = ctx.createRadialGradient(p.x + lx * r, p.y + ly * r, r * 0.05, p.x, p.y, r * 1.05);
    body.addColorStop(0, light);
    body.addColorStop(0.45, mid);
    body.addColorStop(1, dark);
    ctx.fillStyle = body;
    circlePath(ctx, p.x, p.y, r);
    ctx.fill();
    ctx.shadowBlur = 0;
    clippedImage(ctx, node.image, p.x, p.y, r, () => circlePath(ctx, p.x, p.y, r * 0.95));

    if (node.depth === 1) {
      ctx.strokeStyle = 'rgba(255,210,150,.55)';
      ctx.lineWidth = Math.max(1, r * 0.07);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * 1.7, r * 0.45, -0.35, 0, TAU);
      ctx.stroke();
    }
    if (flags.hover || flags.focus) {
      ctx.strokeStyle = '#ffd28a';
      ctx.lineWidth = 1.2;
      circlePath(ctx, p.x, p.y, r * 1.25 + (flags.hover ? Math.sin(t * 0.008) * 2 : 0));
      ctx.stroke();
    }
    ctx.restore();

    if (node.depth === 0 && r > 20 && !node.image) {
      label(ctx, node.short, p.x, p.y, { size: r * 0.4, font: FONT, weight: 700, baseline: 'middle', color: '#4a1a02', alpha });
    }
    const showLabel = r > 5 && alpha > 0.25 && !(node.depth === 0 && flags.focus) && (flags.role !== 'grand' || flags.hover);
    if (showLabel) {
      const big = flags.focus && node.depth > 0;
      const size = fontSize(r, 10, big ? 20 : 15, 0.38);
      const y = p.y + r * (node.depth === 1 ? 1.5 : 1.3) + 6;
      label(ctx, node.title.toUpperCase(), p.x, y, { size, font: FONT, color: '#fff4e4', alpha: alpha * (flags.hover ? 1 : 0.85), letterSpacing: 2.5 });
      if (node.subtitle && r > 14) {
        label(ctx, node.subtitle, p.x, y + size + 2, { size: 10.5, font: FONT, weight: 400, color: '#ffb347', alpha: alpha * 0.7, letterSpacing: 1 });
      }
    }
  },

  dock(ctx, d, { t }) {
    ctx.save();
    ctx.globalAlpha = d.alpha;
    ctx.strokeStyle = 'rgba(255,179,71,.5)';
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.moveTo(d.from.x, d.from.y);
    ctx.lineTo(d.x, d.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const r = d.r * (d.hover ? 1.12 : 1);
    const g = ctx.createRadialGradient(d.x - r * 0.3, d.y - r * 0.3, 2, d.x, d.y, r);
    g.addColorStop(0, '#fff3c4');
    g.addColorStop(0.5, '#ffb347');
    g.addColorStop(1, '#7a2b05');
    ctx.shadowColor = '#ff8a2a';
    ctx.shadowBlur = 30;
    ctx.fillStyle = g;
    circlePath(ctx, d.x, d.y, r);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffd28a';
    circlePath(ctx, d.x, d.y, r + 6 + Math.sin(t * 0.004) * 2);
    ctx.stroke();
    ctx.restore();

    label(ctx, '↩', d.x, d.y, { size: 18, baseline: 'middle', color: '#3a1402', weight: 700, alpha: d.alpha });
    label(ctx, (d.node.depth ? d.node.title : 'Sun').toUpperCase(), d.x, d.y + r + 12, { size: 10.5, font: FONT, color: '#fff4e4', alpha: d.alpha, letterSpacing: 2 });
  }
};