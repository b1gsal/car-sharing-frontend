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
            <ui-skeleton class="aspect-[16/10] !rounded-media lg:aspect-[16/9]" />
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
            <p class="text-lg text-fog">{{ c.brand }}</p>
            <h1 class="mt-2 text-[clamp(2.6rem,1.6rem+3.6vw,4.75rem)] leading-[1] tracking-[-0.03em]">{{ c.model }}</h1>
          </div>

          <ui-car-visual
            [car]="c"
            [eager]="true"
            class="aspect-[16/10] animate-fade rounded-media border border-line lg:col-span-8 lg:aspect-[16/9]"
          />

          <app-booking-panel
            [car]="c"
            class="self-start lg:sticky lg:top-28 lg:col-span-4 lg:col-start-9 lg:row-span-4 lg:row-start-1"
          />

          <!-- Key facts, right under the car so they're in the first screen -->
          <dl class="grid grid-cols-3 divide-x divide-line border-y border-line lg:col-span-8 lg:mt-8">
            <div class="py-5 pr-3 sm:pr-6">
              <dt class="text-sm text-fog">Body type</dt>
              <dd class="mt-1.5 font-display text-base sm:text-2xl">{{ c.type | carType }}</dd>
            </div>
            <div class="px-3 py-5 sm:px-6">
              <dt class="text-sm text-fog">Available now</dt>
              <dd class="mt-1.5 flex items-center gap-2 font-display text-base sm:text-2xl">
                @if (c.inventory > 0) {
                  <span class="size-2 shrink-0 rounded-full bg-go shadow-[0_0_0_3px_rgb(124_196_154/0.15)]" aria-hidden="true"></span>
                  {{ c.inventory }}
                } @else {
                  <span class="text-stop">None</span>
                }
              </dd>
            </div>
            <div class="py-5 pl-3 sm:pl-6">
              <dt class="text-sm text-fog">Late fee</dt>
              <dd class="mt-1.5 font-display text-base sm:text-2xl">
                {{ c.dailyFee * 2 | usd }}<span class="font-sans text-sm text-fog"> /day</span>
              </dd>
            </div>
          </dl>

          <section class="lg:col-span-8 lg:pt-6" aria-labelledby="specs-title">
            <h2 id="specs-title" class="text-title">How renting it works</h2>
            <dl class="mt-6 divide-y divide-line border-y border-line">
              <div class="grid gap-1 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-6">
                <dt class="text-fog">Rental starts</dt>
                <dd>The day you book, and you pick the return date</dd>
              </div>
              <div class="grid gap-1 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-6">
                <dt class="text-fog">Payment</dt>
                <dd>Paid up front by card through Stripe</dd>
              </div>
              <div class="grid gap-1 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-6">
                <dt class="text-fog">Late returns</dt>
                <dd>Twice the daily rate for each day past your return date</dd>
              </div>
              <div class="grid gap-1 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-6">
                <dt class="text-fog">Returning</dt>
                <dd>From your account, under My rentals</dd>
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
