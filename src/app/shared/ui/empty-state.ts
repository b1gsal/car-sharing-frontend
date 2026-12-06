import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** An empty screen is an invitation to act: a plain headline, one sentence, one action. */
@Component({
  selector: 'ui-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block border-t border-line py-14 md:py-20' },
  template: `
    <h3 class="max-w-xl text-title text-chalk/90">{{ title() }}</h3>
    @if (message()) {
      <p class="mt-3 max-w-md text-fog">{{ message() }}</p>
    }
    <div class="mt-8 flex flex-wrap gap-3 empty:hidden"><ng-content /></div>
  `,
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly message = input<string | null>(null);
}
