import { ChangeDetectionStrategy, Component, computed, effect, inject, input, numberAttribute } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CarApiService } from '../../core/api/car-api.service';
import { toApiError } from '../../core/models';
import { CarVisual } from '../../shared/car/car-visual';
import { CarTypePipe } from '../../shared/pipes/car-type.pipe';
import { UsdPipe } from '../../shared/pipes/usd.pipe';
import { Button, EmptyState, ErrorBanner, Skeleton } from '../../shared/ui';
import { BookingPanel } from './booking-panel';

@Component({
  selector: 'app-car-detail-page',
  imports: [RouterLink, Button, EmptyState, ErrorBanner, Skeleton, CarVisual, CarTypePipe, UsdPipe, BookingPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-max page-x pt-8 pb-24 md:pt-12 md:pb-32">
      <a routerLink="/cars" class="inline-flex items-center gap-2 text-sm text-fog transition-colors hover:text-chalk">
        <svg width="14" height="10" viewBox="0 0 14 10" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M13 5H1M5 1L1 5l4 4" />
        </svg>
        Back to the fleet
      </a>

      @if (car.isLoading()) {
        <div class="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12" aria-busy="true">
          <div class="lg:col-span-8">
            <ui-skeleton class="h-5 w-40" />
            <ui-skeleton class="mt-3 mb-8 h-16 w-72" />
            <ui-skeleton class="aspect-[16/10] !rounded-media" />
          </div>
          <ui-skeleton class="h-96 !rounded-media lg:col-span-4" />
        </div>
      } @else if (notFound()) {
        <ui-empty-state
          class="mt-10"
          title="This car isn’t in the fleet anymore"
          message="It may have been retired or the link is wrong. The fleet has other cars available today."
        >
          <a uiButton routerLink="/cars">Browse the fleet</a>
        </ui-empty-state>
      } @else if (car.error()) {
        <ui-error-banner
          class="mt-10"
          title="Couldn’t load this car"
          [error]="car.error()"
          retryLabel="Try again"
          (retry)="car.reload()"
        />
      } @else if (car.hasValue()) {
        @let c = car.value();
        <div class="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-x-12 lg:gap-y-0">
          <div class="lg:col-span-8 lg:pb-8">
            <p class="text-lg text-fog">{{ c.brand }}, {{ c.type | carType }}</p>
            <h1 class="mt-2 text-[clamp(2.6rem,1.6rem+3.6vw,4.75rem)] leading-[1] tracking-[-0.03em]">{{ c.model }}</h1>
          </div>

          <ui-car-visual
            [car]="c"
            [eager]="true"
            class="aspect-[16/10] animate-fade rounded-media border border-line lg:col-span-8"
          />

          <app-booking-panel
            [car]="c"
            class="self-start lg:sticky lg:top-28 lg:col-span-4 lg:col-start-9 lg:row-span-3 lg:row-start-1"
          />

          <section class="lg:col-span-8 lg:pt-14" aria-labelledby="specs-title">
            <h2 id="specs-title" class="text-title">Details</h2>
            <dl class="mt-6 divide-y divide-line border-y border-line">
              <div class="grid grid-cols-2 gap-4 py-4">
                <dt class="text-fog">Body type</dt>
                <dd>{{ c.type | carType }}</dd>
              </div>
              <div class="grid grid-cols-2 gap-4 py-4">
                <dt class="text-fog">Daily rate</dt>
                <dd>{{ c.dailyFee | usd }}</dd>
              </div>
              <div class="grid grid-cols-2 gap-4 py-4">
                <dt class="text-fog">Available now</dt>
                <dd>
                  @if (c.inventory > 0) {
                    {{ c.inventory }} of this model
                  } @else {
                    <span class="text-stop">None, fully booked</span>
                  }
                </dd>
              </div>
              <div class="grid grid-cols-2 gap-4 py-4">
                <dt class="text-fog">Rental starts</dt>
                <dd>The day you book</dd>
              </div>
              <div class="grid grid-cols-2 gap-4 py-4">
                <dt class="text-fog">Late returns</dt>
                <dd>{{ c.dailyFee * 2 | usd }} for each day past your return date</dd>
              </div>
              <div class="grid grid-cols-2 gap-4 py-4">
                <dt class="text-fog">Payment</dt>
                <dd>Paid up front by card through Stripe</dd>
              </div>
            </dl>
          </section>
        </div>
      }
    </div>
  `,
})
export class CarDetailPage {
  private readonly carApi = inject(CarApiService);
  private readonly title = inject(Title);

  /** Route param :id, bound by withComponentInputBinding() */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly car = rxResource({
    params: () => (Number.isFinite(this.id()) ? this.id() : undefined),
    stream: ({ params: id }) => this.carApi.get(id),
  });

  /** Soft-deleted or unknown ids answer 404; a non-numeric id never loads. */
  protected readonly notFound = computed(
    () => !Number.isFinite(this.id()) || toApiError(this.car.error())?.status === 404,
  );

  constructor() {
    effect(() => {
      if (this.car.hasValue()) {
        const c = this.car.value();
        this.title.setTitle(`${c.brand} ${c.model} — Kerb`);
      }
    });
  }
}
