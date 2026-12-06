import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { PaymentApiService } from '../../core/api/payment-api.service';
import { RentalApiService } from '../../core/api/rental-api.service';
import { CurrentUserStore } from '../../core/auth/current-user.store';
import { toApiError } from '../../core/models';
import { UsdPipe } from '../../shared/pipes/usd.pipe';
import { Button, Dialog, EmptyState, ErrorBanner, Pagination, Segmented, Skeleton, ToastService } from '../../shared/ui';
import { PayRequest, RentalCard, ReturnRequest } from './rental-card';

type View = 'active' | 'past';
const PAGE_SIZE = 10;

@Component({
  selector: 'app-rentals-page',
  imports: [RouterLink, UsdPipe, Button, Dialog, EmptyState, ErrorBanner, Pagination, Segmented, Skeleton, RentalCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4">
      <ui-segmented [options]="views" [value]="view()" (valueChange)="setView($event)" />
      @if (rentals.hasValue() && rentals.value().totalElements > 0) {
        <p class="text-sm text-fog">
          {{ rentals.value().totalElements }} {{ view() === 'active' ? 'active' : 'past' }}
          {{ rentals.value().totalElements === 1 ? 'rental' : 'rentals' }}
        </p>
      }
    </div>

    <div class="mt-4">
      @if (loadError(); as err) {
        <ui-error-banner class="mt-6 block" title="Couldn’t load your rentals" [error]="err" retryLabel="Try again" (retry)="reload()" />
      } @else if (loading()) {
        @for (i of [1, 2]; track i) {
          <div class="grid gap-6 border-b border-line py-8 md:grid-cols-[11rem_1fr] lg:grid-cols-[13rem_1fr_auto] lg:gap-10" aria-hidden="true">
            <ui-skeleton class="aspect-[16/10] !rounded-media" />
            <div class="space-y-4">
              <ui-skeleton class="h-6 w-56" />
              <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
                @for (j of [1, 2, 3, 4]; track j) {
                  <div class="space-y-2"><ui-skeleton class="h-3 w-16" /><ui-skeleton class="h-4 w-20" /></div>
                }
              </div>
            </div>
            <ui-skeleton class="h-11 w-full lg:w-56" />
          </div>
        }
      } @else if (rentals.hasValue() && rentals.value().content.length === 0) {
        @if (view() === 'active') {
          <ui-empty-state
            title="No car out right now"
            message="When you reserve a car it shows up here, with its due date and what to do next."
          >
            <a uiButton routerLink="/cars">Browse the fleet</a>
          </ui-empty-state>
        } @else {
          <ui-empty-state title="No past rentals yet" message="Cars you’ve returned will be listed here with their dates and costs." />
        }
      } @else if (rentals.hasValue()) {
        @for (r of rentals.value().content; track r.id) {
          <app-rental-card
            [rental]="r"
            [payments]="paymentList()"
            [busy]="busyId() === r.id"
            (pay)="pay($event)"
            (returnCar)="confirmReturn.set($event)"
          />
        }
        <ui-pagination class="mt-8" [page]="page()" [totalPages]="rentals.value().totalPages" (pageChange)="setPage($event)" />
      }
    </div>

    <ui-dialog
      [title]="'Return the ' + (confirmReturn()?.car ? confirmReturn()!.car!.brand + ' ' + confirmReturn()!.car!.model : 'car') + '?'"
      [open]="!!confirmReturn()"
      (openChange)="!$event && confirmReturn.set(null)"
    >
      @if (confirmReturn(); as c) {
        @if (c.overdueDays > 0) {
          <p>
            It’s {{ c.overdueDays }} {{ c.overdueDays === 1 ? 'day' : 'days' }} past the due date, so a late fee of
            <span class="text-chalk">{{ c.lateFee | usd }}</span> will be due. You can pay it right after returning.
          </p>
        } @else {
          <p>Today will be recorded as the return date. Make sure you’ve left the car where you picked it up.</p>
        }
      }
      <ng-container dialog-actions>
        <button uiButton variant="ghost" type="button" (click)="confirmReturn.set(null)">Keep the car</button>
        <button uiButton type="button" [loading]="returning()" (click)="doReturn()">Return car</button>
      </ng-container>
    </ui-dialog>
  `,
})
export class RentalsPage {
  private readonly users = inject(CurrentUserStore);
  private readonly rentalApi = inject(RentalApiService);
  private readonly paymentApi = inject(PaymentApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** ?view=past and ?page=2 (1-based in the URL) */
  readonly viewParam = input<string>(undefined, { alias: 'view' });
  readonly pageParam = input<string>(undefined, { alias: 'page' });

  protected readonly views = [
    { value: 'active' as View, label: 'Active' },
    { value: 'past' as View, label: 'Past' },
  ];
  protected readonly view = computed<View>(() => (this.viewParam() === 'past' ? 'past' : 'active'));
  protected readonly page = computed(() => Math.max(0, (Number(this.pageParam()) || 1) - 1));

  protected readonly busyId = signal<number | null>(null);
  protected readonly confirmReturn = signal<ReturnRequest | null>(null);
  protected readonly returning = signal(false);

  /** user_id is passed explicitly: managers would otherwise receive every customer's rentals. */
  protected readonly rentals = rxResource({
    params: () => {
      const me = this.users.user();
      return me ? { userId: me.id, isActive: this.view() === 'active', page: this.page() } : undefined;
    },
    stream: ({ params }) =>
      this.rentalApi.list(
        { userId: params.userId, isActive: params.isActive },
        { page: params.page, size: PAGE_SIZE, sort: 'id,desc' },
      ),
  });

  /** All of the user's payments, newest first, to work out each rental's next step. */
  protected readonly payments = rxResource({
    params: () => this.users.user()?.id,
    stream: ({ params: userId }) => this.paymentApi.list(userId, { size: 200, sort: 'id,desc' }),
  });
  protected readonly paymentList = computed(() => (this.payments.hasValue() ? this.payments.value().content : []));

  protected readonly loading = computed(
    () =>
      this.users.resource.isLoading() ||
      this.rentals.isLoading() ||
      this.payments.isLoading() ||
      (!this.rentals.hasValue() && !this.loadError()),
  );
  protected readonly loadError = computed(
    () => this.users.resource.error() ?? this.rentals.error() ?? this.payments.error() ?? null,
  );

  protected setView(v: View) {
    this.router.navigate([], { queryParams: { view: v === 'past' ? 'past' : null, page: null } });
  }

  protected setPage(p: number) {
    this.router.navigate([], { queryParams: { page: p > 0 ? p + 1 : null }, queryParamsHandling: 'merge' });
  }

  protected reload() {
    if (this.users.resource.error()) this.users.resource.reload();
    this.rentals.reload();
    this.payments.reload();
  }

  /** Starts (or resumes/renews, server-side) a checkout and hands over to Stripe. */
  protected pay({ rental, type }: PayRequest) {
    this.busyId.set(rental.id);
    this.paymentApi.create({ rentalId: rental.id, type }).subscribe({
      next: (p) => window.location.assign(p.sessionUrl),
      error: (e) => {
        this.busyId.set(null);
        this.toast.error(toApiError(e)!.message);
        this.payments.reload();
      },
    });
  }

  protected doReturn() {
    const c = this.confirmReturn();
    if (!c || this.returning()) return;
    this.returning.set(true);
    this.rentalApi.returnCar(c.rental.id).subscribe({
      next: () => {
        this.returning.set(false);
        this.confirmReturn.set(null);
        const name = c.car ? `${c.car.brand} ${c.car.model}` : 'car';
        if (c.overdueDays > 0) {
          this.toast.info(`The ${name} is returned. Pay the late fee from Past rentals.`);
          this.setView('past');
        } else {
          this.toast.success(`The ${name} is returned. Thanks for driving with us.`);
          this.rentals.reload();
        }
      },
      error: (e) => {
        this.returning.set(false);
        this.confirmReturn.set(null);
        this.toast.error(toApiError(e)!.message);
        this.reload();
      },
    });
  }
}
