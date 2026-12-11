/* ==========================================================================
   CONTACT DIALOG — visitors either send a message (saved to the owner's
   inbox) or view the owner's name, surname and email.
   ========================================================================== */
import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiClient, describeError } from '../../core/api-client';
import { Profile } from '../../core/models';
import { ToastService } from '../../core/toast';
import { Modal } from '../../shared/modal';

type Tab = 'message' | 'details';
type SendState = 'idle' | 'sending' | 'sent';
type Field = 'firstName' | 'surname' | 'email' | 'message';

@Component({
  selector: 'app-contact-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Modal, ReactiveFormsModule],
  templateUrl: './contact-dialog.html'
})
export class ContactDialog {
  readonly profile = input.required<Profile>();
  readonly closed = output<void>();

  protected readonly messageLimit = 500;
  protected readonly tab = signal<Tab>('message');
  protected readonly state = signal<SendState>('idle');
  protected readonly submitted = signal(false);
  protected readonly sentName = signal('');

  private readonly api = inject(ApiClient);
  private readonly toast = inject(ToastService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(50)]],
    surname: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    message: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    website: [''] // honeypot, hidden with CSS
  });

  protected showError(field: Field): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted());
  }

  protected async send(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.state.set('sending');
    try {
      const v = this.form.getRawValue();
      await this.api.sendContact({
        firstName: v.firstName.trim(),
        surname: v.surname.trim(),
        email: v.email.trim(),
        message: v.message.trim(),
        website: v.website
      });
      this.sentName.set(v.firstName.trim());
      this.state.set('sent');
    } catch (error) {
      this.state.set('idle');
      this.toast.show(describeError(error), 'error');
    }
  }

  protected async copyEmail(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.profile().email);
      this.toast.show('Email copied');
    } catch {
      this.toast.show('Copy is not available — select the text instead', 'error');
    }
  }
}