import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

/** Password input with a show/hide toggle. */
@Component({
  selector: 'ui-password-input',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block' },
  template: `
    <input
      class="ui-input pr-20"
      [id]="inputId()"
      [type]="visible() ? 'text' : 'password'"
      [formControl]="control()"
      [attr.autocomplete]="autocomplete()"
      [attr.aria-invalid]="invalid() || null"
      [attr.aria-describedby]="describedBy()"
    />
    <button
      type="button"
      class="absolute inset-y-1 right-1 rounded-[3px] px-3 text-sm font-semibold text-fog transition-colors hover:text-chalk"
      [attr.aria-pressed]="visible()"
      [attr.aria-controls]="inputId()"
      (click)="visible.set(!visible())"
    >
      {{ visible() ? 'Hide' : 'Show' }}
    </button>
  `,
})
export class PasswordInput {
  readonly control = input.required<FormControl<string>>();
  readonly inputId = input.required<string>();
  readonly autocomplete = input<'current-password' | 'new-password'>('current-password');
  readonly invalid = input(false);
  readonly describedBy = input<string | null>(null);
  protected readonly visible = signal(false);
}
