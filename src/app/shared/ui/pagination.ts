import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Button } from './button';

/** 0-based page index, matching Spring's Pageable. Hidden when there is a single page. */
@Component({
  selector: 'ui-pagination',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (totalPages() > 1) {
      <nav class="flex items-center justify-between gap-4 border-t border-line pt-6" aria-label="Pagination">
        <button uiButton variant="secondary" size="sm" type="button" [disabled]="page() === 0" (click)="pageChange.emit(page() - 1)">
          Previous
        </button>
        <p class="text-sm text-fog tabular-nums">Page {{ page() + 1 }} of {{ totalPages() }}</p>
        <button uiButton variant="secondary" size="sm" type="button" [disabled]="page() >= totalPages() - 1" (click)="pageChange.emit(page() + 1)">
          Next
        </button>
      </nav>
    }
  `,
})
export class Pagination {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageChange = output<number>();
}
