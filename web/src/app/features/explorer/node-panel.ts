/* ==========================================================================
   NODE PANEL — side panel for the focused node: picture, text, tags, link,
   centre-node actions (GitHub / LinkedIn / CV / Contact), admin tools and
   the list of children. It only displays data and raises events.
   ========================================================================== */
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { safeUrl } from '../../core/files';
import { PortfolioNode, Profile } from '../../core/models';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-node-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  templateUrl: './node-panel.html',
  host: { id: 'panel', 'aria-live': 'polite' }
})
export class NodePanel {
  readonly node = input.required<PortfolioNode>();
  readonly path = input.required<PortfolioNode[]>();
  readonly children = input.required<PortfolioNode[]>();
  readonly siblingCount = input(0);
  readonly siblingIndex = input(0);
  readonly profile = input<Profile | null>(null);
  readonly kicker = input('');
  readonly isAdmin = input(false);

  readonly navigate = output<string>();
  readonly retrace = output<void>();
  readonly hoverChild = output<string | null>();
  readonly contact = output<void>();
  readonly edit = output<string>();
  readonly addChild = output<string>();
  readonly move = output<{ id: string; direction: -1 | 1 }>();
  readonly remove = output<string>();

  protected readonly depth = computed(() => this.path().length - 1);
  protected readonly parent = computed(() => this.path().at(-2) ?? null);
  protected readonly trail = computed(() =>
    this.depth() ? '  //  ' + this.path().slice(0, -1).map(n => n.title).join(' › ') : '');
  protected readonly paragraphs = computed(() =>
    this.node().body.split(/\n{2,}/).map(p => p.trim()).filter(Boolean));
  protected readonly link = computed(() => safeUrl(this.node().linkUrl));
  protected readonly github = computed(() => safeUrl(this.profile()?.githubUrl));
  protected readonly linkedin = computed(() => safeUrl(this.profile()?.linkedinUrl));
  protected readonly cv = computed(() => safeUrl(this.profile()?.cvUrl));
}