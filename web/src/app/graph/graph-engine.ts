/* ==========================================================================
   GRAPH ENGINE
   Renders the portfolio tree as an interactive node graph on a <canvas>.
     setData(records)  rebuilds the tree from the flat node list
                       (keeps animation state, supports unlimited depth)
     setTheme(theme)   swaps layout + drawing at runtime (2D or 3D)
     navigateTo(id)    dive into a node;  retrace() goes back one level
   Navigation: click a child to dive in; click the parent, the ↩ dock at the
   screen edge, a breadcrumb, or press Esc to retrace.
   ========================================================================== */
import { TAU, initials } from './draw';
import {
  Camera, Dock, GraphRecord, GraphTheme, LayoutOptions, NodeRole, Scene, ScreenPoint, ViewNode, Viewport, WorldPoint
} from './types';

const DEFAULT_LAYOUT: LayoutOptions = {
  mode: '2d',
  rootRadius: 100,
  childRatio: 0.32,
  distance: 2.6,
  fan: Math.PI * 1.25,
  fullCircle: false,
  spin: null
};

const FOCAL_LENGTH = 1100;
const PANEL_SPACE = 410;
const MOBILE_BREAKPOINT = 900;
const EDGE_MARGIN = 100;
const BOTTOM_MARGIN = 110; // keeps the dock clear of the Contact button

export interface GraphEngineOptions {
  /** Called whenever the focused node changes (click, breadcrumb, Esc…). */
  onNavigate?: (id: string) => void;
  /** Optional tooltip element the engine positions under the pointer. */
  tooltip?: HTMLElement | null;
}

