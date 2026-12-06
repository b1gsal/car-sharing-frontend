import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CarApiService } from '../../core/api/car-api.service';
import { CarResponseDto, PaymentResponseDto, PaymentType, RentalResponseDto } from '../../core/models';
import { CarVisual } from '../../shared/car/car-visual';
import { UsdPipe } from '../../shared/pipes/usd.pipe';
import { Badge, BadgeTone, Button, Skeleton } from '../../shared/ui';
import { isoDate } from '../car-detail/booking-date';
import { lateFee, overdueDays, paymentFor, rentalCost, rentalState } from './rental-math';

export interface PayRequest {
  rental: RentalResponseDto;
  type: PaymentType;
}

export interface ReturnRequest {
  rental: RentalResponseDto;
  car: CarResponseDto | null;
  lateFee: number;
  overdueDays: number;
}

type NextStep =
  | { kind: 'pay'; type: PaymentType; label: string }
  | { kind: 'checkout'; url: string; label: string }
  | { kind: 'return' }
  | { kind: 'none' };

/** One rental with its derived status and the single next step the customer can take. */
@Component({
  selector: 'app-rental-card',
  imports: [DatePipe, RouterLink, CarVisual, UsdPipe, Badge, Button, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <article class="grid gap-5 border-b border-line py-8 md:gap-6 md:grid-cols-[11rem_1fr] lg:grid-cols-[13rem_1fr_auto] lg:items-center lg:gap-10">
      <a [routerLink]="['/cars', rental().carId]" class="group hidden rounded-media md:block" [attr.aria-label]="carLabel()">
        @if (car.hasValue()) {
          <ui-car-visual [car]="car.value()" class="aspect-[16/10] rounded-media border border-line" />
        } @else if (car.isLoading()) {
          <ui-skeleton class="aspect-[16/10] !rounded-media" />
        } @else {
          <div class="grid aspect-[16/10] place-items-center rounded-media border border-line bg-carbon text-sm text-fog">
            No longer in the fleet
          </div>
        }
      </a>

      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-3">
          <h3 class="text-xl">
            @if (car.hasValue()) {
              {{ car.value().brand }} {{ car.value().model }}
            } @else if (car.isLoading()) {
              <ui-skeleton class="inline-block h-6 w-44 align-middle" />
            } @else {
              Retired car
            }
          </h3>
          <ui-badge [tone]="stateBadge().tone">{{ stateBadge().label }}</ui-badge>
          @if (paymentBadge(); as pb) {
            <ui-badge [tone]="pb.tone">{{ pb.label }}</ui-badge>
          }
        </div>

        <dl class="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
          <div>
            <dt class="text-fog">Picked up</dt>
            <dd class="mt-0.5">{{ rental().rentalDate | date: 'EEE d MMM' }}</dd>
          </div>
          <div>
            <dt class="text-fog">Due back</dt>
            <dd class="mt-0.5" [class.text-stop]="state() === 'overdue'">{{ rental().returnDate | date: 'EEE d MMM' }}</dd>
          </div>
          <div>
            <dt class="text-fog">Returned</dt>
            <dd class="mt-0.5">
              @if (rental().actualReturnDate) {
                {{ rental().actualReturnDate | date: 'EEE d MMM' }}
              } @else {
                <span class="text-fog">Not yet</span>
              }
            </dd>
          </div>
          <div>
            <dt class="text-fog">Rental cost</dt>
            <dd class="mt-0.5 tabular-nums">
              @if (car.hasValue()) {
                {{ cost() | usd }}
              } @else {
                <span class="text-fog">–</span>
              }
            </dd>
          </div>
        </dl>

        @if (note(); as n) {
          <p class="mt-4 text-sm" [class.text-stop]="n.tone === 'stop'" [class.text-fog]="n.tone === 'muted'">{{ n.text }}</p>
        }
      </div>

      <div class="flex flex-col gap-2 md:col-start-2 lg:col-start-auto lg:w-56">
        @switch (next().kind) {
          @case ('pay') {
            <button uiButton block type="button" [loading]="busy()" (click)="pay.emit({ rental: rental(), type: payType() })">
              {{ payLabel() }}
            </button>
          }
          @case ('checkout') {
            <a uiButton block [href]="checkoutUrl()">{{ checkoutLabel() }}</a>
          }
          @case ('return') {
            <button uiButton block type="button" [loading]="busy()" (click)="requestReturn()">Return car</button>
          }
        }
      </div>
    </article>
  `,
})
export class RentalCard {
  private readonly cars = inject(CarApiService);

  readonly rental = input.required<RentalResponseDto>();
  readonly payments = input.required<readonly PaymentResponseDto[]>();
  readonly busy = input(false);

  readonly pay = output<PayRequest>();
  readonly returnCar = output<ReturnRequest>();

  protected readonly today = isoDate(new Date());

  protected readonly car = rxResource({
    params: () => this.rental().carId,
    stream: ({ params }) => this.cars.getCached(params),
  });
  private readonly dailyFee = computed(() => (this.car.hasValue() ? Number(this.car.value().dailyFee) : 0));

  protected readonly carLabel = computed(() =>
    this.car.hasValue() ? `${this.car.value().brand} ${this.car.value().model}` : 'Car details',
  );
  protected readonly state = computed(() => rentalState(this.rental(), this.today));
  protected readonly overdue = computed(() => overdueDays(this.rental(), this.today));
  protected readonly cost = computed(() => rentalCost(this.rental(), this.dailyFee()));
  protected readonly fee = computed(() => lateFee(this.rental(), this.dailyFee(), this.today));

  private readonly rentalPayment = computed(() => paymentFor(this.payments(), this.rental().id, 'PAYMENT'));
  private readonly finePayment = computed(() => paymentFor(this.payments(), this.rental().id, 'FINE'));
  private readonly isPaid = computed(() => this.rentalPayment()?.status === 'PAID');

  protected readonly stateBadge = computed<{ tone: BadgeTone; label: string }>(() => {
    switch (this.state()) {
      case 'active':
        return { tone: 'go', label: 'Active' };
      case 'due-today':
        return { tone: 'signal', label: 'Due today' };
      case 'overdue':
        return { tone: 'stop', label: `Overdue by ${this.overdue()} ${this.overdue() === 1 ? 'day' : 'days'}` };
      case 'returned-late':
        return { tone: 'neutral', label: 'Returned late' };
      default:
        return { tone: 'neutral', label: 'Returned' };
    }
  });

  protected readonly paymentBadge = computed<{ tone: BadgeTone; label: string } | null>(() => {
    const p = this.rentalPayment();
    if (!p) return this.rental().actualReturnDate ? null : { tone: 'stop', label: 'Not paid' };
    if (p.status === 'PAID') return { tone: 'go', label: 'Paid' };
    if (p.status === 'PENDING') return { tone: 'signal', label: 'Awaiting payment' };
    return { tone: 'stop', label: 'Checkout expired' };
  });

  protected readonly next = computed<NextStep>(() => {
    const r = this.rental();
    if (!r.actualReturnDate) {
      const p = this.rentalPayment();
      if (p?.status === 'PENDING') return { kind: 'checkout', url: p.sessionUrl, label: `Pay ${usd(p.amountToPay)}` };
      if (!this.isPaid()) {
        return { kind: 'pay', type: 'PAYMENT', label: p?.status === 'EXPIRED' ? 'Renew checkout' : 'Pay for rental' };
      }
      return { kind: 'return' };
    }
    if (this.state() === 'returned-late') {
      const f = this.finePayment();
      if (f?.status === 'PAID') return { kind: 'none' };
      if (f?.status === 'PENDING') return { kind: 'checkout', url: f.sessionUrl, label: `Pay late fee ${usd(f.amountToPay)}` };
      return { kind: 'pay', type: 'FINE', label: f?.status === 'EXPIRED' ? 'Renew late fee checkout' : 'Pay late fee' };
    }
    return { kind: 'none' };
  });

  protected readonly note = computed<{ text: string; tone: 'stop' | 'muted' } | null>(() => {
    const s = this.state();
    if (!this.car.hasValue()) return null;
    if (s === 'overdue') {
      return {
        tone: 'stop',
        text: `Return it as soon as you can. Each late day costs ${usd(this.dailyFee() * 2)}; the late fee is ${usd(this.fee())} so far.`,
      };
    }
    if (!this.rental().actualReturnDate && !this.isPaid()) {
      return { tone: 'muted', text: 'Pay for the rental before you return the car.' };
    }
    if (s === 'returned-late') {
      const f = this.finePayment();
      return f?.status === 'PAID'
        ? { tone: 'muted', text: `Late fee of ${usd(f.amountToPay)} paid.` }
        : { tone: 'stop', text: `Returned ${this.overdue()} ${this.overdue() === 1 ? 'day' : 'days'} late. A late fee of ${usd(this.fee())} is due.` };
    }
    return null;
  });

  protected payType(): PaymentType {
    const n = this.next();
    return n.kind === 'pay' ? n.type : 'PAYMENT';
  }
  protected payLabel(): string {
    const n = this.next();
    return n.kind === 'pay' ? n.label : '';
  }
  protected checkoutUrl(): string {
    const n = this.next();
    return n.kind === 'checkout' ? n.url : '';
  }
  protected checkoutLabel(): string {
    const n = this.next();
    return n.kind === 'checkout' ? n.label : '';
  }

  protected requestReturn() {
    this.returnCar.emit({
      rental: this.rental(),
      car: this.car.hasValue() ? this.car.value() : null,
      lateFee: this.fee(),
      overdueDays: this.overdue(),
    });
  }
}

const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
function usd(v: number) {
  return fmt.format(Number(v)).replace(/\.00$/, '');
}
