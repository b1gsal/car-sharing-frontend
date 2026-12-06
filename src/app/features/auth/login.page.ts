import { ChangeDetectionStrategy, Component, ElementRef, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth/auth.store';
import { safeReturnUrl } from '../../core/auth/return-url';
import { ApiError, toApiError } from '../../core/models';
import { clearServerError, errorText, focusFirstInvalid, notBlank } from '../../shared/forms/form-errors';
import { PasswordInput } from '../../shared/forms/password-input';
import { Button, ErrorBanner, Field } from '../../shared/ui';
import { AuthLayout } from './auth-layout';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout, Button, ErrorBanner, Field, PasswordInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout title="Sign in" subtitle="Reserve cars, track your rentals and pay from one account.">
      @if (reason() === 'email-changed') {
        <div class="mb-8 rounded-control border border-line-strong border-l-2 border-l-go bg-gunmetal/60 px-5 py-4 text-sm" role="status">
          Your email is updated. Sign in with your new email to continue.
        </div>
      } @else if (reason() === 'expired') {
        <div class="mb-8 rounded-control border border-line-strong border-l-2 border-l-signal bg-gunmetal/60 px-5 py-4 text-sm" role="status">
          Your session ended, so we signed you out. Sign in again to pick up where you left off.
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="space-y-6">
        <ui-field label="Email" for="login-email" [error]="err('email')">
          <input
            id="login-email"
            class="ui-input"
            type="email"
            formControlName="email"
            autocomplete="email"
            inputmode="email"
            [attr.aria-invalid]="!!err('email') || null"
            [attr.aria-describedby]="err('email') ? 'login-email-error' : null"
          />
        </ui-field>

        <ui-field label="Password" for="login-password" [error]="err('password')">
          <ui-password-input
            inputId="login-password"
            [control]="form.controls.password"
            [invalid]="!!err('password')"
            [describedBy]="err('password') ? 'login-password-error' : null"
          />
        </ui-field>

        @if (error(); as e) {
          <ui-error-banner [error]="e" />
        }

        <button uiButton size="lg" block type="submit" [loading]="pending()">
          {{ pending() ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <p class="mt-8 text-sm text-fog">
        New here?
        <a class="ui-link ml-1" routerLink="/register" [queryParams]="{ returnUrl: returnUrl() ?? null }">Create an account</a>
      </p>
    </app-auth-layout>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly returnUrl = input<string>();
  readonly reason = input<string>();

  protected readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [notBlank, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [notBlank] }),
  });
  protected readonly submitted = signal(false);
  protected readonly pending = signal(false);
  protected readonly error = signal<ApiError | null>(null);

  constructor() {
    for (const c of Object.values(this.form.controls)) {
      c.valueChanges.subscribe(() => {
        clearServerError(c);
        this.error.set(null);
      });
    }
  }

  protected err(name: 'email' | 'password') {
    return errorText(this.form.controls[name], this.submitted(), {
      required: name === 'email' ? 'Enter your email.' : 'Enter your password.',
    });
  }

  protected submit() {
    this.submitted.set(true);
    this.error.set(null);
    if (this.pending()) return;
    if (this.form.invalid) {
      focusFirstInvalid(this.host);
      return;
    }
    this.pending.set(true);
    const { email, password } = this.form.getRawValue();
    this.auth.login({ email: email.trim(), password }).subscribe({
      next: () => this.router.navigateByUrl(safeReturnUrl(this.returnUrl())),
      error: (e) => {
        this.pending.set(false);
        const apiError = toApiError(e)!;
        this.error.set(
          apiError.status === 401
            ? { ...apiError, message: 'That email and password don’t match an account. Check them and try again.' }
            : apiError,
        );
      },
    });
  }
}
