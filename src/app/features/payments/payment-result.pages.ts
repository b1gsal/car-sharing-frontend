import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PaymentApiService } from '../../core/api/payment-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { toApiError } from '../../core/models';
import { UsdPipe } from '../../shared/pipes/usd.pipe';
import { Button, EmptyState, Skeleton } from '../../shared/ui';

/**
 * Stripe success_url target: /payments/success?session_id=…
 * GET /payments/success verifies the session with Stripe and marks the payment PAID.
 */
@Component({
  selector: 'app-payment-success-page',
  imports: [RouterLink, UsdPipe, Button, EmptyState, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-max page-x py-16 md:py-28">
      @if (result.isLoading()) {
        <div aria-busy="true" aria-label="Confirming your payment">
          <ui-skeleton class="h-5 w-48" />
          <ui-skeleton class="mt-4 h-20 w-full max-w-xl" />
          <ui-skeleton class="mt-6 h-5 w-72" />
        </div>
      } @else if (result.hasValue()) {
        @let p = result.value();
        <p class="text-lg text-go">Payment received</p>
        <h1 class="mt-3 max-w-3xl text-display">{{ p.amountToPay | usd }} paid.</h1>
        <p class="mt-6 max-w-xl text-lg text-fog">
          @if (p.type === 'FINE') {
            The late fee is settled. Nothing else is due for this rental.
          } @else {
            Your rental is paid. Enjoy the drive, and return the car from your account when you’re done.
          }
        </p>
        <div class="mt-10 flex flex-wrap gap-3">
          @if (auth.isAuthenticated()) {
            <a uiButton size="lg" routerLink="/account/rentals" [queryParams]="p.type === 'FINE' ? { view: 'past' } : {}">Go to my rentals</a>
            <a uiButton size="lg" variant="ghost" routerLink="/account/payments">View payments</a>
          } @else {
            <a uiButton size="lg" routerLink="/login" [queryParams]="{ returnUrl: '/account/rentals' }">Sign in to see your rental</a>
          }
        </div>
      } @else {
        <ui-empty-state [title]="errorTitle()" [message]="errorMessage()">
          <a uiButton routerLink="/account/payments">Go to payments</a>
          <button uiButton variant="ghost" type="button" (click)="result.reload()">Check again</button>
        </ui-empty-state>
      }
    </div>
  `,
})
export class PaymentSuccessPage {
  protected readonly auth = inject(AuthStore);
  private readonly payments = inject(PaymentApiService);

  readonly sessionId = input<string>(undefined, { alias: 'session_id' });

  protected readonly result = rxResource({
    params: () => this.sessionId() || undefined,
    stream: ({ params }) => this.payments.confirmSuccess(params),
  });

  protected errorTitle() {
    if (!this.sessionId()) return 'This page needs a checkout link';
    return toApiError(this.result.error())?.status === 404
      ? 'We couldn’t find this checkout'
      : 'We couldn’t confirm this payment yet';
  }

  protected errorMessage() {
    if (!this.sessionId()) return 'Open it from Stripe after paying, or check your payments for the latest status.';
    const err = toApiError(this.result.error());
    if (err?.status === 404) return 'The checkout link may be old or mistyped. Your payments page shows every checkout.';
    if (err?.status === 0) return err.message;
    return 'Stripe hasn’t reported this payment as complete. If you finished paying, check again in a moment.';
  }
}

/** Stripe cancel_url target. */
@Component({
  selector: 'app-payment-cancel-page',
  imports: [RouterLink, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-max page-x py-16 md:py-28">
      <p class="text-lg text-fog">Checkout cancelled</p>
      <h1 class="mt-3 max-w-3xl text-display">Nothing was charged.</h1>
      <p class="mt-6 max-w-xl text-lg text-fog">
        Your checkout link stays valid for 24 hours, so you can finish paying from your payments page. New rentals
        unlock once it’s paid.
      </p>
      <div class="mt-10 flex flex-wrap gap-3">
        <a uiButton size="lg" routerLink="/account/payments">Finish paying</a>
        <a uiButton size="lg" variant="ghost" routerLink="/account/rentals">My rentals</a>
      </div>
    </div>
  `,
})
export class PaymentCancelPage {}
