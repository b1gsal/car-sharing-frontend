import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { PaymentApiService } from '../../core/api/payment-api.service';
import { RentalApiService } from '../../core/api/rental-api.service';
import { CurrentUserStore } from '../../core/auth/current-user.store';
import { PaymentResponseDto, toApiError } from '../../core/models';
import { CarName } from '../../shared/car/car-name';
import { UsdPipe } from '../../shared/pipes/usd.pipe';
import { Badge, BadgeTone, Button, EmptyState, ErrorBanner, Pagination, Skeleton, ToastService } from '../../shared/ui';

const PAGE_SIZE = 10;

const STATUS: Record<PaymentResponseDto['status'], { tone: BadgeTone; label: string }> = {
  PAID: { tone: 'go', label: 'Paid' },
  PENDING: { tone: 'signal', label: 'Awaiting payment' },
  EXPIRED: { tone: 'stop', label: 'Checkout expired' },
};

@Component({
  selector: 'app-payments-page',
  imports: [RouterLink, UsdPipe, Badge, Button, EmptyState, ErrorBanner, Pagination, Skeleton, CarName],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="max-w-2xl text-fog">
      Each rental is paid up front. Late returns add a separate late fee. Checkout links stay open for 24 hours; after that
      you can renew them here.
    </p>

    <div class="mt-8">
      @if (loadError(); as err) {
        <ui-error-banner title="Couldn’t load your payments" [error]="err" retryLabel="Try again" (retry)="reload()" />
      } @else if (loading()) {
        <div class="border-t border-line" aria-hidden="true">
          @for (i of [1, 2, 3]; track i) {
            <div class="flex items-center justify-between gap-6 border-b border-line py-6">
              <div class="space-y-2"><ui-skeleton class="h-5 w-48" /><ui-skeleton class="h-4 w-28" /></div>
              <ui-skeleton class="h-6 w-20" />
            </div>
          }
        </div>
      } @else if (payments.hasValue() && payments.value().content.length === 0) {
        <ui-empty-state title="No payments yet" message="When you reserve a car, its payment shows up here.">
          <a uiButton routerLink="/cars">Browse the fleet</a>
        </ui-empty-state>
      } @else if (payments.hasValue()) {
        <table class="w-full border-t border-line text-left">
          <caption class="sr-only">Your payments, newest first</caption>
          <thead class="hidden text-sm text-fog md:table-header-group">
            <tr class="border-b border-line">
              <th scope="col" class="py-4 pr-6 font-medium">Car</th>
              <th scope="col" class="py-4 pr-6 font-medium">For</th>
              <th scope="col" class="py-4 pr-6 font-medium">Status</th>
              <th scope="col" class="py-4 pr-6 text-right font-medium">Amount</th>
              <th scope="col" class="py-4 font-medium"><span class="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody>
            @for (p of payments.value().content; track p.id) {
              <tr class="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 border-b border-line py-6 md:table-row md:py-0">
                <td class="md:py-6 md:pr-6">
                  @if (carIdFor(p.rentalId); as carId) {
                    <ui-car-name class="font-semibold" [carId]="carId" />
                  } @else {
                    <span class="font-semibold">Rental #{{ p.rentalId }}</span>
                  }
                </td>
                <td class="col-start-1 text-sm text-fog md:py-6 md:pr-6 md:text-base md:text-chalk/90">
                  {{ p.type === 'FINE' ? 'Late fee' : 'Rental' }}
                </td>
                <td class="col-start-1 md:py-6 md:pr-6">
                  <ui-badge [tone]="status[p.status].tone">{{ status[p.status].label }}</ui-badge>
                </td>
                <td class="col-start-2 row-start-1 text-right font-display text-lg tabular-nums md:py-6 md:pr-6">
                  {{ p.amountToPay | usd }}
                </td>
                <td class="col-span-2 pt-2 md:w-52 md:py-6 md:pt-6 md:text-right">
                  @switch (p.status) {
                    @case ('PENDING') {
                      <a uiButton size="sm" class="w-full md:w-auto" [href]="p.sessionUrl">Continue to checkout</a>
                    }
                    @case ('EXPIRED') {
                      <button uiButton size="sm" class="w-full md:w-auto" type="button" [loading]="busyId() === p.id" (click)="renew(p)">
                        Renew checkout
                      </button>
                    }
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
        <ui-pagination class="mt-8" [page]="page()" [totalPages]="payments.value().totalPages" (pageChange)="setPage($event)" />
      }
    </div>
  `,
})
export class PaymentsPage {
  private readonly users = inject(CurrentUserStore);
  private readonly paymentApi = inject(PaymentApiService);
  private readonly rentalApi = inject(RentalApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly pageParam = input<string>(undefined, { alias: 'page' });
  protected readonly page = computed(() => Math.max(0, (Number(this.pageParam()) || 1) - 1));
  protected readonly status = STATUS;
  protected readonly busyId = signal<number | null>(null);

  protected readonly payments = rxResource({
    params: () => {
      const me = this.users.user();
      return me ? { userId: me.id, page: this.page() } : undefined;
    },
    stream: ({ params }) => this.paymentApi.list(params.userId, { page: params.page, size: PAGE_SIZE, sort: 'id,desc' }),
  });

  /** Payments only carry rentalId; the user's rentals map it to a car. */
  private readonly rentals = rxResource({
    params: () => this.users.user()?.id,
    stream: ({ params: userId }) => this.rentalApi.list({ userId }, { size: 200 }),
  });
  private readonly carByRental = computed(
    () => new Map((this.rentals.hasValue() ? this.rentals.value().content : []).map((r) => [r.id, r.carId])),
  );

  protected readonly loading = computed(
    () =>
      this.users.resource.isLoading() ||
      this.payments.isLoading() ||
      (!this.payments.hasValue() && !this.loadError()),
  );
  protected readonly loadError = computed(() => this.users.resource.error() ?? this.payments.error() ?? null);

  protected carIdFor(rentalId: number) {
    return this.carByRental().get(rentalId) ?? null;
  }

  protected setPage(p: number) {
    this.router.navigate([], { queryParams: { page: p > 0 ? p + 1 : null } });
  }

  protected reload() {
    if (this.users.resource.error()) this.users.resource.reload();
    this.payments.reload();
    this.rentals.reload();
  }

  protected renew(p: PaymentResponseDto) {
    this.busyId.set(p.id);
    this.paymentApi.renew(p.id).subscribe({
      next: (renewed) => window.location.assign(renewed.sessionUrl),
      error: (e) => {
        this.busyId.set(null);
        this.toast.error(toApiError(e)!.message);
        this.payments.reload();
      },
    });
  }
}
