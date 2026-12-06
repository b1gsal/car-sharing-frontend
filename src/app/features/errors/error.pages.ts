import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth/auth.store';
import { Button } from '../../shared/ui';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-max page-x py-16 md:py-28">
      <p class="text-lg text-fog">Page not found</p>
      <h1 class="mt-3 max-w-3xl text-display">Wrong turn.</h1>
      <p class="mt-6 max-w-xl text-lg text-fog">This address doesn’t lead anywhere. The fleet is a good place to start again.</p>
      <div class="mt-10 flex flex-wrap gap-3">
        <a uiButton size="lg" routerLink="/cars">Browse the fleet</a>
        <a uiButton size="lg" variant="ghost" routerLink="/">Go home</a>
      </div>
    </div>
  `,
})
export class NotFoundPage {}

@Component({
  selector: 'app-forbidden-page',
  imports: [RouterLink, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-max page-x py-16 md:py-28">
      <p class="text-lg text-fog">Managers only</p>
      <h1 class="mt-3 max-w-3xl text-display">This area is for managers.</h1>
      <p class="mt-6 max-w-xl text-lg text-fog">
        Your account can book and pay for cars. If you were just given manager access, sign out and sign in again to
        load it.
      </p>
      <div class="mt-10 flex flex-wrap gap-3">
        <a uiButton size="lg" routerLink="/account/rentals">Go to my rentals</a>
        @if (auth.isAuthenticated()) {
          <button uiButton size="lg" variant="ghost" type="button" (click)="auth.logout({ redirect: true })">Sign in again</button>
        }
      </div>
    </div>
  `,
})
export class ForbiddenPage {
  protected readonly auth = inject(AuthStore);
}
