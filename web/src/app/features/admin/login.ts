/* ==========================================================================
   LOGIN — hidden owner login. No link to it anywhere: open it with
   Ctrl + Shift + L, or go to /#/<adminPath> (see environment files).
   ========================================================================== */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { describeError } from '../../core/api-client';
import { AuthService } from '../../core/auth';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  host: { class: 'login-page' },
  template: `
    <form class="login-card form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h1>Owner login</h1>
      <div class="field" [class.has-error]="error()">
        <label for="password">Password</label>
        <input id="password" type="password" formControlName="password" autocomplete="current-password" autofocus />
        @if (error(); as message) { <div class="field-error">{{ message }}</div> }
      </div>
      <button type="submit" class="btn btn-primary btn-block" [disabled]="busy()">{{ busy() ? 'Checking…' : 'Log in' }}</button>
      <button type="button" class="btn btn-ghost btn-block" (click)="back()">Back to portfolio</button>
    </form>
  `
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    password: ['', Validators.required]
  });

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.error.set('Enter your password.');
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.login(this.form.getRawValue().password);
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(error instanceof HttpErrorResponse && error.status === 401 ? 'Incorrect password.' : describeError(error));
      this.form.reset();
    } finally {
      this.busy.set(false);
    }
  }

  protected back(): void {
    void this.router.navigateByUrl('/');
  }
}