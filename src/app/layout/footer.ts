import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Wordmark } from './wordmark';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Wordmark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mt-auto block border-t border-line' },
  template: `
    <div class="page-max page-x flex flex-col gap-10 py-14 md:flex-row md:items-end md:justify-between">
      <div>
        <app-wordmark />
        <p class="mt-4 max-w-xs text-sm text-fog">Reserve a car by the day, pay online, and return it when you’re done.</p>
      </div>
      <nav class="flex flex-wrap gap-x-8 gap-y-3 text-sm" aria-label="Footer">
        <a routerLink="/cars" class="ui-link no-underline text-fog hover:text-chalk">Fleet</a>
        <a routerLink="/account/rentals" class="ui-link no-underline text-fog hover:text-chalk">My rentals</a>
        <a routerLink="/account/payments" class="ui-link no-underline text-fog hover:text-chalk">Payments</a>
      </nav>
      <p class="text-xs text-fog/80">© {{ year }} Kerb</p>
    </div>
  `,
})
export class Footer {
  protected readonly year = new Date().getFullYear();
}
