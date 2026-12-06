import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { RentalApiService } from '../../core/api/rental-api.service';
import { RentalResponseDto, toApiError } from '../../core/models';
import { CarName } from '../../shared/car/car-name';
import { Badge, BadgeTone, Button, Dialog, EmptyState, ErrorBanner, Pagination, Segmented, Skeleton, ToastService } from '../../shared/ui';
import { isoDate } from '../car-detail/booking-date';
import { overdueDays, rentalState } from '../account/rental-math';

type StatusFilter = 'all' | 'active' | 'returned';
const PAGE_SIZE = 20;

@Component({
  selector: 'app-manage-rentals-page',
  imports: [DatePipe, RouterLink, CarName, Badge, Button, Dialog, EmptyState, ErrorBanner, Pagination, Segmented, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <ui-segmented [options]="statusOptions" [value]="status()" (valueChange)="update({ status: $event })" />
      <form class="flex items-end gap-3" (submit)="$event.preventDefault(); applyUser(userInput.value)">
        <label class="flex flex-col gap-2 text-sm">
          <span class="text-fog">User ID</span>
          <input #userInput class="ui-input !min-h-10 w-36 !py-1.5" type="number" min="1" inputmode="numeric"
            placeholder="Any user" [value]="userId() ?? ''" />
        </label>
        <button uiButton variant="secondary" size="sm" class="!h-10" type="submit">Filter</button>
        @if (userId()) {
          <button uiButton variant="ghost" size="sm" class="!h-10" type="button" (click)="userInput.value = ''; update({ user: null })">Clear</button>
        }
      </form>
    </div>

    <p class="mt-6 text-sm text-fog" aria-live="polite">
      @if (rentals.hasValue()) {
        {{ rentals.value().totalElements }} {{ rentals.value().totalElements === 1 ? 'rental' : 'rentals' }}
        @if (userId()) { for user #{{ userId() }} }
      }
    </p>

    <div class="mt-4">
      @if (rentals.isLoading()) {
        <div class="border-t border-line" aria-hidden="true">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="flex items-center justify-between gap-6 border-b border-line py-5">
              <ui-skeleton class="h-5 w-40" /><ui-skeleton class="h-5 w-56" /><ui-skeleton class="h-6 w-20" />
            </div>
          }
        </div>
      } @else if (rentals.error()) {
        <ui-error-banner title="Couldn’t load rentals" [error]="rentals.error()" retryLabel="Try again" (retry)="rentals.reload()" />
      } @else if (rentals.hasValue() && rentals.value().content.length === 0) {
        <ui-empty-state
          [title]="userId() ? 'No rentals for user #' + userId() : 'No rentals match'"
          message="Try another status, or clear the user filter."
        />
      } @else if (rentals.hasValue()) {
        <table class="w-full border-t border-line text-left">
          <caption class="sr-only">Rentals, newest first</caption>
          <thead class="hidden text-sm text-fog lg:table-header-group">
            <tr class="border-b border-line">
              <th scope="col" class="py-4 pr-5 font-medium">Rental</th>
              <th scope="col" class="py-4 pr-5 font-medium">Car</th>
              <th scope="col" class="py-4 pr-5 font-medium">Customer</th>
              <th scope="col" class="py-4 pr-5 font-medium">Dates</th>
              <th scope="col" class="py-4 pr-5 font-medium">Status</th>
              <th scope="col" class="py-4 font-medium"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            @for (r of rentals.value().content; track r.id) {
              @let b = badge(r);
              <tr class="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-line py-5 lg:table-row lg:py-0">
                <td class="text-sm text-fog tabular-nums lg:py-5 lg:pr-5">#{{ r.id }}</td>
                <td class="col-span-2 row-start-2 font-semibold lg:py-5 lg:pr-5"><ui-car-name [carId]="r.carId" /></td>
                <td class="col-start-2 row-start-1 text-right text-sm lg:py-5 lg:pr-5 lg:text-left">
                  <button type="button" class="ui-link" (click)="update({ user: r.userId })" [attr.aria-label]="'Show rentals for user ' + r.userId">
                    User #{{ r.userId }}
                  </button>
                </td>
                <td class="col-span-2 text-sm lg:py-5 lg:pr-5">
                  {{ r.rentalDate | date: 'd MMM' }} to {{ r.returnDate | date: 'd MMM' }}
                  @if (r.actualReturnDate) {
                    <span class="block text-fog">Returned {{ r.actualReturnDate | date: 'd MMM' }}</span>
                  }
                </td>
                <td class="lg:py-5 lg:pr-5"><ui-badge [tone]="b.tone">{{ b.label }}</ui-badge></td>
                <td class="flex justify-end gap-2 lg:table-cell lg:w-56 lg:py-5 lg:text-right">
                  <a uiButton variant="ghost" size="sm" routerLink="/manager/users" [queryParams]="{ id: r.userId }">Change role</a>
                  @if (!r.actualReturnDate) {
                    <button uiButton variant="secondary" size="sm" type="button" (click)="toReturn.set(r)">Return</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
        <ui-pagination class="mt-8" [page]="page()" [totalPages]="rentals.value().totalPages" (pageChange)="update({ page: $event })" />
      }
    </div>

    <ui-dialog [title]="'Return rental #' + (toReturn()?.id ?? '') + '?'" [open]="!!toReturn()" (openChange)="!$event && toReturn.set(null)">
      <p>
        Today will be recorded as the return date for user #{{ toReturn()?.userId }}. The rental must already be paid,
        and any late fee is charged to the customer separately.
      </p>
      <ng-container dialog-actions>
        <button uiButton variant="ghost" type="button" (click)="toReturn.set(null)">Cancel</button>
        <button uiButton type="button" [loading]="returning()" (click)="doReturn()">Return car</button>
      </ng-container>
    </ui-dialog>
  `,
})
export class ManageRentalsPage {
  private readonly api = inject(RentalApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly statusParam = input<string>(undefined, { alias: 'status' });
  readonly userParam = input<string>(undefined, { alias: 'user' });
  readonly pageParam = input<string>(undefined, { alias: 'page' });

  protected readonly statusOptions = [
    { value: 'all' as StatusFilter, label: 'All' },
    { value: 'active' as StatusFilter, label: 'Active' },
    { value: 'returned' as StatusFilter, label: 'Returned' },
  ];
  protected readonly status = computed<StatusFilter>(() => {
    const s = this.statusParam();
    return s === 'active' || s === 'returned' ? s : 'all';
  });
  protected readonly userId = computed(() => {
    const n = Number(this.userParam());
    return Number.isInteger(n) && n > 0 ? n : null;
  });
  protected readonly page = computed(() => Math.max(0, (Number(this.pageParam()) || 1) - 1));
  protected readonly today = isoDate(new Date());

  protected readonly toReturn = signal<RentalResponseDto | null>(null);
  protected readonly returning = signal(false);

  /** As a manager, omitting user_id returns every customer's rentals. */
  protected readonly rentals = rxResource({
    params: () => ({ status: this.status(), userId: this.userId(), page: this.page() }),
    stream: ({ params }) =>
      this.api.list(
        { userId: params.userId, isActive: params.status === 'all' ? null : params.status === 'active' },
        { page: params.page, size: PAGE_SIZE, sort: 'id,desc' },
      ),
  });

  protected badge(r: RentalResponseDto): { tone: BadgeTone; label: string } {
    switch (rentalState(r, this.today)) {
      case 'overdue': {
        const d = overdueDays(r, this.today);
        return { tone: 'stop', label: `Overdue ${d} ${d === 1 ? 'day' : 'days'}` };
      }
      case 'due-today':
        return { tone: 'signal', label: 'Due today' };
      case 'active':
        return { tone: 'go', label: 'Active' };
      case 'returned-late':
        return { tone: 'neutral', label: 'Returned late' };
      default:
        return { tone: 'neutral', label: 'Returned' };
    }
  }

  protected update(patch: { status?: StatusFilter; user?: number | null; page?: number }) {
    const queryParams: Record<string, string | number | null> = {};
    if ('status' in patch) queryParams['status'] = patch.status === 'all' ? null : patch.status!;
    if ('user' in patch) queryParams['user'] = patch.user ?? null;
    // Any filter change starts from the first page.
    queryParams['page'] = 'page' in patch && patch.page! > 0 ? patch.page! + 1 : null;
    this.router.navigate([], { queryParams, queryParamsHandling: 'merge' });
  }

  protected applyUser(raw: string) {
    const n = Number(raw);
    this.update({ user: Number.isInteger(n) && n > 0 ? n : null });
  }

  protected doReturn() {
    const r = this.toReturn();
    if (!r || this.returning()) return;
    this.returning.set(true);
    this.api.returnCar(r.id).subscribe({
      next: () => {
        this.returning.set(false);
        this.toReturn.set(null);
        this.toast.success(`Rental #${r.id} is returned.`);
        this.rentals.reload();
      },
      error: (e) => {
        this.returning.set(false);
        this.toReturn.set(null);
        this.toast.error(toApiError(e)!.message);
      },
    });
  }
}
