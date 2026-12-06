import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Shimmer block; size it with classes, e.g. <ui-skeleton class="h-6 w-40" />. */
@Component({
  selector: 'ui-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ui-skeleton block', 'aria-hidden': 'true' },
  template: '',
})
export class Skeleton {}
