/* ==========================================================================
   THEME: NEURAL CONSTELLATION
   Glowing synapses, particles flowing along curved links, parallax stars.
   ========================================================================== */
import { label, fontSize, circlePath, clippedImage } from '../draw';
import { GraphTheme } from '../types';

const COLORS = ['#4cf0ff', '#b48cff', '#4cf0ff', '#ff7ad9'];
const FONT = 'Orbitron';
const colorFor = (depth: number): string => COLORS[Math.min(Math.max(depth, 0), COLORS.length - 1)];

interface Star { x: number; y: number; depth: number; size: number; phase: number }
let stars: Star[] = [];

export const constellationTheme: GraphTheme = {
  key: 'constellation',
  name: 'Neural Constellation',
  kickers: ['IDENTITY CORE', 'YEAR NODE', 'CHAPTER', 'ENTRY', 'DETAIL'],
  hint: 'Click a node to dive in · click the parent node, the ↩ orb or press Esc to retrace · scroll to zoom',
  layout: { mode: '2d', rootRadius: 100, childRatio: 0.32, distance: 2.6 },

  init() {
    stars = Array.from({ length: 520 }, () => ({
      x: Math.random(), y: Math.random(), depth: Math.random() * 0.9 + 0.1,
      size: Math.random() * 1.4 + 0.2, phase: Math.random() * 6
    }));
  },

  background(ctx, { W, H, t, cam }) {
    const g = ctx.createRadialGradient(W * 0.38, H * 0.45, 0, W * 0.38, H * 0.45, Math.max(W, H) * 0.8);
    g.addColorStop(0, '#0c1636');
    g.addColorStop(0.45, '#070b1e');
    g.addColorStop(1, '#020309');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const nebulae: [number, number, string][] = [
      [0.25, 0.3, 'rgba(120,80,255,0.10)'], [0.7, 0.7, 'rgba(40,200,255,0.08)'], [0.55, 0.2, 'rgba(255,80,200,0.05)']
    ];
    nebulae.forEach(([nx, ny, color], i) => {
      const x = (nx * W - cam.x * 0.03 * (i + 1)) % W;
      const y = (ny * H - cam.y * 0.03 * (i + 1)) % H;
      const n = ctx.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.45);
      n.addColorStop(0, color);
      n.addColorStop(1, 'transparent');
      ctx.fillStyle = n;
      ctx.fillRect(0, 0, W, H);
    });

    const zoom = Math.log(cam.scale + 1e-6);
    for (const s of stars) {
      let x = (s.x * W - cam.x * cam.scale * 0.015 * s.depth + zoom * 40 * s.depth * (s.x - 0.5)) % W;
      let y = (s.y * H - cam.y * cam.scale * 0.015 * s.depth + zoom * 40 * s.depth * (s.y - 0.5)) % H;
      if (x < 0) x += W;
      if (y < 0) y += H;
      ctx.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(t * 0.001 * s.depth + s.phase))) * s.depth;
      ctx.fillStyle = s.depth > 0.8 ? '#bfe9ff' : '#7d8cc7';
      ctx.fillRect(x, y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  },
  edge(ctx, a, b, alpha, { t }, node) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const cx = mx - (b.y - a.y) * 0.12, cy = my + (b.x - a.x) * 0.12;
    const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    g.addColorStop(0, colorFor(node.depth - 1));
    g.addColorStop(1, colorFor(node.depth));

    ctx.save();
    ctx.globalAlpha = alpha * 0.55;
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(0.6, Math.min(2.2, b.r * 0.08));
    ctx.shadowColor = colorFor(node.depth);
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(cx, cy, b.x, b.y);
    ctx.stroke();

    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 14;
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.00022 * (1 + node.depth * 0.3) + node.seed * 0.137 + k / 3) % 1;
      const iu = 1 - u;
      const x = iu * iu * a.x + 2 * iu * u * cx + u * u * b.x;
      const y = iu * iu * a.y + 2 * iu * u * cy + u * u * b.y;
      circlePath(ctx, x, y, Math.max(0.8, Math.min(2.6, b.r * 0.07)));
      ctx.fill();
    }
    ctx.restore();
  },
  node(ctx, node, p, alpha, flags, { t }) {
    const color = colorFor(node.depth);
    const r = p.r;
    const pulse = 1 + Math.sin(t * 0.002 + node.seed) * 0.04;

    ctx.save();
    ctx.globalAlpha = alpha;
    const halo = ctx.createRadialGradient(p.x, p.y, r * 0.3, p.x, p.y, r * (flags.hover ? 3 : 2.3) * pulse);
    halo.addColorStop(0, color + '88');
    halo.addColorStop(0.4, color + '22');
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    circlePath(ctx, p.x, p.y, r * 3 * pulse);
    ctx.fill();

    const core = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.35, r * 0.05, p.x, p.y, r);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.25, color);
    core.addColorStop(1, '#0a1030');
    ctx.fillStyle = core;
    circlePath(ctx, p.x, p.y, r);
    ctx.fill();
    clippedImage(ctx, node.image, p.x, p.y, r, () => circlePath(ctx, p.x, p.y, r * 0.93));

    ctx.lineWidth = Math.max(1, r * 0.04);
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    circlePath(ctx, p.x, p.y, r);
    ctx.stroke();
    if (flags.focus || flags.hover) {
      ctx.setLineDash([r * 0.15, r * 0.12]);
      ctx.lineDashOffset = -t * 0.02;
      ctx.globalAlpha = alpha * 0.8;
      circlePath(ctx, p.x, p.y, r * 1.28);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    const inner = !node.image && r > 26;
    if (node.depth === 0 && inner) {
      label(ctx, node.short, p.x, p.y, { size: r * 0.42, font: FONT, weight: 800, baseline: 'middle', color: '#061026', alpha });
    } else if (flags.focus && inner) {
      label(ctx, node.title, p.x, p.y, { size: fontSize(r, 12, 30, 0.34), font: FONT, weight: 700, baseline: 'middle', color: '#061026', alpha, maxWidth: r * 1.6 });
    } else if (r > 5 && alpha > 0.25) {
      label(ctx, node.title, p.x, p.y + r * 1.35 + 6, {
        size: fontSize(r, 10, 16, 0.4), font: FONT, color: '#e6f6ff', glow: color, alpha: alpha * (flags.hover ? 1 : 0.85), letterSpacing: 1
      });
    }
  },
  dock(ctx, d, { t }) {
    ctx.save();
    ctx.globalAlpha = d.alpha;
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = '#b48cff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(d.from.x, d.from.y);
    ctx.lineTo(d.x, d.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const r = d.r * (d.hover ? 1.12 : 1) + Math.sin(t * 0.004) * 2;
    const glow = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, r * 2.2);
    glow.addColorStop(0, 'rgba(180,140,255,.55)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    circlePath(ctx, d.x, d.y, r * 2.2);
    ctx.fill();
    ctx.fillStyle = '#120a2e';
    ctx.strokeStyle = '#b48cff';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#b48cff';
    ctx.shadowBlur = 18;
    circlePath(ctx, d.x, d.y, r);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    label(ctx, '↩', d.x, d.y, { size: 18, baseline: 'middle', color: '#e9dcff', alpha: d.alpha });
    label(ctx, d.node.depth ? d.node.title : d.node.short, d.x, d.y + r + 8, { size: 11, font: FONT, color: '#e9dcff', glow: '#b48cff', alpha: d.alpha, letterSpacing: 1 });
  }
};