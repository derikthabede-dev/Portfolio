/* ==========================================================================
   TOASTS — small pop-up notifications.
   ========================================================================== */
import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  message: string;
  kind: 'info' | 'error';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<Toast[]>([]);

  show(message: string, kind: Toast['kind'] = 'info'): void {
    const toast: Toast = { id: this.nextId++, message, kind };
    this.toasts.update(list => [...list, toast]);
    setTimeout(() => this.dismiss(toast.id), kind === 'error' ? 5000 : 2800);
  }

  dismiss(id: number): void {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }
}