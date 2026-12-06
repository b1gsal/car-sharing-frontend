import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CarVisual } from '../../shared/car/car-visual';

/** Split layout shared by sign-in and registration: form left, studio plate right (desktop only). */
@Component({
  selector: 'app-auth-layout',
  imports: [CarVisual],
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
      <div class="hidden lg:col-span-6 lg:col-start-7 lg:block" aria-hidden="true">
        <ui-car-visual [car]="plate()" class="aspect-square rounded-media border border-line" />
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
}
