import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { CarApiService } from '../../core/api/car-api.service';
import { Skeleton } from '../ui/skeleton';

/** "Brand Model" for a carId (rentals and payments only carry ids). Deleted cars read as retired. */
@Component({
  selector: 'ui-car-name',
  imports: [Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (car.isLoading()) {
      <ui-skeleton class="inline-block h-4 w-28 align-middle" />
    } @else if (car.hasValue()) {
      {{ car.value().brand }} {{ car.value().model }}
    } @else {
      <span class="text-fog">Retired car</span>
    }
  `,
})
export class CarName {
  readonly carId = input.required<number>();
  private readonly cars = inject(CarApiService);
  protected readonly car = rxResource({
    params: () => this.carId(),
    stream: ({ params }) => this.cars.getCached(params),
  });
}
