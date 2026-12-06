import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input, output, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CarApiService } from '../../core/api/car-api.service';
import { ApiError, CAR_TYPES, CarRequestDto, CarResponseDto, CarType, CarUpdateDto, toApiError } from '../../core/models';
import { applyServerErrors, clearServerError, errorText, focusFirstInvalid, notBlank } from '../../shared/forms/form-errors';
import { CAR_TYPE_LABELS } from '../../shared/pipes/car-type.pipe';
import { Button, Dialog, ErrorBanner, Field } from '../../shared/ui';

/** Create (car = null) or edit a car. Mirrors CarRequestDto / CarUpdateDto validation. */
@Component({
  selector: 'app-car-form-dialog',
  imports: [ReactiveFormsModule, Button, Dialog, ErrorBanner, Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-dialog [title]="car() ? 'Edit ' + car()!.brand + ' ' + car()!.model : 'Add a car'" [open]="open()" (openChange)="!$event && closed.emit()">
      <form id="car-form" [formGroup]="form" (ngSubmit)="submit()" novalidate class="space-y-5 pt-2 text-chalk">
        <div class="grid gap-5 sm:grid-cols-2">
          <ui-field label="Brand" for="car-brand" [error]="err('brand')">
            <input id="car-brand" class="ui-input" formControlName="brand" [attr.aria-invalid]="!!err('brand') || null" />
          </ui-field>
          <ui-field label="Model" for="car-model" [error]="err('model')">
            <input id="car-model" class="ui-input" formControlName="model" [attr.aria-invalid]="!!err('model') || null" />
          </ui-field>
        </div>
        <ui-field label="Body type" for="car-type" [error]="err('type')">
          <select id="car-type" class="ui-input" formControlName="type" [attr.aria-invalid]="!!err('type') || null">
            <option [ngValue]="null" disabled>Choose a body type</option>
            @for (t of types; track t) {
              <option [ngValue]="t">{{ labels[t] }}</option>
            }
          </select>
        </ui-field>
        <div class="grid gap-5 sm:grid-cols-2">
          <ui-field label="Daily rate (USD)" for="car-fee" [error]="err('dailyFee')">
            <input id="car-fee" class="ui-input" type="number" min="0.01" step="0.01" inputmode="decimal" formControlName="dailyFee"
              [attr.aria-invalid]="!!err('dailyFee') || null" />
          </ui-field>
          <ui-field label="Cars in stock" for="car-stock" [error]="err('inventory')" hint="How many of this model can be rented.">
            <input id="car-stock" class="ui-input" type="number" min="0" step="1" inputmode="numeric" formControlName="inventory"
              [attr.aria-invalid]="!!err('inventory') || null" />
          </ui-field>
        </div>
        @if (error(); as e) {
          <ui-error-banner [error]="e" />
        }
      </form>
      <ng-container dialog-actions>
        <button uiButton variant="ghost" type="button" (click)="closed.emit()">Cancel</button>
        <button uiButton type="submit" form="car-form" [loading]="saving()">{{ car() ? 'Save changes' : 'Add car' }}</button>
      </ng-container>
    </ui-dialog>
  `,
})
export class CarFormDialog {
  private readonly api = inject(CarApiService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly open = input(false);
  /** null = create */
  readonly car = input<CarResponseDto | null>(null);
  readonly saved = output<CarResponseDto>();
  readonly closed = output<void>();

  protected readonly types = CAR_TYPES;
  protected readonly labels = CAR_TYPE_LABELS;
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly form = new FormGroup({
    brand: new FormControl('', { nonNullable: true, validators: [notBlank] }),
    model: new FormControl('', { nonNullable: true, validators: [notBlank] }),
    type: new FormControl<CarType | null>(null, { validators: [Validators.required] }),
    dailyFee: new FormControl<number | null>(null, { validators: [Validators.required, Validators.min(0.01)] }),
    inventory: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)],
    }),
  });

  constructor() {
    // Reset the form each time the dialog opens.
    effect(() => {
      if (!this.open()) return;
      const c = this.car();
      this.form.reset({
        brand: c?.brand ?? '',
        model: c?.model ?? '',
        type: c?.type ?? null,
        dailyFee: c ? Number(c.dailyFee) : null,
        inventory: c?.inventory ?? 1,
      });
      this.submitted.set(false);
      this.error.set(null);
      this.saving.set(false);
    });
    for (const c of Object.values(this.form.controls) as AbstractControl[]) {
      c.valueChanges.subscribe(() => {
        clearServerError(c);
        this.error.set(null);
      });
    }
  }

  protected err(name: keyof typeof this.form.controls) {
    const c = this.form.controls[name];
    if (c.errors?.['min'] || c.errors?.['pattern']) {
      if (!(c.touched || this.submitted())) return null;
      return name === 'dailyFee' ? 'Daily rate must be more than $0.' : 'Use a whole number, 0 or more.';
    }
    return errorText(c, this.submitted(), {
      required: {
        brand: 'Enter the brand.',
        model: 'Enter the model.',
        type: 'Choose a body type.',
        dailyFee: 'Enter the daily rate.',
        inventory: 'Enter how many are in stock.',
      }[name],
    });
  }

  protected submit() {
    this.submitted.set(true);
    if (this.saving()) return;
    if (this.form.invalid) return focusFirstInvalid(this.host);

    const v = this.form.getRawValue();
    const full: CarRequestDto = {
      brand: v.brand.trim(),
      model: v.model.trim(),
      type: v.type!,
      dailyFee: Number(v.dailyFee),
      inventory: Number(v.inventory),
    };
    const existing = this.car();
    let request$;
    if (existing) {
      // PATCH only what changed.
      const patch: CarUpdateDto = {};
      if (full.brand !== existing.brand) patch.brand = full.brand;
      if (full.model !== existing.model) patch.model = full.model;
      if (full.type !== existing.type) patch.type = full.type;
      if (full.dailyFee !== Number(existing.dailyFee)) patch.dailyFee = full.dailyFee;
      if (full.inventory !== existing.inventory) patch.inventory = full.inventory;
      if (!Object.keys(patch).length) return this.closed.emit();
      request$ = this.api.update(existing.id, patch);
    } else {
      request$ = this.api.create(full);
    }

    this.saving.set(true);
    request$.subscribe({
      next: (car) => {
        this.saving.set(false);
        this.saved.emit(car);
      },
      error: (e) => {
        this.saving.set(false);
        const err = toApiError(e)!;
        if (err.status === 400 && Object.keys(err.fieldErrors).length) {
          const rest = applyServerErrors(this.form, err);
          if (rest.length) this.error.set({ ...err, message: rest.join(' ') });
          focusFirstInvalid(this.host);
        } else {
          this.error.set(err);
        }
      },
    });
  }
}
