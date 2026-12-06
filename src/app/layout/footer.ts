import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Wordmark } from './wordmark';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Wordmark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mt-auto block border-t border-line' },
  template: `
    <div
      class="page-max page-x grid gap-8 py-14 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-end md:gap-10"
    >
      <div>
        <app-wordmark />
        <p class="mt-4 max-w-xs text-sm text-fog">Reserve a car by the day, pay online, and return it when you’re done.</p>
      </div>
      <nav class="-my-3 flex flex-wrap gap-x-8 text-sm md:my-0 md:pb-px" aria-label="Footer">
        <a routerLink="/cars" class="ui-link inline-flex min-h-11 items-center no-underline text-fog hover:text-chalk md:min-h-0">Fleet</a>
        <a routerLink="/account/rentals" class="ui-link inline-flex min-h-11 items-center no-underline text-fog hover:text-chalk md:min-h-0">My rentals</a>
        <a routerLink="/account/payments" class="ui-link inline-flex min-h-11 items-center no-underline text-fog hover:text-chalk md:min-h-0">Payments</a>
      </nav>
      <p class="text-xs text-fog/80 md:justify-self-end">© {{ year }} Kerb</p>
    </div>
  `,
})
export class Footer {
  protected readonly year = new Date().getFullYear();
}
