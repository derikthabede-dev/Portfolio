/* ==========================================================================
   THEME: QUANTUM SPHERE 3D (default)
   Nodes float in 3D on particle shells; auto-rotates; drag to orbit.
   When you dive in, the focused node becomes see-through glass and the
   nodes you came through become faint wireframes, so nothing blocks the view.
   ========================================================================== */
import { TAU, label, fontSize, circlePath, clippedImage } from '../draw';
import { GraphTheme, NodeFlags, ScreenPoint, ViewNode } from '../types';

const COLORS = ['#ffffff', '#7cffc4', '#6fb6ff', '#c59bff', '#ffd27c'];
const FONT = 'Exo 2';
const colorFor = (depth: number): string => COLORS[Math.min(Math.max(depth, 0), COLORS.length - 1)];

// Points on a unit sphere, used for the particle shell around the focused node.
const SHELL_POINTS = 380;
const SHELL: [number, number, number][] = Array.from({ length: SHELL_POINTS }, (_, i) => {
  const y = 1 - ((i + 0.5) / SHELL_POINTS) * 2;
  const ring = Math.sqrt(1 - y * y);
  const theta = i * 2.39996;
  return [Math.cos(theta) * ring, y, Math.sin(theta) * ring] as [number, number, number];
});

type NodeStyle = 'solid' | 'glass' | 'wire';

/** How the node should look: solid, glass (focused, dived in) or wire (an ancestor). */
function styleFor(node: ViewNode, flags: NodeFlags): NodeStyle {
  if (flags.focus && node.depth > 0) return 'glass';
  if (flags.role === 'ancestor') return 'wire';
  return 'solid';
}

function drawOrbitRings(ctx: CanvasRenderingContext2D, p: ScreenPoint, r: number, t: number): void {
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r * 1.45, r * 0.42, t * 0.0006, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r * 1.45, r * 0.42, -t * 0.0006 + 1.2, 0, TAU);
  ctx.stroke();
}

function drawSolid(ctx: CanvasRenderingContext2D, node: ViewNode, p: ScreenPoint, color: string, flags: NodeFlags, t: number): void {
  const r = p.r;
  const halo = ctx.createRadialGradient(p.x, p.y, r * 0.5, p.x, p.y, r * 2.2);
  halo.addColorStop(0, color + '55');
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  circlePath(ctx, p.x, p.y, r * 2.2);
  ctx.fill();

  const body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.05, p.x, p.y, r);
  body.addColorStop(0, 'rgba(255,255,255,.95)');
  body.addColorStop(0.3, color + 'cc');
  body.addColorStop(0.85, color + '33');
  body.addColorStop(1, color + '99');
  ctx.fillStyle = body;
  circlePath(ctx, p.x, p.y, r);
  ctx.fill();

  clippedImage(ctx, node.image, p.x, p.y, r, () => circlePath(ctx, p.x, p.y, r * 0.94));

  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.8, r * 0.03);
  circlePath(ctx, p.x, p.y, r);
  ctx.stroke();

  if (flags.focus || flags.hover) drawOrbitRings(ctx, p, r, t);
}

function drawGlass(ctx: CanvasRenderingContext2D, node: ViewNode, p: ScreenPoint, color: string, t: number): void {
  const r = p.r;
  // Very light fill: links, particles and nodes behind it stay visible.
  const body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.05, p.x, p.y, r);
  body.addColorStop(0, 'rgba(255,255,255,.22)');
  body.addColorStop(0.6, color + '14');
  body.addColorStop(1, color + '2a');
  ctx.fillStyle = body;
  circlePath(ctx, p.x, p.y, r);
  ctx.fill();

  clippedImage(ctx, node.image, p.x, p.y, r, () => circlePath(ctx, p.x, p.y, r * 0.94), 0.3);

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  circlePath(ctx, p.x, p.y, r);
  ctx.stroke();
  ctx.shadowBlur = 0;
  drawOrbitRings(ctx, p, r, t);
}

function drawWire(ctx: CanvasRenderingContext2D, p: ScreenPoint, color: string): void {
  ctx.globalAlpha *= 0.35;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 5]);
  circlePath(ctx, p.x, p.y, p.r);
  ctx.stroke();
  ctx.setLineDash([]);
}

