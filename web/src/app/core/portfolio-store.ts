/* ==========================================================================
   PORTFOLIO STORE — the single source of truth for content.
   Visitors: snapshot → public API → sample.  Owner: admin API.
   ========================================================================== */
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { DEFAULT_THEME } from '../graph/themes';
import { ApiClient } from './api-client';
import { AuthService } from './auth';
import { NodeInput, PortfolioGraph, PortfolioNode, Profile, ProfileInput, ThemeKey } from './models';

export type DataSource = 'snapshot' | 'api' | 'sample' | 'admin';

@Injectable({ providedIn: 'root' })
export class PortfolioStore {
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthService);

  readonly nodes = signal<PortfolioNode[]>([]);
  readonly profile = signal<Profile | null>(null);
  readonly theme = signal<ThemeKey>(DEFAULT_THEME);
  readonly source = signal<DataSource | null>(null);
  readonly loading = signal(true);
  readonly unreadMessages = signal(0);

  readonly root = computed(() => this.nodes().find(n => n.parentId === null) ?? null);
  private readonly byId = computed(() => new Map(this.nodes().map(n => [n.id, n] as const)));

  constructor() {
    effect(() => {
      this.auth.isLoggedIn();
      untracked(() => void this.load());
    });
  }
  // ---- end of piece 1 ----
  
  node(id: string | null): PortfolioNode | null {
    return id ? this.byId().get(id) ?? null : null;
  }

  children(id: string, includeDrafts: boolean): PortfolioNode[] {
    return this.nodes()
      .filter(n => n.parentId === id && (includeDrafts || n.isPublished))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  path(id: string | null): PortfolioNode[] {
    const path: PortfolioNode[] = [];
    for (let node = this.node(id); node; node = this.node(node.parentId)) path.unshift(node);
    return path;
  }

  countDescendants(id: string): number {
    return this.nodes()
      .filter(n => n.parentId === id)
      .reduce((total, child) => total + 1 + this.countDescendants(child.id), 0);
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      if (this.auth.isLoggedIn()) {
        try {
          this.apply(await this.api.getAdminGraph(), 'admin');
          void this.refreshUnreadCount();
          return;
        } catch {
          // fall back to the public view
        }
      }
      await this.loadPublic();
    } finally {
      this.loading.set(false);
    }
  }

  private async loadPublic(): Promise<void> {
    const sources: [DataSource, () => Promise<PortfolioGraph>][] = [
      ['snapshot', () => this.api.getSnapshot()],
      ['api', () => this.api.getPublicGraph()],
      ['sample', () => this.api.getSampleGraph()]
    ];
    for (const [source, fetchGraph] of sources) {
      try {
        this.apply(await fetchGraph(), source);
        return;
      } catch {
        // try the next source
      }
    }
  }
  // ---- end of piece 2 ----
  
  private apply(graph: PortfolioGraph, source: DataSource): void {
    this.nodes.set(graph.nodes);
    this.profile.set(graph.profile);
    this.theme.set(graph.theme ?? DEFAULT_THEME);
    this.source.set(source);
  }

  async refreshUnreadCount(): Promise<void> {
    try {
      this.unreadMessages.set(await this.api.getUnreadCount());
    } catch {
      this.unreadMessages.set(0);
    }
  }

  async createNode(parentId: string, input: NodeInput): Promise<string> {
    const created = await this.api.createNode(parentId, input);
    await this.load();
    return created.id;
  }

  async updateNode(id: string, input: NodeInput): Promise<void> {
    await this.api.updateNode(id, input);
    await this.load();
  }

  async deleteNode(id: string): Promise<void> {
    await this.api.deleteNode(id);
    await this.load();
  }

  async moveNode(id: string, direction: -1 | 1): Promise<void> {
    await this.api.moveNode(id, direction);
    await this.load();
  }

  async updateProfile(rootId: string, node: NodeInput, profile: ProfileInput): Promise<void> {
    await this.api.updateNode(rootId, node);
    await this.api.updateProfile(profile);
    await this.load();
  }

  async setTheme(theme: ThemeKey): Promise<void> {
    const previous = this.theme();
    this.theme.set(theme);
    try {
      await this.api.setTheme(theme);
    } catch (error) {
      this.theme.set(previous);
      throw error;
    }
  }
}