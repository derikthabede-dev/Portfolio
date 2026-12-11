/* ==========================================================================
   ADMIN BAR — owner toolbar: look switcher, profile, messages, publish, log out.
   ========================================================================== */
import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { ApiClient, describeError } from '../../core/api-client';
import { AuthService } from '../../core/auth';
import { ThemeKey } from '../../core/models';
import { PortfolioStore } from '../../core/portfolio-store';
import { ToastService } from '../../core/toast';
import { THEMES } from '../../graph/themes';

@Component({
  selector: 'app-admin-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { id: 'admin-bar' },
  template: `
    <span class="admin-badge">ADMIN</span>
    <label class="admin-theme">
      Look
      <select (change)="changeTheme($event)" aria-label="Portfolio look">
        @for (theme of themes; track theme.key) {
          <option [value]="theme.key" [selected]="theme.key === store.theme()">{{ theme.name }}</option>
        }
      </select>
    </label>
    <button type="button" class="btn btn-small" (click)="editProfile.emit()">Profile & links</button>
    <button type="button" class="btn btn-small" (click)="openMessages.emit()">
      Messages
      @if (store.unreadMessages()) { <span class="count">{{ store.unreadMessages() }}</span> }
    </button>
    <button type="button" class="btn btn-small btn-ghost" [disabled]="publishing()" (click)="publish()"
            title="Re-publish the public copy (normally automatic)">
      {{ publishing() ? 'Publishing…' : 'Publish' }}
    </button>
    <button type="button" class="btn btn-small btn-ghost" (click)="logout()">Log out</button>
  `
})
export class AdminBar {
  readonly editProfile = output<void>();
  readonly openMessages = output<void>();

  protected readonly store = inject(PortfolioStore);
  protected readonly themes = THEMES;
  protected readonly publishing = signal(false);

  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected async changeTheme(event: Event): Promise<void> {
    const key = (event.target as HTMLSelectElement).value as ThemeKey;
    try {
      await this.store.setTheme(key);
      this.toast.show('Look updated for everyone');
    } catch (error) {
      this.toast.show(describeError(error), 'error');
    }
  }

  protected async publish(): Promise<void> {
    this.publishing.set(true);
    try {
      await this.api.publish();
      this.toast.show('Published');
    } catch (error) {
      this.toast.show(describeError(error), 'error');
    } finally {
      this.publishing.set(false);
    }
  }

  protected logout(): void {
    this.auth.logout();
    this.toast.show('Logged out');
  }
}