export const quantumTheme: GraphTheme = {
  key: 'quantum',
  name: 'Quantum Sphere 3D',
  kickers: ['CORE', 'YEAR · SHELL 1', 'CHAPTER · SHELL 2', 'ENTRY · SHELL 3', 'DETAIL'],
  hint: 'Click a sphere to dive in · drag to orbit in 3D · click the parent / ↩ orb or press Esc to retrace',
  layout: { mode: '3d', rootRadius: 100, childRatio: 0.32, distance: 2.7 },
  autoRotate: 0.09,

  background(ctx, { W, H, view }) {
    const g = ctx.createRadialGradient(view.cx, view.cy, 0, view.cx, view.cy, Math.max(W, H) * 0.8);
    g.addColorStop(0, '#08283a');
    g.addColorStop(0.5, '#041624');
    g.addColorStop(1, '#01060b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  },

  /** Particle globe + rings around the focused node (the shell its children sit on). */
  underlay(ctx, { focus, cam, project }) {
    if (!focus.children.length) return;
    const R = focus.r * 2.7;
    ctx.save();
    for (const [sx, sy, sz] of SHELL) {
      const p = project({ x: focus.x + sx * R, y: focus.y + sy * R, z: focus.z + sz * R });
      if (p.behind) continue;
      const nearness = Math.max(0, Math.min(1, 0.5 - p.z / (R * cam.scale * 2)));
      ctx.globalAlpha = 0.08 + nearness * 0.5;
      ctx.fillStyle = nearness > 0.5 ? '#7cffc4' : '#2f6f8f';
      ctx.fillRect(p.x, p.y, 1.6 * p.P, 1.6 * p.P);
    }

    ctx.strokeStyle = '#6fb6ff';
    ctx.lineWidth = 0.7;
    ctx.globalAlpha = 0.16;
    const rings: [number[], number[]][] = [[[1, 0, 0], [0, 0, 1]], [[1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]]];
    for (const [a, b] of rings) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 72; i++) {
        const th = (i / 72) * TAU;
        const c = Math.cos(th), s = Math.sin(th);
        const p = project({
          x: focus.x + (a[0] * c + b[0] * s) * R * 1.08,
          y: focus.y + (a[1] * c + b[1] * s) * R * 1.08,
          z: focus.z + (a[2] * c + b[2] * s) * R * 1.08
        });
        if (p.behind) continue;
        if (started) ctx.lineTo(p.x, p.y);
        else { ctx.moveTo(p.x, p.y); started = true; }
      }
      ctx.stroke();
    }
    ctx.restore();
  },

  edge(ctx, a, b, alpha, { t }, node) {
    const fog = Math.max(0.25, Math.min(1, (a.P + b.P) / 2));
    const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    g.addColorStop(0, colorFor(node.depth - 1));
    g.addColorStop(1, colorFor(node.depth));

    ctx.save();
    ctx.globalAlpha = alpha * 0.5 * fog;
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(0.5, Math.min(2.4, b.r * 0.07));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // one light pulse travelling down the link
    const u = (t * 0.0003 + node.seed * 0.21) % 1;
    ctx.globalAlpha = alpha * fog;
    ctx.fillStyle = '#fff';
    ctx.shadowColor = '#7cffc4';
    ctx.shadowBlur = 10;
    circlePath(ctx, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, Math.max(1, Math.min(3, b.r * 0.08)));
    ctx.fill();
    ctx.restore();
  },

  node(ctx, node, p, alpha, flags, { t }) {
    const color = colorFor(node.depth);
    const fog = Math.max(0.3, Math.min(1, p.P * 1.1));
    const style = styleFor(node, flags);
    const r = p.r;

    ctx.save();
    ctx.globalAlpha = alpha * fog;
    if (style === 'solid') drawSolid(ctx, node, p, color, flags, t);
    else if (style === 'glass') drawGlass(ctx, node, p, color, t);
    else drawWire(ctx, p, color);
    ctx.restore();

    // labels
    if (node.depth === 0 && style === 'solid' && r > 18 && !node.image) {
      label(ctx, node.short, p.x, p.y, { size: r * 0.42, font: FONT, weight: 800, baseline: 'middle', color: '#03202a', alpha });
    } else if (style === 'glass' && r > 24) {
      label(ctx, node.title, p.x, p.y + (node.image ? r * 0.55 : 0), {
        size: fontSize(r, 14, 30, 0.28), font: FONT, weight: 800, baseline: 'middle',
        color: '#ffffff', glow: color, blur: 14, alpha, maxWidth: r * 1.6
      });
    } else if (style === 'wire') {
      if (r > 6) label(ctx, node.depth ? node.title : node.short, p.x, p.y + r + 6, { size: 10, font: FONT, color, alpha: alpha * 0.45 });
    } else if (r > 5 && alpha > 0.25 && (flags.role !== 'sibling' || flags.hover)) {
      label(ctx, node.title, p.x, p.y + r + 7, {
        size: fontSize(r, 10, 16, 0.42), font: FONT, weight: 600, color: '#e8fff6', glow: color, alpha: alpha * fog
      });
    }
  },

  dock(ctx, d, { t }) {
    ctx.save();
    ctx.globalAlpha = d.alpha;
    ctx.strokeStyle = 'rgba(124,255,196,.45)';
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.moveTo(d.from.x, d.from.y);
    ctx.lineTo(d.x, d.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const r = d.r * (d.hover ? 1.12 : 1);
    const g = ctx.createRadialGradient(d.x - r * 0.3, d.y - r * 0.35, 2, d.x, d.y, r);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.4, '#7cffc4');
    g.addColorStop(1, '#0b4d4a');
    ctx.fillStyle = g;
    ctx.shadowColor = '#7cffc4';
    ctx.shadowBlur = 24;
    circlePath(ctx, d.x, d.y, r);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#7cffc4';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, r * 1.5, r * 0.45, t * 0.001, 0, TAU);
    ctx.stroke();
    ctx.restore();

    label(ctx, '↩', d.x, d.y, { size: 18, baseline: 'middle', color: '#03202a', weight: 800, alpha: d.alpha });
    label(ctx, d.node.depth ? d.node.title : 'Core', d.x, d.y + r + 10, { size: 11, font: FONT, color: '#e8fff6', alpha: d.alpha });
  }
};