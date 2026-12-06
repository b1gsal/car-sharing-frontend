import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { CarApiService } from '../../core/api/car-api.service';
import { CAR_TYPES, CarResponseDto, CarType } from '../../core/models';
import { CarCard, CarCardSkeleton } from '../../shared/car/car-card';
import { CAR_TYPE_LABELS } from '../../shared/pipes/car-type.pipe';
import { UsdPipe } from '../../shared/pipes/usd.pipe';
import { Button, EmptyState, ErrorBanner, Skeleton } from '../../shared/ui';

export type CatalogSort = 'price-asc' | 'price-desc' | 'brand';

const SORTS: { value: CatalogSort; label: string }[] = [
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'brand', label: 'Brand: A to Z' },
];

/** The API has no filtering, so the whole fleet is loaded once and filtered here. */
const FLEET_PAGE_SIZE = 200;
const PRICE_STEP = 10;

@Component({
  selector: 'app-catalog-page',
  imports: [Button, EmptyState, ErrorBanner, Skeleton, CarCard, CarCardSkeleton, UsdPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-max page-x pt-12 pb-24 md:pt-20 md:pb-32">
      <header class="grid gap-6 lg:grid-cols-12 lg:items-end">
        <h1 class="text-display lg:col-span-7">The fleet</h1>
        <p class="text-lg text-fog lg:col-span-5 lg:pb-2">
          @if (cars.hasValue() && fleet().length > 0) {
            {{ fleet().length }} cars, from {{ priceBounds().min | usd }} to {{ priceBounds().max | usd }} a day.
            Every price is for the full day, and your rental starts the day you book.
          } @else if (cars.isLoading()) {
            <ui-skeleton class="h-6 w-72" /><ui-skeleton class="mt-2 h-6 w-56" />
          }
        </p>
      </header>

      <!-- Filters -->
      <section aria-label="Filters" class="mt-12 border-y border-line py-5 md:mt-16">
        <div class="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <!-- Scrolls sideways on small screens: the right edge fades to show there's more, chips snap whole -->
          <div
            class="-mx-5 snap-x snap-mandatory scroll-px-5 overflow-x-auto px-5 [mask-image:linear-gradient(to_right,#000_80%,transparent)] [scrollbar-width:none] lg:mx-0 lg:overflow-visible lg:px-0 lg:[mask-image:none]"
            role="group"
            aria-label="Body type"
          >
            <div class="flex w-max gap-2 pr-12 lg:pr-0">
              @for (opt of typeOptions; track opt.label) {
                <button
                  type="button"
                  class="h-10 snap-start rounded-full border px-4 text-sm font-semibold transition-colors duration-200 ease-drive"
                  [class]="
                    selectedType() === opt.value
                      ? 'border-chalk bg-chalk text-asphalt'
                      : 'border-line-strong text-chalk/80 hover:border-chalk/50 hover:text-chalk'
                  "
                  [attr.aria-pressed]="selectedType() === opt.value"
                  (click)="update({ type: opt.value })"
                >
                  {{ opt.label }}
                </button>
              }
            </div>
          </div>

          <button
            type="button"
            class="flex h-10 items-center justify-between rounded-control border border-line-strong px-4 text-sm font-semibold lg:hidden"
            [attr.aria-expanded]="moreOpen()"
            aria-controls="more-filters"
            (click)="moreOpen.set(!moreOpen())"
          >
            <span>
              More filters
              @if (secondaryCount() > 0) {
                <span class="ml-1.5 rounded-full bg-signal px-1.5 py-0.5 text-xs text-signal-ink">{{ secondaryCount() }}</span>
              }
            </span>
            <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"
              class="transition-transform duration-200" [class.rotate-180]="moreOpen()">
              <path d="M1 1.5l5 5 5-5" />
            </svg>
          </button>

          <div
            id="more-filters"
            class="grid gap-5 sm:grid-cols-2 lg:flex lg:items-center lg:gap-6"
            [class.hidden]="!moreOpen()"
          >
            <label class="flex flex-col gap-2 text-sm lg:flex-row lg:items-center">
              <span class="text-fog lg:sr-only">Brand</span>
              <select
                class="ui-input !min-h-10 !py-1.5 lg:w-40"
                (change)="update({ brand: $any($event.target).value || null })"
              >
                <option value="" [selected]="!selectedBrand()">All brands</option>
                @for (b of brands(); track b) {
                  <option [value]="b" [selected]="b === selectedBrand()">{{ b }}</option>
                }
              </select>
            </label>

            <label class="flex flex-col gap-2 text-sm lg:flex-row lg:items-center">
              <span class="whitespace-nowrap text-fog">
                @if (maxPrice() !== null) {
                  Up to <span class="font-semibold text-chalk tabular-nums">{{ maxPrice() | usd }}</span>
                } @else {
                  Any price
                }
              </span>
              <input
                type="range"
                class="h-10 w-full accent-signal lg:w-36"
                [min]="sliderMin()"
                [max]="sliderMax()"
                [step]="priceStep"
                [value]="maxPrice() ?? sliderMax()"
                [disabled]="!cars.hasValue()"
                aria-label="Maximum price per day"
                (input)="onPrice($any($event.target).valueAsNumber)"
              />
            </label>

            <label class="flex h-10 cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                class="peer sr-only"
                [checked]="availableOnly()"
                (change)="update({ available: $any($event.target).checked || null })"
              />
              <span
                class="relative h-6 w-10 rounded-full bg-steel transition-colors duration-200 peer-checked:bg-signal peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal
                       after:absolute after:top-1 after:left-1 after:size-4 after:rounded-full after:bg-chalk after:transition-transform after:duration-200 peer-checked:after:translate-x-4"
                aria-hidden="true"
              ></span>
              <span class="whitespace-nowrap text-chalk/90">Available only</span>
            </label>

          </div>
        </div>
      </section>

      <!-- Results -->
      <div class="mt-8 flex min-h-10 flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-2">
          <p class="text-sm text-fog" aria-live="polite">
            @if (cars.hasValue()) {
              {{ results().length }} {{ results().length === 1 ? 'car' : 'cars' }}
              @if (activeCount() > 0) { match your filters }
            }
          </p>
          @if (activeCount() > 0) {
            <button uiButton variant="ghost" size="sm" type="button" (click)="clear()">Clear filters</button>
          }
        </div>
        <label class="flex items-center gap-3 text-sm">
          <span class="text-fog">Sort by</span>
          <select
            class="ui-input !min-h-10 w-auto !py-1.5"
            (change)="update({ sort: $any($event.target).value })"
          >
            @for (s of sorts; track s.value) {
              <option [value]="s.value" [selected]="s.value === sort()">{{ s.label }}</option>
            }
          </select>
        </label>
      </div>

      <div class="mt-6">
        @if (cars.isLoading()) {
          <div class="grid gap-x-8 gap-y-10 sm:grid-cols-2 sm:gap-y-14 lg:grid-cols-3">
            @for (i of placeholders; track i) {
              <ui-car-card-skeleton />
            }
          </div>
        } @else if (cars.error()) {
          <ui-error-banner title="Couldn’t load the fleet" [error]="cars.error()" retryLabel="Try again" (retry)="cars.reload()" />
        } @else if (fleet().length === 0) {
          <ui-empty-state title="The fleet is empty" message="No cars have been added yet. Check back soon." />
        } @else if (results().length === 0) {
          <ui-empty-state
            title="No cars match these filters"
            message="Try another body type or a higher price limit, or clear the filters to see the whole fleet."
          >
            <button uiButton variant="secondary" type="button" (click)="clear()">Clear filters</button>
          </ui-empty-state>
        } @else {
          <div class="grid gap-x-8 gap-y-10 sm:grid-cols-2 sm:gap-y-14 lg:grid-cols-3">
            @for (car of results(); track car.id; let i = $index) {
              <ui-car-card [car]="car" [eager]="i < 3" />
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class CatalogPage {
  private readonly carApi = inject(CarApiService);
  private readonly router = inject(Router);

  // Query params, bound by withComponentInputBinding()
  readonly type = input<string>();
  readonly brand = input<string>();
  readonly max = input<string>();
  readonly available = input<string>();
  readonly sortParam = input<string>(undefined, { alias: 'sort' });

  protected readonly sorts = SORTS;
  protected readonly priceStep = PRICE_STEP;
  protected readonly placeholders = [1, 2, 3, 4, 5, 6];
  protected readonly moreOpen = signal(false);
  protected readonly typeOptions: { value: CarType | null; label: string }[] = [
    { value: null, label: 'All types' },
    ...CAR_TYPES.map((t) => ({ value: t, label: CAR_TYPE_LABELS[t] })),
  ];

  protected readonly cars = rxResource({
    stream: () => this.carApi.list({ size: FLEET_PAGE_SIZE }),
  });

  protected readonly fleet = computed<CarResponseDto[]>(() =>
    this.cars.hasValue() ? this.cars.value().content : [],
  );

  // Parsed filter state (invalid params are ignored)
  protected readonly selectedType = computed<CarType | null>(() => {
    const t = this.type()?.toUpperCase();
    return t && (CAR_TYPES as readonly string[]).includes(t) ? (t as CarType) : null;
  });
  protected readonly selectedBrand = computed(() => this.brand() || null);
  protected readonly maxPrice = computed<number | null>(() => {
    const n = Number(this.max());
    return this.max() && Number.isFinite(n) && n > 0 ? n : null;
  });
  protected readonly availableOnly = computed(() => this.available() === 'true');
  protected readonly sort = computed<CatalogSort>(() => {
    const s = this.sortParam();
    return SORTS.some((o) => o.value === s) ? (s as CatalogSort) : 'price-asc';
  });

  protected readonly brands = computed(() =>
    [...new Set(this.fleet().map((c) => c.brand))].sort((a, b) => a.localeCompare(b)),
  );

  protected readonly priceBounds = computed(() => {
    const fees = this.fleet().map((c) => Number(c.dailyFee));
    return fees.length ? { min: Math.min(...fees), max: Math.max(...fees) } : { min: 0, max: 0 };
  });
  protected readonly sliderMin = computed(() => Math.floor(this.priceBounds().min / PRICE_STEP) * PRICE_STEP);
  /** Before data arrives the range is 0–100 so the (disabled) thumb rests at "Any price". */
  protected readonly sliderMax = computed(() =>
    this.fleet().length ? Math.ceil(this.priceBounds().max / PRICE_STEP) * PRICE_STEP : 100,
  );

  protected readonly results = computed(() => {
    const type = this.selectedType();
    const brand = this.selectedBrand()?.toLowerCase();
    const max = this.maxPrice();
    const avail = this.availableOnly();
    const list = this.fleet().filter(
      (c) =>
        (!type || c.type === type) &&
        (!brand || c.brand.toLowerCase() === brand) &&
        (max === null || Number(c.dailyFee) <= max) &&
        (!avail || c.inventory > 0),
    );
    const byPrice = (a: CarResponseDto, b: CarResponseDto) => Number(a.dailyFee) - Number(b.dailyFee);
    switch (this.sort()) {
      case 'price-desc':
        return list.sort((a, b) => byPrice(b, a));
      case 'brand':
        return list.sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model));
      default:
        return list.sort(byPrice);
    }
  });

  /** Filters other than body type — shown as a badge on the mobile toggle. */
  protected readonly secondaryCount = computed(
    () => [this.selectedBrand(), this.maxPrice(), this.availableOnly() || null].filter((v) => v !== null).length,
  );
  protected readonly activeCount = computed(() => this.secondaryCount() + (this.selectedType() ? 1 : 0));

  protected update(patch: { type?: CarType | null; brand?: string | null; max?: number | null; available?: true | null; sort?: string }) {
    const queryParams: Record<string, string | null> = {};
    if ('type' in patch) queryParams['type'] = patch.type ? patch.type.toLowerCase() : null;
    if ('brand' in patch) queryParams['brand'] = patch.brand ?? null;
    if ('max' in patch) queryParams['max'] = patch.max ? String(patch.max) : null;
    if ('available' in patch) queryParams['available'] = patch.available ? 'true' : null;
    if ('sort' in patch) queryParams['sort'] = patch.sort === 'price-asc' ? null : (patch.sort ?? null);
    this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected onPrice(value: number) {
    // Dragging to the top of the range means "no limit".
    this.update({ max: value >= this.sliderMax() ? null : value });
  }

  protected clear() {
    this.router.navigate([], { queryParams: { sort: this.sortParam() ?? null }, replaceUrl: true });
  }
}
