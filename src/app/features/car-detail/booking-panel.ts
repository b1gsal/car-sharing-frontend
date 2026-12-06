import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, map, switchMap } from 'rxjs';
import { PaymentApiService } from '../../core/api/payment-api.service';
import { RentalApiService } from '../../core/api/rental-api.service';
import { UserApiService } from '../../core/api/user-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { ApiError, CarResponseDto, PaymentResponseDto, RentalResponseDto, toApiError } from '../../core/models';
import { UsdPipe } from '../../shared/pipes/usd.pipe';
import { Button, ErrorBanner, Skeleton } from '../../shared/ui';
import { addDays, billableDays, isoDate } from './booking-date';

interface Eligibility {
  activeRental: RentalResponseDto | null;
  pendingPayment: PaymentResponseDto | null;
}

type Phase = 'idle' | 'reserving' | 'paying' | 'redirecting';

@Component({
  selector: 'app-booking-panel',
  imports: [RouterLink, DatePipe, UsdPipe, Button, ErrorBanner, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block rounded-media border border-line bg-carbon p-6 sm:p-8' },
  template: `
    <p>
      <span class="font-display text-headline text-signal">{{ car().dailyFee | usd }}</span>
      <span class="ml-1 text-fog">per day</span>
    </p>

    @if (!auth.isAuthenticated()) {
      <p class="mt-6 text-fog">Sign in to choose your return date and reserve this car.</p>
      <div class="mt-6 flex flex-col gap-3">
        <a uiButton size="lg" block routerLink="/login" [queryParams]="{ returnUrl: router.url }">Sign in to reserve</a>
        <a uiButton variant="secondary" block routerLink="/register" [queryParams]="{ returnUrl: router.url }">Create an account</a>
      </div>
    } @else if (eligibility.isLoading()) {
      <div class="mt-8 space-y-3" aria-label="Checking your account" aria-busy="true">
        <ui-skeleton class="h-4 w-24" />
        <ui-skeleton class="h-12 w-full" />
        <ui-skeleton class="mt-6 h-14 w-full" />
      </div>
    } @else if (eligibility.error()) {
      <ui-error-banner
        class="mt-6"
        title="Couldn’t check your account"
        [error]="eligibility.error()"
        retryLabel="Try again"
        (retry)="eligibility.reload()"
      />
    } @else if (blocker(); as b) {
      <div class="mt-6 border-t border-line pt-6">
        @if (b.kind === 'payment') {
          <p class="font-semibold">Finish paying for your last rental first</p>
          <p class="mt-2 text-sm text-fog">
            You have an unpaid checkout of {{ b.payment.amountToPay | usd }}. New rentals open up once it’s paid.
          </p>
          <div class="mt-6 flex flex-col gap-3">
            <a uiButton block [href]="b.payment.sessionUrl">Continue to checkout</a>
            <a uiButton variant="ghost" block routerLink="/account/payments">View payments</a>
          </div>
        } @else {
          <p class="font-semibold">You already have a car out</p>
          <p class="mt-2 text-sm text-fog">
            Your current rental is due back {{ b.rental.returnDate | date: 'EEE, d MMM' }}. Return it before booking another car.
          </p>
          <a uiButton variant="secondary" block class="mt-6" routerLink="/account/rentals">Go to my rentals</a>
        }
      </div>
    } @else if (car().inventory < 1) {
      <div class="mt-6 border-t border-line pt-6">
        <p class="font-semibold">Fully booked right now</p>
        <p class="mt-2 text-sm text-fog">Every {{ car().brand }} {{ car().model }} is out. Check back once one is returned.</p>
        <button uiButton size="lg" block class="mt-6" type="button" disabled>Fully booked</button>
      </div>
    } @else {
      <form class="mt-8" (submit)="$event.preventDefault(); reserve()">
        <label for="return-date" class="mb-2 block text-sm font-medium text-chalk/90">Return date</label>
        <input
          id="return-date"
          type="date"
          class="ui-input"
          [min]="today"
          [value]="returnDate()"
          [attr.aria-invalid]="dateError() ? true : null"
          aria-describedby="return-date-note"
          (input)="returnDate.set($any($event.target).value)"
        />
        <p id="return-date-note" class="mt-2 text-sm" [class.text-stop]="dateError()" [class.text-fog]="!dateError()">
          {{ dateError() ?? 'Your rental starts today, ' + (today | date: 'EEE d MMM') + '.' }}
        </p>

        <dl class="mt-8 space-y-3 border-t border-line pt-6 text-sm">
          <div class="flex justify-between gap-4">
            <dt class="text-fog">{{ car().dailyFee | usd }} × {{ days() }} {{ days() === 1 ? 'day' : 'days' }}</dt>
            <dd class="tabular-nums">{{ total() | usd }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-fog">Late return</dt>
            <dd class="text-right">{{ car().dailyFee * 2 | usd }} per extra day</dd>
          </div>
          <div class="flex items-baseline justify-between gap-4 border-t border-line pt-4">
            <dt class="font-semibold">Total due now</dt>
            <dd class="font-display text-title tabular-nums">{{ total() | usd }}</dd>
          </div>
        </dl>

        @if (bookingError(); as err) {
          <ui-error-banner class="mt-6" [error]="err.error" [title]="err.title" />
          @if (err.rentalCreated) {
            <a uiButton variant="secondary" block class="mt-3" routerLink="/account/rentals">Go to my rentals</a>
          }
        }

        <button
          uiButton
          size="lg"
          block
          class="mt-6"
          type="submit"
          [loading]="phase() !== 'idle'"
          [disabled]="!!dateError() || phase() !== 'idle' || !!bookingError()?.rentalCreated"
        >
          @switch (phase()) {
            @case ('reserving') { Reserving… }
            @case ('paying') { Starting checkout… }
            @case ('redirecting') { Opening Stripe… }
            @default { Reserve and pay {{ total() | usd }} }
          }
        </button>
        <p class="mt-3 text-center text-xs text-fog">You’ll pay by card on Stripe’s secure checkout.</p>
      </form>
    }
  `,
})
export class BookingPanel {
  protected readonly auth = inject(AuthStore);
  protected readonly router = inject(Router);
  private readonly users = inject(UserApiService);
  private readonly rentals = inject(RentalApiService);
  private readonly payments = inject(PaymentApiService);

  readonly car = input.required<CarResponseDto>();

  protected readonly today = isoDate(new Date());
  protected readonly returnDate = signal(addDays(this.today, 1));
  protected readonly phase = signal<Phase>('idle');
  protected readonly bookingError = signal<{ title: string; error: ApiError; rentalCreated: boolean } | null>(null);

  /**
   * One active rental per user, and any PENDING payment blocks new rentals (RentalServiceImpl.rentCar).
   * user_id is passed explicitly because managers would otherwise get everyone's rentals.
   */
  protected readonly eligibility = rxResource<Eligibility, true | undefined>({
    params: () => (this.auth.isAuthenticated() ? true : undefined),
    stream: () =>
      this.users.me().pipe(
        switchMap((me) =>
          forkJoin({
            active: this.rentals.list({ userId: me.id, isActive: true }, { size: 1 }),
            payments: this.payments.list(me.id, { size: 100, sort: 'id,desc' }),
          }),
        ),
        map(({ active, payments }) => ({
          activeRental: active.content[0] ?? null,
          pendingPayment: payments.content.find((p) => p.status === 'PENDING') ?? null,
        })),
      ),
  });

  protected readonly blocker = computed(() => {
    if (!this.eligibility.hasValue()) return null;
    const { pendingPayment, activeRental } = this.eligibility.value();
    if (pendingPayment) return { kind: 'payment' as const, payment: pendingPayment };
    if (activeRental) return { kind: 'rental' as const, rental: activeRental };
    return null;
  });

  protected readonly dateError = computed(() => {
    const d = this.returnDate();
    if (!d) return 'Choose a return date.';
    if (d < this.today) return 'Choose today or a later date.';
    return null;
  });

  protected readonly days = computed(() => (this.dateError() ? 1 : billableDays(this.today, this.returnDate())));
  protected readonly total = computed(() => Number(this.car().dailyFee) * this.days());

  protected reserve() {
    if (this.dateError() || this.phase() !== 'idle') return;
    this.bookingError.set(null);
    this.phase.set('reserving');

    this.rentals.create({ carId: this.car().id, returnDate: this.returnDate() }).subscribe({
      next: (rental) => {
        this.phase.set('paying');
        this.payments.create({ rentalId: rental.id, type: 'PAYMENT' }).subscribe({
          next: (payment) => {
            this.phase.set('redirecting');
            window.location.assign(payment.sessionUrl);
          },
          error: (e) => {
            this.phase.set('idle');
            this.bookingError.set({
              title: 'Your car is reserved, but checkout didn’t start',
              error: toApiError(e)!,
              rentalCreated: true,
            });
          },
        });
      },
      error: (e) => {
        this.phase.set('idle');
        this.bookingError.set({ title: 'Couldn’t reserve this car', error: toApiError(e)!, rentalCreated: false });
      },
    });
  }
}