type Vec3 = [number, number, number];
const normalize = (v: Vec3): Vec3 => {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class GraphEngine {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly view: Viewport = { cx: 0, cy: 0, x0: 0, y0: 0, w: 0, h: 0 };
  private readonly cam: Camera = { x: 0, y: 0, z: 0, scale: 0.02, yaw: 0.4, pitch: -0.28, userZoom: 1 };
  private readonly pointer = { x: -1e4, y: -1e4, drag: null as { x: number; y: number; moved: number } | null };
  private readonly images = new Map<string, { img: HTMLImageElement; ready: boolean }>();

  private theme: GraphTheme | null = null;
  private layout: LayoutOptions = DEFAULT_LAYOUT;
  private nodes: ViewNode[] = [];
  private byId = new Map<string, ViewNode>();
  private root: ViewNode | null = null;
  private focus: ViewNode | null = null;
  private dock: Dock | null = null;
  private panelHoverId: string | null = null;
  private lastNavigationAt = 0;
  private lastFrameAt = performance.now();
  private width = 0;
  private height = 0;
  private frameId = 0;
  private tooltipNodeId: string | null = null;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly options: GraphEngineOptions = {}) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not supported in this browser.');
    this.ctx = ctx;

    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('resize', this.resize);

    this.resize();
    this.frameId = requestAnimationFrame(this.frame);
  }

  /* ======================= public API ======================= */

  get focusId(): string | null {
    return this.focus?.id ?? null;
  }

  setData(records: readonly GraphRecord[], { includeDrafts = false } = {}): void {
    const visible = records.filter(r => includeDrafts || r.isPublished);
    const childrenByParent = new Map<string | null, GraphRecord[]>();
    for (const record of visible) {
      const list = childrenByParent.get(record.parentId) ?? [];
      list.push(record);
      childrenByParent.set(record.parentId, list);
    }
    childrenByParent.forEach(list => list.sort((a, b) => a.sortOrder - b.sortOrder));

    const rootRecord = childrenByParent.get(null)?.[0];
    if (!rootRecord) return;

    const previous = this.byId;
    this.byId = new Map();
    this.nodes = [];

    const build = (record: GraphRecord, parent: ViewNode | null, depth: number, index: number): ViewNode => {
      // Re-use the old view node so positions and fades continue smoothly.
      const node: ViewNode = previous.get(record.id) ?? this.createViewNode(record, parent);
      Object.assign(node, {
        id: record.id,
        title: record.title || 'Untitled',
        subtitle: record.subtitle || '',
        short: initials(record.title || '?'),
        mediaUrl: record.mediaUrl,
        isDraft: !record.isPublished,
        parent,
        depth,
        index,
        seed: this.nodes.length,
        children: []
      });
      this.nodes.push(node);
      this.byId.set(node.id, node);
      (childrenByParent.get(record.id) ?? []).forEach((child, i) => node.children.push(build(child, node, depth + 1, i)));
      return node;
    };
    this.root = build(rootRecord, null, 0, 0);

    // Keep the current focus; if it was removed or hidden, fall back to the nearest surviving ancestor.
    const previousFocusId = this.focus?.id ?? null;
    let candidate = this.focus;
    while (candidate && !this.byId.has(candidate.id)) candidate = candidate.parent;
    this.focus = candidate ? this.byId.get(candidate.id)! : this.root;
    this.updateTargets();
    if (this.focus.id !== previousFocusId) this.options.onNavigate?.(this.focus.id);
  }

  setTheme(theme: GraphTheme): void {
    const previousMode = this.layout.mode;
    this.theme = theme;
    this.layout = { ...DEFAULT_LAYOUT, ...theme.layout };
    theme.init?.();
    if (!this.is3D) this.cam.z = 0;
    if (previousMode !== this.layout.mode) this.cam.scale *= 0.4; // small zoom-out between 2D and 3D
  }

  navigateTo(id: string): void {
    const node = this.byId.get(id);
    if (node) this.navigate(node);
  }

  retrace(): void {
    if (this.focus?.parent) this.navigate(this.focus.parent);
  }

  setPanelHover(id: string | null): void {
    this.panelHoverId = id;
  }

  destroy(): void {
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('wheel', this.onWheel);
  }

  /* ======================= navigation ======================= */

  private get is3D(): boolean {
    return this.layout.mode === '3d';
  }

  private navigate(node: ViewNode): void {
    this.focus = node;
    this.cam.userZoom = 1;
    this.lastNavigationAt = performance.now();
    this.updateTargets();
    this.options.onNavigate?.(node.id);
  }

  /** Decides how visible each node is, relative to the focused node. */
  private updateTargets(): void {
    const focus = this.focus;
    if (!focus) return;
    const ancestors = new Set<ViewNode>();
    for (let p = focus.parent; p; p = p.parent) ancestors.add(p);

    for (const node of this.nodes) {
      let alpha = 0.06;
      let role: NodeRole = 'ghost';
      if (node === focus) { alpha = 1; role = 'focus'; }
      else if (node.parent === focus) { alpha = 1; role = 'child'; }
      else if (node.parent && node.parent.parent === focus) { alpha = 0.5; role = 'grand'; }
      else if (ancestors.has(node)) { alpha = 0.8; role = 'ancestor'; }
      else if (focus.parent && node.parent === focus.parent) { alpha = 0.28; role = 'sibling'; }
      node.targetAlpha = alpha;
      node.role = role;
    }
  }

  private createViewNode(record: GraphRecord, parent: ViewNode | null): ViewNode {
    return {
      id: record.id, title: '', subtitle: '', short: '', mediaUrl: null, image: null, isDraft: false,
      parent, children: [], depth: 0, index: 0, seed: 0,
      x: parent?.x ?? 0, y: parent?.y ?? 0, z: parent?.z ?? 0, r: 0, angle: 0,
      alpha: 0, targetAlpha: 0, role: 'ghost',
      screen: { x: 0, y: 0, r: 0, z: 0, P: 1, dx: 0, dy: 0 }
    };
  }

  /* ======================= layout ======================= */

  private layoutChildren2D(node: ViewNode, time: number): void {
    const count = node.children.length;
    if (!count) return;
    const { childRatio, distance: distanceFactor, fan, fullCircle, spin } = this.layout;
    const childRadius = node.r * childRatio;
    const distance = node.r * distanceFactor;
    const extra = spin ? spin(node, time) : 0;

    node.children.forEach((child, i) => {
      let angle: number;
      if (!node.parent || fullCircle) {
        angle = -Math.PI / 2 + (i * TAU) / count + extra + (node.parent ? node.angle : 0);
      } else {
        const span = count > 1 ? Math.min(fan, 0.8 * count) : 0;
        angle = node.angle - span / 2 + (count > 1 ? (i * span) / (count - 1) : 0);
      }
      child.angle = angle;
      child.x = node.x + Math.cos(angle) * distance;
      child.y = node.y + Math.sin(angle) * distance;
      child.z = 0;
      child.r = childRadius;
      this.layoutChildren2D(child, time);
    });
  }

  private layoutChildren3D(node: ViewNode): void {
    const count = node.children.length;
    if (!count) return;
    const childRadius = node.r * this.layout.childRatio;
    const distance = node.r * this.layout.distance;

    node.children.forEach((child, i) => {
      let dir: Vec3;
      if (!node.parent) {
        // Root: spread years over a sphere (golden-angle spiral).
        const y = 1 - ((i + 0.5) / count) * 2;
        const ring = Math.sqrt(1 - y * y);
        const theta = i * 2.39996 + 0.6;
        dir = normalize([Math.cos(theta) * ring, y * 0.55, Math.sin(theta) * ring]);
      } else {
        // Deeper levels: a cone pointing away from the grand-parent.
        const out = normalize([node.x - node.parent.x, node.y - node.parent.y, node.z - node.parent.z]);
        const helper: Vec3 = Math.abs(out[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        const u = normalize(cross(out, helper));
        const v = cross(out, u);
        const tilt = count === 1 ? 0 : 1.0;
        const phase = (i * TAU) / count + node.seed;
        dir = [0, 1, 2].map(k =>
          out[k] * Math.cos(tilt) + (u[k] * Math.cos(phase) + v[k] * Math.sin(phase)) * Math.sin(tilt)) as Vec3;
      }
      child.x = node.x + dir[0] * distance;
      child.y = node.y + dir[1] * distance;
      child.z = node.z + dir[2] * distance;
      child.r = childRadius;
      this.layoutChildren3D(child);
    });
  }

  private computeLayout(time: number): void {
    const root = this.root!;
    Object.assign(root, { x: 0, y: 0, z: 0, r: this.layout.rootRadius, angle: 0 });
    if (this.is3D) this.layoutChildren3D(root);
    else this.layoutChildren2D(root, time);
  }

  /* ======================= camera ======================= */

  private extentOf(node: ViewNode): number {
    return node.children.length
      ? node.r * this.layout.distance + node.r * this.layout.childRatio * 1.9
      : node.r * 4;
  }

  private fitScale(node: ViewNode): number {
    return ((Math.min(this.view.w, this.view.h) * 0.43) / this.extentOf(node)) * this.cam.userZoom;
  }

  private moveCamera(dt: number): void {
    const focus = this.focus!;
    const cam = this.cam;
    const target = this.fitScale(focus);
    const zoomingIn = target > cam.scale;
    // Zoom in: travel first, then scale. Zoom out: scale first, then travel.
    const moveRate = 1 - Math.exp(-dt * (zoomingIn ? 5.2 : 3.0));
    const scaleRate = 1 - Math.exp(-dt * (zoomingIn ? 2.8 : 4.6));
    cam.x += (focus.x - cam.x) * moveRate;
    cam.y += (focus.y - cam.y) * moveRate;
    cam.z += (focus.z - cam.z) * moveRate;
    cam.scale = Math.exp(Math.log(cam.scale) + (Math.log(target) - Math.log(cam.scale)) * scaleRate);
  }

  /** World point → screen point. */
  private readonly project = (point: WorldPoint): ScreenPoint => {
    const { cam, view } = this;
    const x = point.x - cam.x;
    const y = point.y - cam.y;
    const z = (point.z ?? 0) - cam.z;
    const r = point.r ?? 0;

    if (!this.is3D) {
      return { x: view.cx + x * cam.scale, y: view.cy + y * cam.scale, r: r * cam.scale, z: 0, P: 1, dx: x, dy: y };
    }

    const cosYaw = Math.cos(cam.yaw), sinYaw = Math.sin(cam.yaw);
    const x1 = x * cosYaw - z * sinYaw;
    const z1 = x * sinYaw + z * cosYaw;
    const cosPitch = Math.cos(cam.pitch), sinPitch = Math.sin(cam.pitch);
    const y1 = y * cosPitch - z1 * sinPitch;
    const z2 = y * sinPitch + z1 * cosPitch;

    const depth = z2 * cam.scale;
    const denominator = FOCAL_LENGTH + depth;
    if (denominator < 60) return { behind: true, x: 0, y: 0, r: 0, z: depth, P: 0, dx: x1, dy: y1 };

    const P = FOCAL_LENGTH / denominator;
    return { x: view.cx + x1 * cam.scale * P, y: view.cy + y1 * cam.scale * P, r: r * cam.scale * P, z: depth, P, dx: x1, dy: y1 };
  };

  /* ======================= dock (off-screen parent) ======================= */

  private computeDock(now: number): Dock | null {
    const focus = this.focus!;
    if (!focus.parent) return null;
    const { view } = this;
    const from = focus.screen;
    const parent = focus.parent.screen;
    const offScreen = parent.behind
      || parent.x < view.x0 + EDGE_MARGIN || parent.x > view.x0 + view.w - EDGE_MARGIN
      || parent.y < view.y0 + EDGE_MARGIN || parent.y > view.y0 + view.h - BOTTOM_MARGIN;
    if (!offScreen) return null;

    let dx = parent.behind ? parent.dx : parent.x - from.x;
    let dy = parent.behind ? parent.dy : parent.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    dx /= length;
    dy /= length;

    const tx = dx > 0 ? (view.x0 + view.w - EDGE_MARGIN - from.x) / dx : dx < 0 ? (view.x0 + EDGE_MARGIN - from.x) / dx : Infinity;
    const ty = dy > 0 ? (view.y0 + view.h - BOTTOM_MARGIN - from.y) / dy : dy < 0 ? (view.y0 + EDGE_MARGIN - from.y) / dy : Infinity;
    const t = Math.max(0, Math.min(tx, ty));
    const x = from.x + dx * t;
    const y = from.y + dy * t;

    return {
      x, y, r: 30,
      from: { x: from.x + dx * from.r * 1.05, y: from.y + dy * from.r * 1.05 },
      node: focus.parent,
      alpha: Math.min(1, (now - this.lastNavigationAt) / 700),
      hover: Math.hypot(this.pointer.x - x, this.pointer.y - y) < 38
    };
  }

  /* ======================= picking & input ======================= */

  private pick(x: number, y: number): ViewNode | null {
    const focus = this.focus;
    if (!focus) return null;
    if (this.dock && Math.hypot(x - this.dock.x, y - this.dock.y) < this.dock.r + 8) return focus.parent;

    let best: ViewNode | null = null;
    let bestScore = Infinity;
    for (const node of this.nodes) {
      const s = node.screen;
      // The focused node is skipped so it never blocks clicks on nodes behind it.
      if (node === focus || s.behind || node.alpha < 0.18) continue;
      const hitRadius = Math.max(s.r, 14);
      const distance = Math.hypot(x - s.x, y - s.y);
      if (distance < hitRadius && distance / hitRadius < bestScore) {
        bestScore = distance / hitRadius;
        best = node;
      }
    }
    return best;
  }

  private readonly onPointerMove = (e: PointerEvent): void => {
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    const drag = this.pointer.drag;
    if (drag && this.is3D) {
      this.cam.yaw += (e.clientX - drag.x) * 0.006;
      this.cam.pitch = Math.max(-1.2, Math.min(1.2, this.cam.pitch + (e.clientY - drag.y) * 0.004));
      drag.moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
      drag.x = e.clientX;
      drag.y = e.clientY;
    }
  };

  private readonly onPointerDown = (e: PointerEvent): void => {
    this.pointer.drag = { x: e.clientX, y: e.clientY, moved: 0 };
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    const moved = this.pointer.drag?.moved ?? 0;
    this.pointer.drag = null;
    if (moved > 6) return; // it was a drag, not a click
    const node = this.pick(e.clientX, e.clientY);
    if (node) this.navigate(node);
  };

  private readonly onPointerLeave = (): void => {
    this.pointer.x = this.pointer.y = -1e4;
    this.pointer.drag = null;
  };

  private readonly onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.cam.userZoom = Math.max(0.55, Math.min(2.2, this.cam.userZoom * (e.deltaY > 0 ? 0.92 : 1.08)));
  };

  private readonly resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const desktop = this.width > MOBILE_BREAKPOINT;
    this.view.w = desktop ? this.width - PANEL_SPACE : this.width;
    this.view.h = desktop ? this.height : this.height * 0.58;
    this.view.cx = this.view.w / 2;
    this.view.cy = this.view.h / 2 + (desktop ? 10 : 30);
  };

  /* ======================= render loop ======================= */

  private getImage(url: string | null): HTMLImageElement | null {
    if (!url) return null;
    let entry = this.images.get(url);
    if (!entry) {
      const img = new Image();
      const created = { img, ready: false };
      img.onload = () => { created.ready = true; };
      img.src = url;
      this.images.set(url, created);
      entry = created;
    }
    return entry.ready ? entry.img : null;
  }

  private readonly frame = (now: number): void => {
    this.frameId = requestAnimationFrame(this.frame);
    const theme = this.theme;
    if (!this.root || !this.focus || !theme) return;

    const dt = Math.min(0.05, (now - this.lastFrameAt) / 1000);
    this.lastFrameAt = now;

    this.computeLayout(now);
    if (this.is3D && !this.pointer.drag) this.cam.yaw += dt * (theme.autoRotate ?? 0.07);
    this.moveCamera(dt);

    const fade = 1 - Math.exp(-dt * 5);
    for (const node of this.nodes) {
      node.alpha += (node.targetAlpha - node.alpha) * fade;
      node.screen = this.project(node);
      node.image = this.getImage(node.mediaUrl);
    }

    const scene: Scene = {
      W: this.width, H: this.height, t: now, dt, cam: this.cam, view: this.view,
      focus: this.focus, nodes: this.nodes, project: this.project
    };
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    theme.background(ctx, scene);
    theme.underlay?.(ctx, scene);

    this.drawEdges(theme, scene);
    this.dock = this.computeDock(now);
    this.drawNodes(theme, scene);
    if (this.dock) theme.dock(ctx, this.dock, scene);

    this.updatePointerFeedback();
  };

  private drawEdges(theme: GraphTheme, scene: Scene): void {
    for (const node of this.nodes) {
      if (!node.parent) continue;
      const alpha = Math.min(node.alpha, node.parent.alpha) * (node.isDraft ? 0.5 : 1);
      const a = node.parent.screen;
      const b = node.screen;
      if (alpha < 0.02 || a.behind || b.behind) continue;
      theme.edge(this.ctx, a, b, alpha, scene, node);
    }
  }

  private drawNodes(theme: GraphTheme, scene: Scene): void {
    const { width, height, focus, dock } = this;
    const isVisible = (node: ViewNode): boolean => {
      const s = node.screen;
      const pad = s.r * 3 + 80;
      return node.alpha > 0.02 && !s.behind && s.r > 0.5
        && s.x > -pad && s.x < width + pad && s.y > -pad && s.y < height + pad;
    };
    const visible = this.nodes.filter(isVisible);
    if (this.is3D) visible.sort((a, b) => b.screen.z - a.screen.z); // far → near

    const hovered = this.pick(this.pointer.x, this.pointer.y);
    for (const node of visible) {
      let alpha = node.alpha * (node.isDraft ? 0.55 : 1);
      if (dock && node === focus!.parent) alpha *= 0.3;
      theme.node(this.ctx, node, node.screen, alpha, {
        focus: node === focus,
        hover: node === hovered || node.id === this.panelHoverId,
        role: node.role
      }, scene);
    }
  }

  private updatePointerFeedback(): void {
    const node = this.pick(this.pointer.x, this.pointer.y);
    this.canvas.style.cursor = node ? 'pointer' : this.is3D ? 'grab' : 'default';

    const tooltip = this.options.tooltip;
    if (!tooltip) return;
    if (!node) {
      tooltip.style.opacity = '0';
      this.tooltipNodeId = null;
      return;
    }
    if (node.id !== this.tooltipNodeId) { // only rebuild the text when the hovered node changes
      this.tooltipNodeId = node.id;
      const isBack = node === this.focus?.parent;
      const title = document.createElement('b');
      title.textContent = `${isBack ? '↩ ' : ''}${node.title}${node.isDraft ? ' (draft)' : ''}`;
      const subtitle = document.createElement('small');
      subtitle.textContent = node.subtitle;
      tooltip.replaceChildren(title, ...(node.subtitle ? [subtitle] : []));
    }
    tooltip.style.opacity = '1';
    tooltip.style.transform = `translate(${this.pointer.x + 16}px, ${this.pointer.y + 14}px)`;
  }
}