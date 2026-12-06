import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CarApiService } from '../../core/api/car-api.service';
import { CarResponseDto } from '../../core/models';
import { CarCard, CarCardSkeleton } from '../../shared/car/car-card';
import { CarVisual } from '../../shared/car/car-visual';
import { CarTypePipe } from '../../shared/pipes/car-type.pipe';
import { UsdPipe } from '../../shared/pipes/usd.pipe';
import { Button, EmptyState, ErrorBanner, Skeleton } from '../../shared/ui';

interface Step {
  title: string;
  text: string;
}

@Component({
  selector: 'app-home-page',
  imports: [
    RouterLink,
    Button,
    EmptyState,
    ErrorBanner,
    Skeleton,
    CarCard,
    CarCardSkeleton,
    CarVisual,
    UsdPipe,
    CarTypePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!--
      Hero: headline, then the featured car; at xl its name sits top-left on the plate, price and Reserve
      bottom-right. From xl the hero is one viewport tall (less the 5rem header) and the plate takes what the
      headline leaves, so car, name, price and Reserve stay in the first screen on short laptop and projector
      screens too.
    -->
    <section class="page-max page-x pt-12 md:pt-16 lg:pt-10 xl:flex xl:min-h-[calc(100svh-5rem)] xl:flex-col xl:pb-8">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
        <h1 class="animate-rise text-display lg:col-span-7">Drive it today.</h1>
        <div class="animate-rise [animation-delay:120ms] lg:col-span-5 lg:pb-2">
          <p class="max-w-md text-lg text-fog">
            Pick a car, choose the day you’ll bring it back, and pay online. Rentals start the day you book and are
            charged by the day.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <a uiButton size="lg" routerLink="/cars">Browse the fleet</a>
            <a uiButton size="lg" variant="ghost" routerLink="/" fragment="how-it-works">How it works</a>
          </div>
        </div>
      </div>

      <div class="mt-10 md:mt-12 lg:mt-10 xl:flex xl:flex-1 xl:flex-col">
        @if (cars.isLoading()) {
          <ui-skeleton class="aspect-[4/3] !rounded-media sm:aspect-[5/2] xl:aspect-auto xl:max-h-[34rem] xl:min-h-[21rem] xl:flex-1" />
          <!-- Mirrors the loaded row's box (below xl) so anchor scrolling doesn't shift when data lands -->
          <div class="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between xl:hidden">
            <div>
              <ui-skeleton class="my-1 h-[1.1rem] w-40" />
              <ui-skeleton class="mt-2 h-[1.4rem] w-64 sm:h-[1.7rem]" />
            </div>
            <div class="flex items-center gap-6">
              <ui-skeleton class="h-[2.95rem] w-24" />
              <ui-skeleton class="h-11 w-28" />
            </div>
          </div>
        } @else if (featured(); as car) {
          <div class="relative animate-[rise_1.1s_var(--ease-drive)_240ms_both] xl:flex xl:max-h-[34rem] xl:min-h-[21rem] xl:flex-1 xl:flex-col">
            <a
              [routerLink]="['/cars', car.id]"
              class="group block rounded-media focus-visible:outline-offset-4 xl:flex xl:flex-1 xl:flex-col"
              [attr.aria-label]="'Reserve the ' + car.brand + ' ' + car.model"
            >
              <ui-car-visual
                [car]="car"
                [eager]="true"
                framing="hero"
                class="aspect-[4/3] rounded-media sm:aspect-[5/2] xl:aspect-auto xl:flex-1"
              />
            </a>
            <!-- Clicks fall through to the plate link; only Reserve takes its own -->
            <div
              class="pointer-events-none mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between xl:absolute xl:inset-9 xl:mt-0 xl:flex-col xl:items-start"
            >
              <div>
                <p class="text-fog">Available today, {{ car.type | carType }}</p>
                <p class="mt-1 font-display text-title">{{ car.brand }} {{ car.model }}</p>
              </div>
              <div class="flex items-center gap-6 xl:self-end">
                <p class="sm:text-right">
                  <span class="font-display text-title text-signal">{{ car.dailyFee | usd }}</span>
                  <span class="block text-sm text-fog">per day</span>
                </p>
                <a uiButton class="pointer-events-auto" [routerLink]="['/cars', car.id]">Reserve</a>
              </div>
            </div>
          </div>
        }
      </div>
    </section>

    <!-- How it works -->
    <section id="how-it-works" class="page-max page-x scroll-mt-24 py-20 md:py-24">
      <h2 class="max-w-2xl text-headline">Four steps from browsing to driving</h2>
      <ol class="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        @for (step of steps; track step.title; let i = $index) {
          <li class="relative border-t border-line pt-6">
            <span class="absolute -top-px left-0 h-0.5 w-10 bg-signal" aria-hidden="true"></span>
            <span class="font-display text-sm text-signal tabular-nums" aria-hidden="true">0{{ i + 1 }}</span>
            <h3 class="mt-3 text-xl">{{ step.title }}</h3>
            <p class="mt-3 text-fog">{{ step.text }}</p>
          </li>
        }
      </ol>
    </section>

    <!-- Available cars -->
    <section class="page-max page-x pb-24 md:pb-28">
      <div class="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <h2 class="text-headline">Available now</h2>
        @if (cars.hasValue() && allCars().length > 0) {
          <a routerLink="/cars" class="ui-link text-fog hover:text-chalk">See all {{ allCars().length }} cars in the fleet</a>
        }
      </div>

      <div class="mt-12">
        @if (cars.isLoading()) {
          <div class="grid gap-x-8 gap-y-10 sm:grid-cols-2 sm:gap-y-14 lg:grid-cols-3">
            @for (i of placeholders; track i) {
              <ui-car-card-skeleton />
            }
          </div>
        } @else if (cars.error()) {
          <ui-error-banner
            title="Couldn’t load the fleet"
            [error]="cars.error()"
            retryLabel="Try again"
            (retry)="cars.reload()"
          />
        } @else if (available().length === 0) {
          <ui-empty-state
            title="Every car is out right now"
            message="Cars come back as soon as drivers return them. The full fleet shows every car with its daily price."
          >
            <a uiButton variant="secondary" routerLink="/cars">View the fleet</a>
          </ui-empty-state>
        } @else {
          <div class="grid gap-x-8 gap-y-10 sm:grid-cols-2 sm:gap-y-14 lg:grid-cols-3">
            @for (car of available(); track car.id; let i = $index) {
              <ui-car-card [car]="car" [eager]="i < 3" />
            }
          </div>
        }
      </div>
    </section>
  `,
})
export class HomePage {
  private readonly carApi = inject(CarApiService);

  protected readonly placeholders = [1, 2, 3];

  /** The API has no filters, so one sorted page covers the whole fleet. */
  protected readonly cars = rxResource({
    stream: () => this.carApi.list({ size: 200, sort: 'dailyFee,asc' }),
  });

  protected readonly allCars = computed<CarResponseDto[]>(() =>
    this.cars.hasValue() ? this.cars.value().content : [],
  );

  protected readonly available = computed(() =>
    this.allCars()
      .filter((c) => c.inventory > 0)
      .slice(0, 6),
  );

  /** Hero: the most premium car that can still be booked today. */
  protected readonly featured = computed(() =>
    this.allCars()
      .filter((c) => c.inventory > 0)
      .reduce<CarResponseDto | null>((top, c) => (!top || c.dailyFee > top.dailyFee ? c : top), null),
  );

  protected readonly steps: Step[] = [
    {
      title: 'Choose a car',
      text: 'Browse the fleet by body type and daily price. Every listing shows how many are free right now.',
    },
    {
      title: 'Pick a return date',
      text: 'Your rental starts today. Choose the day you’ll bring the car back and see the total before you book.',
    },
    {
      title: 'Pay online',
      text: 'Pay for the whole rental up front by card through Stripe. Your checkout link stays valid for 24 hours.',
    },
    {
      title: 'Drive and return',
      text: 'Return the car from your account when you’re done. Late days are charged at twice the daily rate.',
    },
  ];
}
