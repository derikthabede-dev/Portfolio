/* ==========================================================================
   THEME: HOLO HUD
   Synthwave grid, hexagon nodes, targeting brackets, glitch transitions.
   ========================================================================== */
import { label, fontSize, hexPath, clippedImage } from '../draw';
import { GraphTheme } from '../types';

const CYAN = '#00f0ff', PINK = '#ff2bd6', YELLOW = '#f9f871';
const COLORS = [YELLOW, PINK, CYAN, '#9d7bff'];
const colorFor = (depth: number): string => COLORS[Math.min(Math.max(depth, 0), COLORS.length - 1)];

export const holoTheme: GraphTheme = {
  key: 'holo',
  name: 'Holo HUD',
  kickers: ['> OPERATOR PROFILE', '> YEAR SECTOR', '> SUB-SECTOR', '> DATA FRAGMENT', '> DEEP FRAGMENT'],
  hint: '> CLICK HEX TO ENGAGE · CLICK PARENT / ESC TO RETRACE',
  layout: { mode: '2d', rootRadius: 100, childRatio: 0.32, distance: 2.6 },

  background(ctx, { W, H, t }) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#05020c');
    g.addColorStop(0.55, '#14052a');
    g.addColorStop(1, '#04010a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const horizon = H * 0.62, sunX = W * 0.36;
    const sun = ctx.createRadialGradient(sunX, horizon, 0, sunX, horizon, H * 0.5);
    sun.addColorStop(0, 'rgba(255,43,214,.28)');
    sun.addColorStop(1, 'transparent');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);

    // perspective grid floor
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizon, W, H - horizon);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,43,214,.35)';
    ctx.lineWidth = 1;
    const offset = (t * 0.00025) % 1;
    for (let i = 0; i < 22; i++) {
      const z = (i + offset) / 22;
      const y = horizon + (H - horizon) * Math.pow(z, 2.4);
      ctx.globalAlpha = z * 0.9;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.5;
    for (let i = -30; i <= 30; i++) {
      ctx.beginPath();
      ctx.moveTo(sunX + i * 6, horizon);
      ctx.lineTo(sunX + i * 160, H);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(0,240,255,.6)';
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.lineTo(W, horizon);
    ctx.stroke();
    ctx.globalAlpha = 1;
  },

  edge(ctx, a, b, alpha, { t }, node) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.75;
    ctx.strokeStyle = colorFor(node.depth);
    ctx.lineWidth = Math.max(0.6, Math.min(2, b.r * 0.06));
    ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -t * 0.03;
    ctx.shadowColor = colorFor(node.depth);
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  },

  node(ctx, node, p, alpha, flags, { t }) {
    const color = colorFor(node.depth);
    const r = p.r;

    ctx.save();
    ctx.globalAlpha = alpha;
    hexPath(ctx, p.x, p.y, r);
    ctx.fillStyle = '#12052a';
    ctx.fill();
    const shine = ctx.createLinearGradient(p.x, p.y - r, p.x, p.y + r);
    shine.addColorStop(0, color + '55');
    shine.addColorStop(1, 'transparent');
    ctx.fillStyle = shine;
    ctx.fill();
    clippedImage(ctx, node.image, p.x, p.y, r, () => hexPath(ctx, p.x, p.y, r * 0.82), 0.9);

    hexPath(ctx, p.x, p.y, r);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = alpha * 0.5;
    ctx.lineWidth = 1;
    hexPath(ctx, p.x, p.y, r * 0.82);
    ctx.stroke();

    if (flags.focus) {
      ctx.globalAlpha = alpha * 0.8;
      ctx.setLineDash([r * 0.2, r * 0.1]);
      ctx.strokeStyle = PINK;
      hexPath(ctx, p.x, p.y, r * 1.25, t * 0.0004);
      ctx.stroke();
      ctx.setLineDash([]);

      // targeting brackets
      const s = r * 1.55, len = r * 0.35;
      ctx.strokeStyle = YELLOW;
      ctx.lineWidth = 2;
      ctx.globalAlpha = alpha * (0.6 + 0.4 * Math.sin(t * 0.006));
      const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (const [sx, sy] of corners) {
        ctx.beginPath();
        ctx.moveTo(p.x + sx * s, p.y + sy * (s - len));
        ctx.lineTo(p.x + sx * s, p.y + sy * s);
        ctx.lineTo(p.x + sx * (s - len), p.y + sy * s);
        ctx.stroke();
      }
    } else if (flags.hover) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = YELLOW;
      ctx.lineWidth = 1.5;
      hexPath(ctx, p.x, p.y, r * 1.18);
      ctx.stroke();
    }
    ctx.restore();

    if (r > 45) {
      if (!node.image) {
        label(ctx, node.depth === 0 ? node.short : node.title, p.x, p.y, {
          size: fontSize(r, 12, node.depth === 0 ? r * 0.45 : 30, node.depth === 0 ? 0.45 : 0.26),
          font: 'Audiowide', weight: 400, baseline: 'middle', color: '#fff', glow: color, alpha, maxWidth: r * 1.55
        });
      } else {
        label(ctx, node.title, p.x, p.y + r * 1.02 + 24, { size: 16, font: 'Audiowide', weight: 400, color: '#fff', glow: color, alpha });
      }
      if (node.subtitle) {
        label(ctx, `[${node.subtitle.toUpperCase()}]`, p.x, p.y + r * 1.02 + 8, { size: 12, font: 'Share Tech Mono', color, alpha: alpha * 0.9, letterSpacing: 1 });
      }
    } else if (r > 4 && alpha > 0.25) {
      const size = fontSize(r, 10, 15, 0.4);
      const strong = r > 14;
      label(ctx, node.title, p.x, p.y + r + 6, {
        size, font: strong ? 'Audiowide' : 'Share Tech Mono', weight: 400,
        color: strong ? '#fff' : color, glow: strong ? color : null, alpha: alpha * 0.95
      });
      if (strong && node.subtitle) {
        label(ctx, `[${node.subtitle.toUpperCase()}]`, p.x, p.y + r + 9 + size, { size: 10, font: 'Share Tech Mono', color, alpha: alpha * 0.8, letterSpacing: 1 });
      }
    }
  },

  dock(ctx, d, { t }) {
    ctx.save();
    ctx.globalAlpha = d.alpha;
    ctx.strokeStyle = YELLOW;
    ctx.setLineDash([3, 5]);
    ctx.lineDashOffset = t * 0.03;
    ctx.beginPath();
    ctx.moveTo(d.from.x, d.from.y);
    ctx.lineTo(d.x, d.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const r = d.r * (d.hover ? 1.12 : 1);
    hexPath(ctx, d.x, d.y, r);
    ctx.fillStyle = 'rgba(40,10,40,.9)';
    ctx.fill();
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 2;
    ctx.shadowColor = YELLOW;
    ctx.shadowBlur = 18;
    ctx.stroke();
    ctx.restore();

    label(ctx, '◄◄', d.x, d.y, { size: 12, baseline: 'middle', color: YELLOW, alpha: d.alpha });
    label(ctx, `RETRACE: ${(d.node.depth ? d.node.title : d.node.short).toUpperCase()}`, d.x, d.y + r + 8, { size: 10, font: 'Share Tech Mono', color: YELLOW, alpha: d.alpha, letterSpacing: 1 });
  }
};