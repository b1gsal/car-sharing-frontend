import { ChangeDetectionStrategy, Component, ElementRef, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';
import { AuthApiService } from '../../core/api/auth-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { safeReturnUrl } from '../../core/auth/return-url';
import { ApiError, toApiError } from '../../core/models';
import { applyServerErrors, clearServerError, errorText, fieldsMatch, focusFirstInvalid, notBlank } from '../../shared/forms/form-errors';
import { PasswordInput } from '../../shared/forms/password-input';
import { Button, ErrorBanner, Field, ToastService } from '../../shared/ui';
import { AuthLayout } from './auth-layout';

type FieldName = 'firstName' | 'lastName' | 'email' | 'password' | 'repeatPassword';

const REQUIRED: Record<FieldName, string> = {
  firstName: 'Enter your first name.',
  lastName: 'Enter your last name.',
  email: 'Enter your email.',
  password: 'Choose a password.',
  repeatPassword: 'Repeat your password.',
};

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout, Button, ErrorBanner, Field, PasswordInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout
      title="Create an account"
      subtitle="You need an account to reserve a car. It takes a minute, and you can book right after."
      [plate]="{ brand: 'Kerb', model: 'Fleet', type: 'SUV' }"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="space-y-6">
        <div class="grid gap-6 sm:grid-cols-2">
          <ui-field label="First name" for="reg-first" [error]="err('firstName')">
            <input id="reg-first" class="ui-input" formControlName="firstName" autocomplete="given-name"
              [attr.aria-invalid]="!!err('firstName') || null" [attr.aria-describedby]="err('firstName') ? 'reg-first-error' : null" />
          </ui-field>
          <ui-field label="Last name" for="reg-last" [error]="err('lastName')">
            <input id="reg-last" class="ui-input" formControlName="lastName" autocomplete="family-name"
              [attr.aria-invalid]="!!err('lastName') || null" [attr.aria-describedby]="err('lastName') ? 'reg-last-error' : null" />
          </ui-field>
        </div>

        <div>
          <ui-field label="Email" for="reg-email" [error]="err('email')">
            <input id="reg-email" class="ui-input" type="email" formControlName="email" autocomplete="email" inputmode="email"
              [attr.aria-invalid]="!!err('email') || null" [attr.aria-describedby]="err('email') ? 'reg-email-error' : null" />
          </ui-field>
          @if (emailTaken()) {
            <p class="mt-2 text-sm">
              <a class="ui-link" routerLink="/login" [queryParams]="{ returnUrl: returnUrl() ?? null }">Sign in with this email instead</a>
            </p>
          }
        </div>

        <ui-field label="Password" for="reg-password" [error]="err('password')">
          <ui-password-input inputId="reg-password" autocomplete="new-password" [control]="form.controls.password"
            [invalid]="!!err('password')" [describedBy]="err('password') ? 'reg-password-error' : null" />
        </ui-field>

        <ui-field label="Repeat password" for="reg-repeat" [error]="err('repeatPassword')">
          <ui-password-input inputId="reg-repeat" autocomplete="new-password" [control]="form.controls.repeatPassword"
            [invalid]="!!err('repeatPassword')" [describedBy]="err('repeatPassword') ? 'reg-repeat-error' : null" />
        </ui-field>

        @if (error(); as e) {
          <ui-error-banner [error]="e" />
        }

        <button uiButton size="lg" block type="submit" [loading]="pending()">
          {{ pending() ? 'Creating your account…' : 'Create account' }}
        </button>
      </form>

      <p class="mt-8 text-sm text-fog">
        Already have an account?
        <a class="ui-link ml-1" routerLink="/login" [queryParams]="{ returnUrl: returnUrl() ?? null }">Sign in</a>
      </p>
    </app-auth-layout>
  `,
})
export class RegisterPage {
  private readonly api = inject(AuthApiService);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly toast = inject(ToastService);

  readonly returnUrl = input<string>();

  protected readonly form = new FormGroup(
    {
      firstName: new FormControl('', { nonNullable: true, validators: [notBlank] }),
      lastName: new FormControl('', { nonNullable: true, validators: [notBlank] }),
      email: new FormControl('', { nonNullable: true, validators: [notBlank, Validators.email] }),
      password: new FormControl('', { nonNullable: true, validators: [notBlank] }),
      repeatPassword: new FormControl('', { nonNullable: true, validators: [notBlank] }),
    },
    { validators: fieldsMatch('password', 'repeatPassword') },
  );
  protected readonly submitted = signal(false);
  protected readonly pending = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly emailTaken = signal(false);

  constructor() {
    for (const [name, c] of Object.entries(this.form.controls)) {
      c.valueChanges.subscribe(() => {
        clearServerError(c);
        this.error.set(null);
        if (name === 'email') this.emailTaken.set(false);
      });
    }
  }

  protected err(name: FieldName) {
    return errorText(this.form.controls[name], this.submitted(), { required: REQUIRED[name] });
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

    const v = this.form.getRawValue();
    const dto = { ...v, firstName: v.firstName.trim(), lastName: v.lastName.trim(), email: v.email.trim() };

    // Registration returns the user without a token, so sign in right after.
    this.api
      .register(dto)
      .pipe(switchMap((user) => this.auth.login({ email: dto.email, password: dto.password }).pipe(map(() => user))))
      .subscribe({
        next: (user) => {
          this.toast.success(`Welcome, ${user.firstName}. Your account is ready.`);
          this.router.navigateByUrl(safeReturnUrl(this.returnUrl(), '/cars'));
        },
        error: (e) => {
          this.pending.set(false);
          const apiError = toApiError(e)!;
          if (apiError.status === 409) {
            this.form.controls.email.setErrors({ server: 'An account with this email already exists.' });
            this.emailTaken.set(true);
            focusFirstInvalid(this.host);
          } else if (apiError.status === 400 && Object.keys(apiError.fieldErrors).length) {
            const rest = applyServerErrors(this.form, apiError, 'repeatPassword');
            if (rest.length) this.error.set({ ...apiError, message: rest.join(' ') });
            focusFirstInvalid(this.host);
          } else {
            this.error.set(apiError);
          }
        },
      });
  }
}
