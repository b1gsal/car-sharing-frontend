import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { CarApiService } from '../../core/api/car-api.service';
import { ApiError, CarResponseDto } from '../../core/models';
import { CarCard, CarCardSkeleton } from '../../shared/car/car-card';
import { CarVisual } from '../../shared/car/car-visual';
import {
  Badge,
  Button,
  Dialog,
  EmptyState,
  ErrorBanner,
  Field,
  Pagination,
  Segmented,
  Skeleton,
  ToastService,
} from '../../shared/ui';

type LoadState = { status: 'loading' } | { status: 'ok'; cars: CarResponseDto[] } | { status: 'error'; error: ApiError };

/** Dev-only reference page for the design system (registered when !environment.production). */
@Component({
  selector: 'app-styleguide-page',
  imports: [
    Badge, Button, Dialog, EmptyState, ErrorBanner, Field, Pagination, Segmented, Skeleton,
    CarCard, CarCardSkeleton, CarVisual,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-max page-x py-16 md:py-24">
      <h1 class="text-display">Design system</h1>
      <p class="mt-6 max-w-xl text-lg text-fog">
        Graphite surfaces, one amber accent, wide display type. Every page is built from the pieces below.
      </p>

      <!-- Colour -->
      <section class="mt-24">
        <h2 class="text-headline">Colour</h2>
        <div class="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-media border border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
          @for (c of colours; track c.name) {
            <div class="bg-asphalt p-4">
              <div class="h-20 rounded-control border border-line" [style.background]="c.value"></div>
              <p class="mt-3 text-sm font-semibold">{{ c.name }}</p>
              <p class="text-xs text-fog">{{ c.hex }}, {{ c.role }}</p>
            </div>
          }
        </div>
      </section>

      <!-- Type -->
      <section class="mt-24">
        <h2 class="text-headline">Type</h2>
        <div class="mt-10 divide-y divide-line border-y border-line">
          <div class="grid gap-2 py-8 md:grid-cols-[12rem_1fr]">
            <p class="text-sm text-fog">Display, Unbounded</p>
            <p class="font-display text-display">Drive it today</p>
          </div>
          <div class="grid gap-2 py-8 md:grid-cols-[12rem_1fr]">
            <p class="text-sm text-fog">Headline</p>
            <p class="font-display text-headline">Choose a car, pick a return date</p>
          </div>
          <div class="grid gap-2 py-8 md:grid-cols-[12rem_1fr]">
            <p class="text-sm text-fog">Title</p>
            <p class="font-display text-title">Porsche Cayenne</p>
          </div>
          <div class="grid gap-2 py-8 md:grid-cols-[12rem_1fr]">
            <p class="text-sm text-fog">Body, Manrope</p>
            <p class="max-w-[62ch] text-lg leading-relaxed text-chalk/90">
              You pay for the days you book. Return the car on time and that’s the whole bill; return it late and
              each extra day is charged at twice the daily rate.
            </p>
          </div>
        </div>
      </section>

      <!-- Buttons -->
      <section class="mt-24">
        <h2 class="text-headline">Buttons</h2>
        <div class="mt-10 flex flex-wrap items-center gap-3">
          <button uiButton size="lg" type="button">Reserve this car</button>
          <button uiButton type="button">Pay now</button>
          <button uiButton variant="secondary" type="button">View fleet</button>
          <button uiButton variant="ghost" type="button">Cancel</button>
          <button uiButton variant="danger" type="button">Delete car</button>
          <button uiButton type="button" [loading]="true">Reserving</button>
          <button uiButton type="button" disabled>Fully booked</button>
          <button uiButton size="sm" variant="secondary" type="button">Small</button>
        </div>
      </section>

      <!-- Forms -->
      <section class="mt-24">
        <h2 class="text-headline">Form fields</h2>
        <div class="mt-10 grid max-w-3xl gap-6 md:grid-cols-2">
          <ui-field label="Email" for="sg-email" hint="We send booking receipts here.">
            <input id="sg-email" class="ui-input" type="email" placeholder="you@example.com" aria-describedby="sg-email-hint" />
          </ui-field>
          <ui-field label="Password" for="sg-pass" error="Password can’t be empty or blank">
            <input id="sg-pass" class="ui-input" type="password" aria-invalid="true" aria-describedby="sg-pass-error" />
          </ui-field>
          <ui-field label="Car type" for="sg-type">
            <select id="sg-type" class="ui-input">
              <option>Any type</option><option>SUV</option><option>Sedan</option><option>Hatchback</option><option>Estate</option>
            </select>
          </ui-field>
          <ui-field label="Return date" for="sg-date" hint="Your rental starts today.">
            <input id="sg-date" class="ui-input" type="date" />
          </ui-field>
        </div>
      </section>

      <!-- Status -->
      <section class="mt-24">
        <h2 class="text-headline">Status</h2>
        <div class="mt-10 flex flex-wrap items-center gap-3">
          <ui-badge tone="go">Paid</ui-badge>
          <ui-badge tone="signal">Pending</ui-badge>
          <ui-badge>Expired</ui-badge>
          <ui-badge tone="stop">Overdue</ui-badge>
          <ui-badge tone="go">Active</ui-badge>
          <ui-badge>Returned</ui-badge>
        </div>
        <div class="mt-10 flex flex-wrap items-center gap-6">
          <ui-segmented [options]="tabs" [(value)]="tab" />
          <p class="text-sm text-fog">Selected: {{ tab() }}</p>
        </div>
      </section>

      <!-- Cars -->
      <section class="mt-24">
        <h2 class="text-headline">Cars</h2>
        <p class="mt-4 max-w-xl text-fog">
          Live from the API. Cars without a mapped photo show a silhouette of their body type.
        </p>
        <div class="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          @switch (state().status) {
            @case ('loading') {
              @for (i of [1, 2, 3]; track i) { <ui-car-card-skeleton /> }
            }
            @case ('error') {
              <ui-error-banner class="sm:col-span-2 lg:col-span-3" [error]="errorOf(state())" title="Couldn’t load cars" />
            }
            @case ('ok') {
              @for (car of carsOf(state()).slice(0, 6); track car.id) { <ui-car-card [car]="car" /> }
            }
          }
        </div>
        <h3 class="mt-20 text-title">Body types</h3>
        <div class="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          @for (t of types; track t.type) {
            <div>
              <ui-car-visual [car]="t" class="aspect-[4/3] rounded-media border border-line" />
              <p class="mt-3 text-sm text-fog">{{ t.model }}</p>
            </div>
          }
        </div>
        <h3 class="mt-20 text-title">Loading</h3>
        <div class="mt-8 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          <ui-car-card-skeleton />
          <div class="space-y-3">
            <ui-skeleton class="h-6 w-2/3" />
            <ui-skeleton class="h-4 w-full" />
            <ui-skeleton class="h-4 w-5/6" />
            <ui-skeleton class="h-4 w-1/2" />
          </div>
        </div>
      </section>

      <!-- Feedback -->
      <section class="mt-24">
        <h2 class="text-headline">Feedback</h2>
        <div class="mt-10 max-w-3xl space-y-6">
          <ui-error-banner
            title="Couldn’t load your rentals"
            error="The server is unreachable. Check your connection and try again."
            retryLabel="Try again"
            (retry)="toast.info('Retrying…')"
          />
          <ui-error-banner error="You already have an active rental" />
        </div>
        <ui-empty-state
          class="mt-12"
          title="No rentals yet"
          message="Pick a car from the fleet and choose your return date. It takes about a minute."
        >
          <button uiButton type="button">Browse the fleet</button>
        </ui-empty-state>
        <div class="flex flex-wrap gap-3 border-t border-line pt-10">
          <button uiButton variant="secondary" type="button" (click)="toast.success('Car returned. Thanks for driving with us.')">Success toast</button>
          <button uiButton variant="secondary" type="button" (click)="toast.error('Cannot return rental: initial payment is not completed')">Error toast</button>
          <button uiButton variant="secondary" type="button" (click)="dialogOpen.set(true)">Open dialog</button>
        </div>
        <ui-pagination class="mt-12 max-w-3xl" [page]="page()" [totalPages]="4" (pageChange)="page.set($event)" />
      </section>
    </div>

    <ui-dialog title="Delete Porsche Taycan?" [(open)]="dialogOpen">
      Customers will no longer see this car. Past rentals keep their records.
      <ng-container dialog-actions>
        <button uiButton variant="ghost" type="button" (click)="dialogOpen.set(false)">Keep car</button>
        <button uiButton variant="danger" type="button" (click)="dialogOpen.set(false); toast.success('Car deleted')">Delete car</button>
      </ng-container>
    </ui-dialog>
  `,
})
export class StyleguidePage {
  protected readonly toast = inject(ToastService);
  protected readonly dialogOpen = signal(false);
  protected readonly page = signal(0);
  protected readonly tab = signal<'active' | 'past'>('active');
  protected readonly tabs = [
    { value: 'active' as const, label: 'Active' },
    { value: 'past' as const, label: 'Past' },
  ];

  protected readonly state = toSignal(
    inject(CarApiService)
      .list({ size: 6, sort: 'dailyFee,desc' })
      .pipe(
        map((p): LoadState => ({ status: 'ok', cars: p.content })),
        catchError((error: ApiError) => of<LoadState>({ status: 'error', error })),
      ),
    { initialValue: { status: 'loading' } as LoadState },
  );

  protected readonly colours = [
    { name: 'Asphalt', hex: '#0F1114', value: 'var(--color-asphalt)', role: 'page' },
    { name: 'Carbon', hex: '#16191D', value: 'var(--color-carbon)', role: 'surface' },
    { name: 'Gunmetal', hex: '#20242A', value: 'var(--color-gunmetal)', role: 'raised' },
    { name: 'Chalk', hex: '#ECEAE6', value: 'var(--color-chalk)', role: 'text' },
    { name: 'Fog', hex: '#8D939C', value: 'var(--color-fog)', role: 'secondary text' },
    { name: 'Signal', hex: '#E8A33D', value: 'var(--color-signal)', role: 'accent' },
  ];

  protected readonly types = [
    { brand: 'Sample', model: 'SUV', type: 'SUV' as const },
    { brand: 'Sample', model: 'Sedan', type: 'SEDAN' as const },
    { brand: 'Sample', model: 'Hatchback', type: 'HATCHBACK' as const },
    { brand: 'Sample', model: 'Estate', type: 'UNIVERSAL' as const },
  ];

  protected carsOf(s: LoadState) {
    return s.status === 'ok' ? s.cars : [];
  }
  protected errorOf(s: LoadState) {
    return s.status === 'error' ? s.error : null;
  }
}
