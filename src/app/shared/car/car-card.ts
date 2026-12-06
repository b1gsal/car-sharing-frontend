import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CarResponseDto } from '../../core/models';
import { CarTypePipe } from '../pipes/car-type.pipe';
import { UsdPipe } from '../pipes/usd.pipe';
import { Skeleton } from '../ui/skeleton';
import { Availability } from './availability';
import { CarVisual } from './car-visual';

@Component({
  selector: 'ui-car-card',
  imports: [RouterLink, CarVisual, Availability, UsdPipe, CarTypePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <a
      [routerLink]="['/cars', car().id]"
      class="group block rounded-media transition-transform duration-300 ease-drive hover:-translate-y-0.5 focus-visible:outline-offset-4 motion-reduce:hover:translate-y-0"
    >
      <ui-car-visual
        [car]="car()"
        [eager]="eager()"
        class="aspect-[16/9] rounded-media border border-line transition-colors duration-300 ease-drive group-hover:border-line-strong sm:aspect-[16/10]"
      />
      <div class="mt-4 flex items-baseline justify-between gap-4 sm:mt-5">
        <h3 class="min-w-0 truncate text-xl leading-tight">{{ car().model }}</h3>
        <p class="shrink-0 whitespace-nowrap">
          <span class="font-display text-xl text-signal">{{ car().dailyFee | usd }}</span>
          <span class="text-sm text-fog"> /day</span>
        </p>
      </div>
      <p class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fog">
        <span>{{ car().brand }}, {{ car().type | carType }}</span>
        <ui-availability [count]="car().inventory" />
      </p>
    </a>
  `,
})
export class CarCard {
  readonly car = input.required<CarResponseDto>();
  /** Above-the-fold cards load eagerly so their image isn't a lazy LCP element. */
  readonly eager = input(false);
}

/** Same footprint as CarCard so the grid doesn't jump when data lands. */
@Component({
  selector: 'ui-car-card-skeleton',
  imports: [Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', 'aria-hidden': 'true' },
  template: `
    <ui-skeleton class="aspect-[16/9] !rounded-media sm:aspect-[16/10]" />
    <div class="mt-4 flex justify-between gap-4 sm:mt-5">
      <ui-skeleton class="h-6 w-40" />
      <ui-skeleton class="h-6 w-20" />
    </div>
    <ui-skeleton class="mt-2 h-4 w-48" />
  `,
})
export class CarCardSkeleton {}
