import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UserApiService } from '../../core/api/user-api.service';
import { CurrentUserStore } from '../../core/auth/current-user.store';
import { ApiError, ROLE_NAMES, RoleName, UserResponseWithRoleDto, toApiError } from '../../core/models';
import { errorText, focusFirstInvalid } from '../../shared/forms/form-errors';
import { Badge, Button, Dialog, ErrorBanner, Field, ToastService } from '../../shared/ui';

const ROLE_LABELS: Record<RoleName, string> = { ROLE_CUSTOMER: 'Customer', ROLE_MANAGER: 'Manager' };

/**
 * The API has no user listing, so roles are set by user ID (shown on every rental).
 * PUT /users/{id}/role replaces all roles with the chosen one.
 */
@Component({
  selector: 'app-manage-users-page',
  imports: [ReactiveFormsModule, RouterLink, Badge, Button, Dialog, ErrorBanner, Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid gap-16 lg:grid-cols-12">
      <section class="lg:col-span-6" aria-labelledby="role-title">
        <h2 id="role-title" class="text-title">Change a user’s role</h2>
        <p class="mt-2 text-fog">
          Managers can edit the fleet, see every rental and change roles. Find a user’s ID on
          <a class="ui-link" routerLink="/manager/rentals">All rentals</a>.
        </p>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="mt-8 space-y-6">
          <ui-field label="User ID" for="u-id" [error]="err('userId')">
            <input id="u-id" class="ui-input" type="number" min="1" inputmode="numeric" formControlName="userId"
              [attr.aria-invalid]="!!err('userId') || null" />
          </ui-field>

          <fieldset>
            <legend class="mb-3 text-sm font-medium text-chalk/90">New role</legend>
            <div class="grid gap-3 sm:grid-cols-2">
              @for (r of roles; track r) {
                <label
                  class="flex cursor-pointer items-start gap-3 rounded-control border p-4 transition-colors"
                  [class]="form.controls.role.value === r ? 'border-signal bg-signal/[0.06]' : 'border-line-strong hover:border-chalk/40'"
                >
                  <input type="radio" class="mt-1 accent-signal" formControlName="role" [value]="r" />
                  <span>
                    <span class="block font-semibold">{{ labels[r] }}</span>
                    <span class="block text-sm text-fog">{{ r === 'ROLE_MANAGER' ? 'Full access to manager tools' : 'Can book and pay for cars' }}</span>
                  </span>
                </label>
              }
            </div>
          </fieldset>

          @if (error(); as e) {
            <ui-error-banner [error]="e" />
          }
          <button uiButton type="submit" [loading]="saving()">Update role</button>
        </form>
      </section>

      <section class="lg:col-span-5 lg:col-start-8" aria-live="polite">
        @if (result(); as u) {
          <div class="rounded-media border border-line bg-carbon p-6 sm:p-8">
            <p class="text-sm text-go">Role updated</p>
            <p class="mt-2 font-display text-title">{{ u.firstName }} {{ u.lastName }}</p>
            <p class="mt-1 text-fog">{{ u.email }}, user #{{ u.id }}</p>
            <div class="mt-5 flex gap-2">
              @for (role of u.roles; track role.id) {
                <ui-badge [tone]="role.name === 'ROLE_MANAGER' ? 'signal' : 'neutral'">{{ labels[role.name] }}</ui-badge>
              }
            </div>
            <p class="mt-6 text-sm text-fog">The change takes effect the next time they sign in.</p>
          </div>
        } @else {
          <div class="rounded-media border border-dashed border-line-strong p-6 text-fog sm:p-8">
            The updated account appears here after you change a role.
          </div>
        }
      </section>
    </div>

    <ui-dialog title="Remove your own manager access?" [open]="confirmSelf()" (openChange)="!$event && confirmSelf.set(false)">
      <p>You’re about to make your own account a customer. You’ll lose manager tools the next time you sign in.</p>
      <ng-container dialog-actions>
        <button uiButton variant="ghost" type="button" (click)="confirmSelf.set(false)">Keep manager access</button>
        <button uiButton variant="danger" type="button" (click)="confirmSelf.set(false); send()">Make me a customer</button>
      </ng-container>
    </ui-dialog>
  `,
})
export class ManageUsersPage {
  private readonly api = inject(UserApiService);
  private readonly users = inject(CurrentUserStore);
  private readonly toast = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** ?id= pre-fills the user (from All rentals). */
  readonly id = input<string>();

  protected readonly roles = ROLE_NAMES;
  protected readonly labels = ROLE_LABELS;
  protected readonly form = new FormGroup({
    userId: new FormControl<number | null>(null, { validators: [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)] }),
    role: new FormControl<RoleName>('ROLE_MANAGER', { nonNullable: true }),
  });
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly result = signal<UserResponseWithRoleDto | null>(null);
  protected readonly confirmSelf = signal(false);

  constructor() {
    effect(() => {
      const n = Number(this.id());
      if (Number.isInteger(n) && n > 0) this.form.controls.userId.setValue(n);
    });
    this.form.valueChanges.subscribe(() => this.error.set(null));
  }

  protected err(name: 'userId') {
    const c = this.form.controls[name];
    if ((c.errors?.['min'] || c.errors?.['pattern']) && (c.touched || this.submitted())) return 'Enter a whole number, like 12.';
    return errorText(c, this.submitted(), { required: 'Enter the user’s ID.' });
  }

  protected submit() {
    this.submitted.set(true);
    if (this.saving()) return;
    if (this.form.invalid) return focusFirstInvalid(this.host);
    const { userId, role } = this.form.getRawValue();
    if (userId === this.users.user()?.id && role !== 'ROLE_MANAGER') {
      this.confirmSelf.set(true);
      return;
    }
    this.send();
  }

  protected send() {
    const { userId, role } = this.form.getRawValue();
    this.saving.set(true);
    this.api.updateRole(Number(userId), { roleName: role }).subscribe({
      next: (u) => {
        this.saving.set(false);
        this.result.set(u);
        this.toast.success(`${u.firstName} ${u.lastName} is now a ${ROLE_LABELS[role].toLowerCase()}.`);
      },
      error: (e) => {
        this.saving.set(false);
        const err = toApiError(e)!;
        this.error.set(
          err.status === 404 ? { ...err, message: `No user with ID ${userId} was found. Check the ID on All rentals.` } : err,
        );
      },
    });
  }
}
