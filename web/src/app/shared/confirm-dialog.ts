/* ==========================================================================
   CONFIRM DIALOG — "Are you sure?" (used before deleting).
   ========================================================================== */
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Modal } from './modal';

@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Modal],
  template: `
    <app-modal [heading]="heading()" (closed)="answered.emit(false)">
      <p class="modal-text">{{ message() }}</p>
      <ng-container modal-actions>
        <button type="button" class="btn btn-ghost" (click)="answered.emit(false)">Cancel</button>
        <button type="button" class="btn" [class.btn-danger]="danger()" [class.btn-primary]="!danger()"
                (click)="answered.emit(true)">{{ confirmText() }}</button>
      </ng-container>
    </app-modal>
  `
})
export class ConfirmDialog {
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmText = input('Confirm');
  readonly danger = input(false);
  readonly answered = output<boolean>();
}