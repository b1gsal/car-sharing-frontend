import { Pipe, PipeTransform } from '@angular/core';
import { CarType } from '../../core/models';

export const CAR_TYPE_LABELS: Record<CarType, string> = {
  SUV: 'SUV',
  SEDAN: 'Sedan',
  HATCHBACK: 'Hatchback',
  UNIVERSAL: 'Estate',
};

@Pipe({ name: 'carType' })
export class CarTypePipe implements PipeTransform {
  transform(value: CarType | null | undefined): string {
    return value ? CAR_TYPE_LABELS[value] : '';
  }
}
