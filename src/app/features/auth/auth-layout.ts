import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, timeout } from 'rxjs';
import { CarApiService } from '../../core/api/car-api.service';
import { CarResponseDto } from '../../core/models';
import { CarVisual } from '../../shared/car/car-visual';
import { UsdPipe } from '../../shared/pipes/usd.pipe';

/** Past this, a late photo would swap in after the form already has the user's attention. */
const PHOTO_WAIT_MS = 2500;

/**
 * Split layout shared by sign-in and registration: form left, studio plate right (desktop only).
 * The plate shows a body-type profile at once; if the fleet loads quickly it swaps to the priciest
 * car that can be booked today and has a photo. A slow or failed request just keeps the profile:
 * the panel is decoration, so it never shows a spinner or an error.
 */
@Component({
  selector: 'app-auth-layout',
  imports: [CarVisual, UsdPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="page-max page-x grid gap-16 py-12 md:py-20 lg:grid-cols-12 lg:items-center">
      <div class="lg:col-span-5">
        <h1 class="text-headline">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="mt-4 max-w-md text-fog">{{ subtitle() }}</p>
        }
        <div class="mt-10 max-w-md"><ng-content /></div>
      </div>
      <div class="relative hidden lg:col-span-6 lg:col-start-7 lg:block" aria-hidden="true">
        @if (featured(); as car) {
          <ui-car-visual [car]="car" [eager]="true" class="aspect-square animate-fade rounded-media" />
          <div class="pointer-events-none absolute inset-x-8 top-8 animate-fade">
            <p class="font-display text-title">{{ car.brand }} {{ car.model }}</p>
            <p class="mt-1 text-fog">
              <span class="text-signal">{{ car.dailyFee | usd }}</span> a day, available today
            </p>
          </div>
        } @else {
          <ui-car-visual [car]="plate()" class="aspect-square rounded-media" />
        }
      </div>
    </div>
  `,
})
export class AuthLayout {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly plate = input<{ brand: string; model: string; type: 'SUV' | 'SEDAN' | 'HATCHBACK' | 'UNIVERSAL' }>({
    brand: 'Kerb',
    model: 'Fleet',
    type: 'SEDAN',
  });

  protected readonly featured = toSignal(
    inject(CarApiService)
      .list({ size: 200, sort: 'dailyFee,desc' })
      .pipe(
        timeout(PHOTO_WAIT_MS),
        map((page) => pickFeatured(page.content)),
        catchError(() => of(null)),
      ),
    { initialValue: null },
  );
}

/** The priciest car that can be booked today and has a photo, or null to keep the profile. */
export function pickFeatured(cars: CarResponseDto[]): CarResponseDto | null {
  return cars
    .filter((c) => c.inventory > 0 && !!c.imageUrl)
    .reduce<CarResponseDto | null>((top, c) => (!top || c.dailyFee > top.dailyFee ? c : top), null);
}
