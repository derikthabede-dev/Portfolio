/* ==========================================================================
   MODAL — dialog shell used by every pop-up.
   Usage:
     <app-modal heading="Contact me" (closed)="close()">
       ...body...
       <ng-container modal-actions> buttons </ng-container>
     </app-modal>
   (Esc is handled once, centrally, by the Explorer page.)
   ========================================================================== */
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, inject, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-overlay" (mousedown)="onBackdrop($event)">
      <div class="modal" [class.modal-wide]="wide()" role="dialog" aria-modal="true" [attr.aria-label]="heading()">
        <header class="modal-head">
          <h2>{{ heading() }}</h2>
          <button type="button" class="icon-btn" aria-label="Close" (click)="closed.emit()">✕</button>
        </header>
        <div class="modal-body"><ng-content /></div>
        <footer class="modal-foot"><ng-content select="[modal-actions]" /></footer>
      </div>
    </div>
  `
})
export class Modal {
  readonly heading = input.required<string>();
  readonly wide = input(false);
  readonly closed = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // Put the cursor in the first field (or first button) when the dialog opens.
    afterNextRender(() => {
      const target = this.host.nativeElement.querySelector<HTMLElement>(
        '.modal-body input, .modal-body textarea, .modal-body select, .modal-body button');
      target?.focus();
    });
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.closed.emit();
  }
}