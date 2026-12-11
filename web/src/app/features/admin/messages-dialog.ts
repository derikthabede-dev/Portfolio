/* ==========================================================================
   MESSAGES DIALOG — the owner's inbox. Marks everything read on close.
   ========================================================================== */
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ApiClient, describeError } from '../../core/api-client';
import { ContactMessage } from '../../core/models';
import { PortfolioStore } from '../../core/portfolio-store';
import { ToastService } from '../../core/toast';
import { Modal } from '../../shared/modal';

@Component({
  selector: 'app-messages-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Modal, DatePipe],
  template: `
    <app-modal heading="Messages" [wide]="true" (closed)="closed.emit()">
      @if (loading()) {
        <p class="modal-text">Loading…</p>
      } @else {
        <div class="messages">
          @for (m of messages(); track m.id) {
            <article class="message" [class.unread]="!m.isRead">
              <header>
                <b>{{ m.firstName }} {{ m.surname }}</b>
                <a [href]="'mailto:' + m.email">{{ m.email }}</a>
                <time [attr.datetime]="m.sentAt">{{ m.sentAt | date: 'medium' }}</time>
              </header>
              <p>{{ m.message }}</p>
              <button type="button" class="btn btn-small btn-ghost" (click)="remove(m)">Delete</button>
            </article>
          } @empty {
            <p class="modal-text">No messages yet.</p>
          }
        </div>
      }
    </app-modal>
  `
})
export class MessagesDialog implements OnInit, OnDestroy {
  readonly closed = output<void>();

  private readonly api = inject(ApiClient);
  private readonly store = inject(PortfolioStore);
  private readonly toast = inject(ToastService);

  protected readonly messages = signal<ContactMessage[]>([]);
  protected readonly loading = signal(true);

  async ngOnInit(): Promise<void> {
    try {
      this.messages.set(await this.api.getMessages());
    } catch (error) {
      this.toast.show(describeError(error), 'error');
    } finally {
      this.loading.set(false);
    }
  }

  ngOnDestroy(): void {
    if (this.messages().some(m => !m.isRead)) {
      this.api.markAllMessagesRead()
        .then(() => this.store.refreshUnreadCount())
        .catch(() => { /* not important enough to bother the user */ });
    }
  }

  protected async remove(message: ContactMessage): Promise<void> {
    try {
      await this.api.deleteMessage(message.id);
      this.messages.update(list => list.filter(m => m.id !== message.id));
    } catch (error) {
      this.toast.show(describeError(error), 'error');
    }
  }
}