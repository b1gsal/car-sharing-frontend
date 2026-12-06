import { Pipe, PipeTransform } from '@angular/core';

const whole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

/** $129 for whole amounts, $129.50 otherwise (Stripe charges in USD). */
@Pipe({ name: 'usd' })
export class UsdPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value === null || value === undefined) return '';
    return Number.isInteger(Number(value)) ? whole.format(value) : cents.format(value);
  }
}
