import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CarApiService } from '../../core/api/car-api.service';
import { ApiError, CarResponseDto, toApiError } from '../../core/models';
import { CarTypePipe } from '../../shared/pipes/car-type.pipe';
import { UsdPipe } from '../../shared/pipes/usd.pipe';
import { Button, Dialog, EmptyState, ErrorBanner, Skeleton, ToastService } from '../../shared/ui';
import { CarVisual } from '../../shared/car/car-visual';
import { CarFormDialog } from './car-form-dialog';

@Component({
  selector: 'app-manage-cars-page',
  imports: [RouterLink, CarTypePipe, UsdPipe, Button, Dialog, EmptyState, ErrorBanner, Skeleton, CarFormDialog, CarVisual],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4">
      <p class="text-fog">
        @if (cars.hasValue()) {
          {{ list().length }} {{ list().length === 1 ? 'model' : 'models' }}, {{ totalStock() }} cars in stock.
        }
      </p>
      <button uiButton type="button" (click)="openForm(null)">Add car</button>
    </div>

    <div class="mt-8">
      @if (cars.isLoading()) {
        <div class="border-t border-line" aria-hidden="true">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="flex items-center justify-between gap-6 border-b border-line py-5">
              <ui-skeleton class="h-5 w-48" /><ui-skeleton class="h-5 w-24" /><ui-skeleton class="h-9 w-32" />
            </div>
          }
        </div>
      } @else if (cars.error()) {
        <ui-error-banner title="Couldn’t load the fleet" [error]="cars.error()" retryLabel="Try again" (retry)="cars.reload()" />
      } @else if (list().length === 0) {
        <ui-empty-state title="No cars yet" message="Add the first car to open the fleet to customers.">
          <button uiButton type="button" (click)="openForm(null)">Add car</button>
        </ui-empty-state>
      } @else {
        <table class="w-full border-t border-line text-left">
          <caption class="sr-only">Cars in the fleet</caption>
          <thead class="hidden text-sm text-fog md:table-header-group">
            <tr class="border-b border-line">
              <th scope="col" class="py-4 pr-6 font-medium">Car</th>
              <th scope="col" class="py-4 pr-6 font-medium">Body type</th>
              <th scope="col" class="py-4 pr-6 text-right font-medium">Daily rate</th>
              <th scope="col" class="py-4 pr-6 text-right font-medium">In stock</th>
              <th scope="col" class="py-4 font-medium"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            @for (c of list(); track c.id) {
              <tr class="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-b border-line py-5 md:table-row md:py-0">
                <td class="md:py-4 md:pr-6">
                  <a class="flex items-center gap-4 font-semibold hover:underline" [routerLink]="['/cars', c.id]">
                    <ui-car-visual [car]="c" class="aspect-[16/10] w-16 shrink-0 rounded-control border border-line md:w-20" />
                    {{ c.brand }} {{ c.model }}
                  </a>
                </td>
                <!-- On phones, indented under the name: thumbnail w-16 + gap-4 -->
                <td class="col-start-1 pl-20 text-sm text-fog md:py-5 md:pr-6 md:pl-0 md:text-base md:text-chalk/90">{{ c.type | carType }}</td>
                <td class="col-start-2 row-start-1 text-right tabular-nums md:py-5 md:pr-6">{{ c.dailyFee | usd }}</td>
                <td class="col-start-2 row-start-2 text-right text-sm tabular-nums md:py-5 md:pr-6 md:text-base">
                  <span [class.text-stop]="c.inventory === 0">{{ c.inventory }}<span class="md:hidden"> in stock</span></span>
                </td>
                <td class="col-span-2 flex gap-2 pt-3 md:table-cell md:w-48 md:py-5 md:pt-5 md:text-right">
                  <button uiButton variant="secondary" size="sm" type="button" (click)="openForm(c)">Edit</button>
                  <button uiButton variant="ghost" size="sm" type="button" class="text-stop hover:!bg-stop/10" (click)="deleteError.set(null); toDelete.set(c)">
                    Delete
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>

    <app-car-form-dialog [open]="formOpen()" [car]="editing()" (saved)="onSaved($event)" (closed)="formOpen.set(false); cars.reload()" />

    <ui-dialog
      [title]="'Delete the ' + (toDelete()?.brand ?? '') + ' ' + (toDelete()?.model ?? '') + '?'"
      [open]="!!toDelete()"
      (openChange)="!$event && closeDelete()"
    >
      <p>Customers will no longer see this car. Past rentals and payments keep their records.</p>
      @if (deleteError(); as e) {
        <ui-error-banner class="mt-5 block text-chalk" [title]="e.status === 409 ? 'This car is still out' : 'Couldn’t delete this car'" [error]="e" />
      }
      <ng-container dialog-actions>
        <button uiButton variant="ghost" type="button" (click)="closeDelete()">
          {{ deleteError()?.status === 409 ? 'Close' : 'Keep car' }}
        </button>
        @if (deleteError()?.status !== 409) {
          <button uiButton variant="danger" type="button" [loading]="deleting()" (click)="doDelete()">Delete car</button>
        }
      </ng-container>
    </ui-dialog>
  `,
})
export class ManageCarsPage {
  private readonly api = inject(CarApiService);
  private readonly toast = inject(ToastService);

  protected readonly cars = rxResource({ stream: () => this.api.list({ size: 200, sort: ['brand,asc', 'model,asc'] }) });
  protected readonly list = computed(() => (this.cars.hasValue() ? this.cars.value().content : []));
  protected readonly totalStock = computed(() => this.list().reduce((n, c) => n + c.inventory, 0));

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<CarResponseDto | null>(null);
  protected readonly toDelete = signal<CarResponseDto | null>(null);
  protected readonly deleting = signal(false);
  /** Shown inside the delete dialog, e.g. 409 when the car still has an active rental. */
  protected readonly deleteError = signal<ApiError | null>(null);

  protected openForm(car: CarResponseDto | null) {
    this.editing.set(car);
    this.formOpen.set(true);
  }

  protected onSaved(car: CarResponseDto) {
    const wasEdit = !!this.editing();
    this.formOpen.set(false);
    this.toast.success(`${car.brand} ${car.model} ${wasEdit ? 'saved' : 'added to the fleet'}.`);
    this.cars.reload();
  }

  protected doDelete() {
    const car = this.toDelete();
    if (!car || this.deleting()) return;
    this.deleting.set(true);
    this.api.delete(car.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.closeDelete();
        this.toast.success(`${car.brand} ${car.model} deleted.`);
        this.cars.reload();
      },
      error: (e) => {
        this.deleting.set(false);
        this.deleteError.set(toApiError(e));
      },
    });
  }

  protected closeDelete() {
    this.toDelete.set(null);
    this.deleteError.set(null);
  }
}
