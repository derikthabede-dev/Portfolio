/* ==========================================================================
   GRAPH TYPES
   The graph is framework-free TypeScript: the engine knows nothing about
   Angular, so it can be tested and reused on its own.
   ========================================================================== */

export type ThemeKey = 'quantum' | 'constellation' | 'orbital' | 'holo' | 'circuit';

/** The minimum the engine needs from a portfolio node. */
export interface GraphRecord {
  id: string;
  parentId: string | null;
  title: string;
  subtitle: string;
  mediaUrl: string | null;
  isPublished: boolean;
  sortOrder: number;
}

export type NodeRole = 'focus' | 'child' | 'grand' | 'ancestor' | 'sibling' | 'ghost';

export interface WorldPoint {
  x: number;
  y: number;
  z?: number;
  r?: number;
}

/** A world point projected onto the screen. P = perspective factor (1 in 2D). */
export interface ScreenPoint {
  x: number;
  y: number;
  r: number;
  z: number;
  P: number;
  dx: number;
  dy: number;
  behind?: boolean;
}

/** A node as the engine sees it: tree links + animated position/visibility. */
export interface ViewNode {
  id: string;
  title: string;
  subtitle: string;
  short: string;
  mediaUrl: string | null;
  image: HTMLImageElement | null;
  isDraft: boolean;
  parent: ViewNode | null;
  children: ViewNode[];
  depth: number;
  index: number;
  seed: number;
  x: number;
  y: number;
  z: number;
  r: number;
  angle: number;
  alpha: number;
  targetAlpha: number;
  role: NodeRole;
  screen: ScreenPoint;
}

export interface NodeFlags {
  focus: boolean;
  hover: boolean;
  role: NodeRole;
}

export interface Camera {
  x: number;
  y: number;
  z: number;
  scale: number;
  yaw: number;
  pitch: number;
  userZoom: number;
}

export interface Viewport {
  cx: number;
  cy: number;
  x0: number;
  y0: number;
  w: number;
  h: number;
}

/** Everything a theme may need while drawing one frame. */
export interface Scene {
  W: number;
  H: number;
  t: number;
  dt: number;
  cam: Camera;
  view: Viewport;
  focus: ViewNode;
  nodes: ViewNode[];
  project: (point: WorldPoint) => ScreenPoint;
}

/** The "↩" marker shown at the screen edge when the parent node is off-screen. */
export interface Dock {
  x: number;
  y: number;
  r: number;
  from: { x: number; y: number };
  node: ViewNode;
  alpha: number;
  hover: boolean;
}

export interface LayoutOptions {
  mode: '2d' | '3d';
  rootRadius: number;
  /** child radius = parent radius × childRatio */
  childRatio: number;
  /** child distance = parent radius × distance */
  distance: number;
  /** angle spread for sub-levels in 2D */
  fan: number;
  /** 2D: place every level on a full circle */
  fullCircle: boolean;
  /** 2D: extra rotation per frame (orbiting) */
  spin: ((node: ViewNode, time: number) => number) | null;
}

/** A "look". Each theme only draws — the engine owns layout, camera and input. */
export interface GraphTheme {
  key: ThemeKey;
  name: string;
  /** Panel labels per depth, e.g. ['CORE', 'YEAR', ...] */
  kickers: string[];
  hint: string;
  layout?: Partial<LayoutOptions>;
  autoRotate?: number;
  init?(): void;
  background(ctx: CanvasRenderingContext2D, scene: Scene): void;
  underlay?(ctx: CanvasRenderingContext2D, scene: Scene): void;
  edge(ctx: CanvasRenderingContext2D, a: ScreenPoint, b: ScreenPoint, alpha: number, scene: Scene, node: ViewNode): void;
  node(ctx: CanvasRenderingContext2D, node: ViewNode, p: ScreenPoint, alpha: number, flags: NodeFlags, scene: Scene): void;
  dock(ctx: CanvasRenderingContext2D, dock: Dock, scene: Scene): void;
}