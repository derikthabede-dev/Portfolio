/* ==========================================================================
   EXPLORER — the landing page (for everyone): graph, breadcrumbs, side panel
   and Contact button. When the owner is logged in it also shows the admin
   bar and edit tools.
   ========================================================================== */
import {
  ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef,
  afterNextRender, computed, effect, inject, signal, viewChild
} from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { describeError } from '../../core/api-client';
import { AuthService } from '../../core/auth';
import { PortfolioStore } from '../../core/portfolio-store';
import { ToastService } from '../../core/toast';
import { initials } from '../../graph/draw';
import { GraphEngine } from '../../graph/graph-engine';
import { themeFor } from '../../graph/themes';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { Icon } from '../../shared/icon';
import { AdminBar } from '../admin/admin-bar';
import { MessagesDialog } from '../admin/messages-dialog';
import { NodeEditor } from '../admin/node-editor';
import { ContactDialog } from '../contact/contact-dialog';
import { NodePanel } from './node-panel';

type DialogState =
  | { kind: 'contact' }
  | { kind: 'messages' }
  | { kind: 'editor'; nodeId: string | null; parentId: string | null }
  | { kind: 'delete'; nodeId: string };

@Component({
  selector: 'app-explorer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NodePanel, Icon, AdminBar, ContactDialog, NodeEditor, MessagesDialog, ConfirmDialog],
  templateUrl: './explorer.html',
  host: { '(window:keydown)': 'onKeydown($event)' }
})
export class Explorer {
  protected readonly store = inject(PortfolioStore);
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('stage');
  private readonly tooltip = viewChild.required<ElementRef<HTMLElement>>('tooltip');
  private readonly engine = signal<GraphEngine | null>(null);

  protected readonly focusId = signal<string | null>(null);
  protected readonly dialog = signal<DialogState | null>(null);
  // ---- end of piece 1 ----
  
  /* ---------- derived view state ---------- */

  protected readonly theme = computed(() => themeFor(this.store.theme()));
  protected readonly isAdmin = this.auth.isLoggedIn;
  protected readonly focusNode = computed(() => this.store.node(this.focusId()) ?? this.store.root());
  protected readonly path = computed(() => this.store.path(this.focusNode()?.id ?? null));
  protected readonly children = computed(() => {
    const node = this.focusNode();
    return node ? this.store.children(node.id, this.isAdmin()) : [];
  });
  protected readonly siblings = computed(() => {
    const node = this.focusNode();
    return node?.parentId ? this.store.children(node.parentId, true) : [];
  });
  protected readonly siblingIndex = computed(() => this.siblings().findIndex(n => n.id === this.focusNode()?.id));

  protected readonly kicker = computed(() => {
    const kickers = this.theme().kickers;
    return kickers[Math.min(this.path().length - 1, kickers.length - 1)] ?? '';
  });

  protected readonly crumbLabel = (title: string, index: number): string => (index === 0 ? initials(title) : title);

  /** Holo look: small "system readout" in the corner. */
  protected readonly readout = computed(() => {
    const node = this.focusNode();
    if (!node) return '';
    const hash = [...node.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    return [
      `NODE_ID   0x${hash.toString(16).slice(0, 6).toUpperCase()}`,
      `LEVEL     ${this.path().length - 1}`,
      `LINKS     ${this.children().length}`,
      'STATUS    ONLINE'
    ].join('\n');
  });

  constructor() {
    // The canvas only exists after the first render.
    afterNextRender(() => {
      const engine = new GraphEngine(this.canvas().nativeElement, {
        tooltip: this.tooltip().nativeElement,
        onNavigate: id => this.focusId.set(id)
      });
      this.engine.set(engine);
    });
    inject(DestroyRef).onDestroy(() => this.engine()?.destroy());

    // Keep the engine in sync with the data and the chosen look.
    effect(() => {
      this.engine()?.setData(this.store.nodes(), { includeDrafts: this.isAdmin() });
    });
    effect(() => {
      const theme = this.theme();
      this.document.body.dataset['theme'] = theme.key;
      this.engine()?.setTheme(theme);
    });
  }
  // ---- end of piece 2 ----
  
  /* ---------- navigation ---------- */

  protected navigateTo(id: string): void {
    this.engine()?.navigateTo(id);
  }

  protected retrace(): void {
    this.engine()?.retrace();
  }

  protected hoverChild(id: string | null): void {
    this.engine()?.setPanelHover(id);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      if (!this.isAdmin()) void this.router.navigateByUrl(`/${environment.adminPath}`);
      return;
    }
    if (event.key === 'Escape') {
      if (this.dialog()) this.dialog.set(null);
      else this.retrace();
    }
  }

  /* ---------- dialogs & admin actions ---------- */

  protected openContact(): void {
    this.dialog.set({ kind: 'contact' });
  }

  protected openEditor(nodeId: string | null, parentId: string | null = null): void {
    this.dialog.set({ kind: 'editor', nodeId, parentId });
  }

  protected openProfileEditor(): void {
    const root = this.store.root();
    if (root) this.openEditor(root.id);
  }

  protected onCreated(id: string): void {
    // Give the engine one frame to receive the new node, then fly to it.
    requestAnimationFrame(() => this.navigateTo(id));
  }

  protected async move(change: { id: string; direction: -1 | 1 }): Promise<void> {
    try {
      await this.store.moveNode(change.id, change.direction);
    } catch (error) {
      this.toast.show(describeError(error), 'error');
    }
  }

  protected deleteWarning(nodeId: string): string {
    const node = this.store.node(nodeId);
    const below = this.store.countDescendants(nodeId);
    return below
      ? `“${node?.title}” and the ${below} node${below === 1 ? '' : 's'} under it will be permanently deleted.`
      : `“${node?.title}” will be permanently deleted.`;
  }

  protected async confirmDelete(nodeId: string, confirmed: boolean): Promise<void> {
    this.dialog.set(null);
    if (!confirmed) return;
    const node = this.store.node(nodeId);
    if (!node?.parentId) return;

    this.navigateTo(node.parentId); // retrace first so the camera moves smoothly
    try {
      await this.store.deleteNode(nodeId);
      this.toast.show(`Deleted “${node.title}”`);
    } catch (error) {
      this.toast.show(describeError(error), 'error');
    }
  }
}