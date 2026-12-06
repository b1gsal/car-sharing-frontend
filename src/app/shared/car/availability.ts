import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** "6 available" with a status dot: go when the car can be booked, stop when it's fully booked. */
@Component({
  selector: 'ui-availability',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex items-center gap-1.5' },
  template: `
    <span
      class="size-1.5 shrink-0 rounded-full"
      [class]="count() > 0 ? 'bg-go shadow-[0_0_0_3px_rgb(124_196_154/0.15)]' : 'bg-stop'"
      aria-hidden="true"
    ></span>
    @if (count() > 0) {
      <span class="text-chalk/80">{{ count() }} {{ suffix() }}</span>
    } @else {
      <span class="text-stop">{{ soldOut() }}</span>
    }
  `,
})
export class Availability {
  readonly count = input.required<number>();
  readonly suffix = input('available');
  readonly soldOut = input('fully booked');
}
