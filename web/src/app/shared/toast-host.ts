/* ==========================================================================
   TOAST HOST — shows the notifications at the bottom of the screen.
   ========================================================================== */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../core/toast';

@Component({
  selector: 'app-toast-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class.toast-error]="toast.kind === 'error'" role="status" (click)="toasts.dismiss(toast.id)">
          {{ toast.message }}
        </div>
      }
    </div>
  `
})
export class ToastHost {
  protected readonly toasts = inject(ToastService);
}