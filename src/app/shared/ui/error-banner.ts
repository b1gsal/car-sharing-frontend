import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { toApiError } from '../../core/models';
import { Button } from './button';

/** Inline error in the page's flow. Says what failed and offers a retry when one makes sense. */
@Component({
  selector: 'ui-error-banner',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (text(); as msg) {
      <div
        role="alert"
        class="flex flex-col gap-4 rounded-control border border-stop/25 border-l-2 border-l-stop bg-stop/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          @if (title()) {
            <p class="font-semibold text-chalk">{{ title() }}</p>
          }
          <p class="text-sm text-chalk/80">{{ msg }}</p>
        </div>
        @if (retryLabel()) {
          <button uiButton variant="secondary" size="sm" type="button" (click)="retry.emit()">
            {{ retryLabel() }}
          </button>
        }
      </div>
    }
  `,
})
export class ErrorBanner {
  /** ApiError, a resource error (wrapped), a plain message, or nothing. */
  readonly error = input<unknown>(null);
  readonly title = input<string | null>(null);
  /** Shows a retry button when set, e.g. "Try again". */
  readonly retryLabel = input<string | null>(null);
  readonly retry = output<void>();

  protected readonly text = computed(() => toApiError(this.error())?.message ?? null);
}
