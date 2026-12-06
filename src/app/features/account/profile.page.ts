import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserApiService } from '../../core/api/user-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { CurrentUserStore } from '../../core/auth/current-user.store';
import { ApiError, UserUpdateDto, toApiError } from '../../core/models';
import {
  applyServerErrors,
  clearServerError,
  errorText,
  fieldsMatch,
  focusFirstInvalid,
  notBlank,
} from '../../shared/forms/form-errors';
import { PasswordInput } from '../../shared/forms/password-input';
import { Button, ErrorBanner, Field, Skeleton, ToastService } from '../../shared/ui';

/** Same pattern as UserUpdateDto.email on the backend. */
const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;

@Component({
  selector: 'app-profile-page',
  imports: [ReactiveFormsModule, Button, ErrorBanner, Field, Skeleton, PasswordInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (users.resource.error()) {
      <ui-error-banner title="Couldn’t load your profile" [error]="users.resource.error()" retryLabel="Try again" (retry)="users.resource.reload()" />
    } @else if (!users.user()) {
      <div class="grid max-w-3xl gap-6 sm:grid-cols-2" aria-hidden="true">
        @for (i of [1, 2, 3]; track i) {
          <div class="space-y-2"><ui-skeleton class="h-4 w-24" /><ui-skeleton class="h-12 w-full" /></div>
        }
      </div>
    } @else {
      <div class="grid gap-16 lg:grid-cols-12">
        <section class="lg:col-span-7" aria-labelledby="details-title">
          <h2 id="details-title" class="text-title">Your details</h2>
          <p class="mt-2 text-fog">
            {{ auth.isManager() ? 'Manager account.' : 'Customer account.' }} Booking receipts go to your email.
          </p>

          <form id="details" [formGroup]="details" (ngSubmit)="saveDetails()" novalidate class="mt-8 space-y-6">
            <div class="grid gap-6 sm:grid-cols-2">
              <ui-field label="First name" for="p-first" [error]="detailErr('firstName')">
                <input id="p-first" class="ui-input" formControlName="firstName" autocomplete="given-name"
                  [attr.aria-invalid]="!!detailErr('firstName') || null" />
              </ui-field>
              <ui-field label="Last name" for="p-last" [error]="detailErr('lastName')">
                <input id="p-last" class="ui-input" formControlName="lastName" autocomplete="family-name"
                  [attr.aria-invalid]="!!detailErr('lastName') || null" />
              </ui-field>
            </div>
            <ui-field
              label="Email"
              for="p-email"
              [error]="detailErr('email')"
              [hint]="emailChanged() ? 'You’ll need to sign in again with the new email after saving.' : null"
            >
              <input id="p-email" class="ui-input" type="email" formControlName="email" autocomplete="email"
                [attr.aria-invalid]="!!detailErr('email') || null" />
            </ui-field>

            @if (detailsError(); as e) {
              <ui-error-banner [error]="e" />
            }
            <div class="flex flex-wrap gap-3">
              <button uiButton type="submit" [loading]="savingDetails()" [disabled]="!detailsDirty()">Save details</button>
              @if (detailsDirty()) {
                <button uiButton variant="ghost" type="button" (click)="resetDetails()">Discard changes</button>
              }
            </div>
          </form>
        </section>

        <section class="lg:col-span-5" aria-labelledby="password-title">
          <h2 id="password-title" class="text-title">Password</h2>
          <p class="mt-2 text-fog">Choose a new password. You’ll stay signed in on this device.</p>

          <form id="password" [formGroup]="password" (ngSubmit)="savePassword()" novalidate class="mt-8 space-y-6">
            <ui-field label="New password" for="p-pass" [error]="passErr('password')">
              <ui-password-input inputId="p-pass" autocomplete="new-password" [control]="password.controls.password"
                [invalid]="!!passErr('password')" />
            </ui-field>
            <ui-field label="Repeat new password" for="p-repeat" [error]="passErr('repeatPassword')">
              <ui-password-input inputId="p-repeat" autocomplete="new-password" [control]="password.controls.repeatPassword"
                [invalid]="!!passErr('repeatPassword')" />
            </ui-field>
            @if (passwordError(); as e) {
              <ui-error-banner [error]="e" />
            }
            <button uiButton variant="secondary" type="submit" [loading]="savingPassword()">Update password</button>
          </form>
        </section>
      </div>
    }
  `,
})
export class ProfilePage {
  protected readonly users = inject(CurrentUserStore);
  protected readonly auth = inject(AuthStore);
  private readonly api = inject(UserApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly details = new FormGroup({
    firstName: new FormControl('', { nonNullable: true, validators: [notBlank] }),
    lastName: new FormControl('', { nonNullable: true, validators: [notBlank] }),
    email: new FormControl('', { nonNullable: true, validators: [notBlank, Validators.pattern(EMAIL_PATTERN)] }),
  });
  protected readonly password = new FormGroup(
    {
      password: new FormControl('', { nonNullable: true, validators: [notBlank] }),
      repeatPassword: new FormControl('', { nonNullable: true, validators: [notBlank] }),
    },
    { validators: fieldsMatch('password', 'repeatPassword') },
  );

  protected readonly detailsSubmitted = signal(false);
  protected readonly passwordSubmitted = signal(false);
  protected readonly savingDetails = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly detailsError = signal<ApiError | null>(null);
  protected readonly passwordError = signal<ApiError | null>(null);
  /** Form state as signals so OnPush templates track edits. */
  protected readonly detailsDirty = signal(false);
  protected readonly emailChanged = signal(false);

  constructor() {
    // Fill the form whenever the profile (re)loads.
    effect(() => {
      const u = this.users.user();
      if (u) untracked(() => this.resetDetails());
    });
    this.details.valueChanges.subscribe(() => {
      const u = this.users.user();
      const v = this.details.getRawValue();
      this.detailsDirty.set(!!u && (v.firstName !== u.firstName || v.lastName !== u.lastName || v.email !== u.email));
      this.emailChanged.set(!!u && v.email.trim() !== u.email);
      this.detailsError.set(null);
    });
    for (const c of Object.values(this.details.controls)) c.valueChanges.subscribe(() => clearServerError(c));
    for (const c of Object.values(this.password.controls)) {
      c.valueChanges.subscribe(() => {
        clearServerError(c);
        this.passwordError.set(null);
      });
    }
  }

  protected detailErr(name: 'firstName' | 'lastName' | 'email') {
    return errorText(this.details.controls[name], this.detailsSubmitted(), {
      required: { firstName: 'Enter your first name.', lastName: 'Enter your last name.', email: 'Enter your email.' }[name],
      invalid: 'Enter a valid email address, like name@example.com.',
    });
  }

  protected passErr(name: 'password' | 'repeatPassword') {
    return errorText(this.password.controls[name], this.passwordSubmitted(), {
      required: name === 'password' ? 'Enter a new password.' : 'Repeat the new password.',
    });
  }

  protected resetDetails() {
    const u = this.users.user();
    if (!u) return;
    this.details.reset({ firstName: u.firstName, lastName: u.lastName, email: u.email });
    this.detailsSubmitted.set(false);
    this.detailsDirty.set(false);
    this.emailChanged.set(false);
  }

  protected saveDetails() {
    this.detailsSubmitted.set(true);
    const u = this.users.user();
    if (!u || this.savingDetails()) return;
    if (this.details.invalid) return focusFirstInvalid(this.host);

    // PATCH only what changed (UserUpdateDto fields are all optional).
    const v = this.details.getRawValue();
    const dto: UserUpdateDto = {};
    if (v.firstName.trim() !== u.firstName) dto.firstName = v.firstName.trim();
    if (v.lastName.trim() !== u.lastName) dto.lastName = v.lastName.trim();
    if (v.email.trim() !== u.email) dto.email = v.email.trim();
    if (!Object.keys(dto).length) return this.resetDetails();

    this.savingDetails.set(true);
    this.api.updateMe(dto).subscribe({
      next: (updated) => {
        this.savingDetails.set(false);
        if (dto.email) {
          // The JWT subject is the email, so the current token no longer matches the account.
          this.auth.logout();
          this.router.navigate(['/login'], { queryParams: { reason: 'email-changed', returnUrl: '/account/profile' } });
          return;
        }
        this.users.set(updated);
        this.toast.success('Your details are saved.');
      },
      error: (e) => {
        this.savingDetails.set(false);
        const err = toApiError(e)!;
        if (err.status === 409) {
          this.details.controls.email.setErrors({ server: 'Another account already uses this email.' });
          this.details.controls.email.markAsTouched();
          focusFirstInvalid(this.host);
        } else if (err.status === 400 && Object.keys(err.fieldErrors).length) {
          const rest = applyServerErrors(this.details, err);
          if (rest.length) this.detailsError.set({ ...err, message: rest.join(' ') });
          focusFirstInvalid(this.host);
        } else {
          this.detailsError.set(err);
        }
      },
    });
  }

  protected savePassword() {
    this.passwordSubmitted.set(true);
    if (this.savingPassword()) return;
    if (this.password.invalid) return focusFirstInvalid(this.host);
    this.savingPassword.set(true);
    this.api.updateMe(this.password.getRawValue()).subscribe({
      next: () => {
        this.savingPassword.set(false);
        this.passwordSubmitted.set(false);
        this.password.reset();
        this.toast.success('Your password is updated.');
      },
      error: (e) => {
        this.savingPassword.set(false);
        const err = toApiError(e)!;
        if (err.status === 400 && Object.keys(err.fieldErrors).length) {
          const rest = applyServerErrors(this.password, err, 'repeatPassword');
          if (rest.length) this.passwordError.set({ ...err, message: rest.join(' ') });
        } else {
          this.passwordError.set(err);
        }
      },
    });
  }
}
