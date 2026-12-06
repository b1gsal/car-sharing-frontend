import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Label + control + hint/error. Put class="ui-input" on the projected control. */
@Component({
  selector: 'ui-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <label [attr.for]="for()" class="mb-2 block text-sm font-medium text-chalk/90">{{ label() }}</label>
    <ng-content />
    @if (error()) {
      <p [id]="for() + '-error'" class="mt-2 text-sm text-stop">{{ error() }}</p>
    } @else if (hint()) {
      <p [id]="for() + '-hint'" class="mt-2 text-sm text-fog">{{ hint() }}</p>
    }
  `,
})
export class Field {
  readonly label = input.required<string>();
  readonly for = input.required<string>();
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);
}
