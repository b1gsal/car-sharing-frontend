import { HttpEventType } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, filter, map, of, switchMap, tap } from 'rxjs';
import { CarApiService } from '../../core/api/car-api.service';
import { ApiError, CAR_TYPES, CarRequestDto, CarResponseDto, CarType, CarUpdateDto, toApiError } from '../../core/models';
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '../../shared/car/car-image';
import { CarVisual } from '../../shared/car/car-visual';
import { applyServerErrors, clearServerError, errorText, focusFirstInvalid, notBlank } from '../../shared/forms/form-errors';
import { CAR_TYPE_LABELS } from '../../shared/pipes/car-type.pipe';
import { Button, Dialog, ErrorBanner, Field } from '../../shared/ui';

type Phase = 'idle' | 'saving' | 'uploading';

/**
 * Create (car = null) or edit a car, including its image. Image changes are staged and applied
 * when the dialog is saved: car first (a new car needs an id), then the upload or removal.
 */
@Component({
  selector: 'app-car-form-dialog',
  imports: [ReactiveFormsModule, Button, Dialog, ErrorBanner, Field, CarVisual],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-dialog [title]="target() ? 'Edit ' + target()!.brand + ' ' + target()!.model : 'Add a car'" [open]="open()" (openChange)="!$event && close()">
      <form id="car-form" [formGroup]="form" (ngSubmit)="submit()" novalidate class="space-y-5 pt-2 text-chalk">
        <!-- Image -->
        <div>
          <p class="mb-2 text-sm font-medium text-chalk/90" id="car-image-label">Image</p>
          <input
            #fileInput
            id="car-image-input"
            type="file"
            class="sr-only"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            aria-labelledby="car-image-label"
            [attr.aria-describedby]="imageError() ? 'car-image-error' : 'car-image-hint'"
            (change)="onFileChosen($any($event.target).files); fileInput.value = ''"
          />
          <div
            class="relative overflow-hidden rounded-media border border-dashed transition-colors duration-200"
            [class]="dragOver() ? 'border-signal bg-signal/[0.06]' : imageError() ? 'border-stop/60' : 'border-line-strong'"
            (dragenter)="onDrag($event, true)"
            (dragover)="onDrag($event, true)"
            (dragleave)="onDrag($event, false)"
            (drop)="onDrop($event)"
          >
            @if (shownImage(); as img) {
              <ui-car-visual class="aspect-[16/10]" [car]="visualCar()" [previewSrc]="img.preview" [eager]="true" />
              @if (phase() === 'uploading') {
                <div class="absolute inset-x-0 bottom-0 bg-asphalt/80 px-4 py-3 backdrop-blur" role="status">
                  <div class="flex justify-between text-xs text-fog">
                    <span>Uploading</span><span class="tabular-nums">{{ progress() }}%</span>
                  </div>
                  <div class="mt-2 h-1 overflow-hidden rounded-full bg-steel">
                    <div class="h-full bg-signal transition-[width] duration-200" [style.width.%]="progress()"></div>
                  </div>
                </div>
              }
            } @else {
              <label
                for="car-image-input"
                class="flex aspect-[16/10] cursor-pointer flex-col items-center justify-center gap-2 px-6 text-center"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="text-fog" aria-hidden="true">
                  <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
                </svg>
                <span class="font-semibold">Drop an image here</span>
                <span class="text-sm text-fog">or <span class="ui-link">choose a file</span></span>
              </label>
            }
          </div>
          @if (imageError(); as e) {
            <p id="car-image-error" class="mt-2 text-sm text-stop" role="alert">{{ e }}</p>
          } @else {
            <p id="car-image-hint" class="mt-2 text-sm text-fog">
              JPEG, PNG or WebP, up to 5 MB. Transparent PNG gives the best studio look.
            </p>
          }
          @if (shownImage() && phase() !== 'uploading') {
            <div class="mt-3 flex gap-2">
              <button uiButton variant="secondary" size="sm" type="button" (click)="fileInput.click()">Replace</button>
              <button uiButton variant="ghost" size="sm" type="button" class="text-stop hover:!bg-stop/10" (click)="removeImage()">Remove</button>
            </div>
          } @else if (imageRemoved()) {
            <p class="mt-3 text-sm text-fog">
              The image will be removed when you save.
              <button type="button" class="ui-link ml-1" (click)="imageRemoved.set(false)">Undo</button>
            </p>
          }
        </div>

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
        <button uiButton variant="ghost" type="button" (click)="close()">Cancel</button>
        <button uiButton type="submit" form="car-form" [loading]="phase() !== 'idle'">
          @switch (phase()) {
            @case ('saving') { Saving… }
            @case ('uploading') { Uploading image… }
            @default { {{ target() ? 'Save changes' : 'Add car' }} }
          }
        </button>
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
  protected readonly phase = signal<Phase>('idle');
  protected readonly progress = signal(0);
  protected readonly error = signal<ApiError | null>(null);

  /** Set when a new car was created but its image upload failed, so retries update that car. */
  private readonly created = signal<CarResponseDto | null>(null);
  protected readonly target = computed(() => this.created() ?? this.car());

  // Staged image changes
  protected readonly stagedFile = signal<File | null>(null);
  protected readonly previewUrl = signal<string | null>(null);
  protected readonly imageRemoved = signal(false);
  protected readonly imageError = signal<string | null>(null);
  protected readonly dragOver = signal(false);

  protected readonly form = new FormGroup({
    brand: new FormControl('', { nonNullable: true, validators: [notBlank] }),
    model: new FormControl('', { nonNullable: true, validators: [notBlank] }),
    type: new FormControl<CarType | null>(null, { validators: [Validators.required] }),
    dailyFee: new FormControl<number | null>(null, { validators: [Validators.required, Validators.min(0.01)] }),
    inventory: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)],
    }),
  });
  private readonly formType = signal<CarType | null>(null);

  /** What the image zone shows: a staged preview, the current image, or nothing. */
  protected readonly shownImage = computed(() => {
    if (this.previewUrl()) return { preview: this.previewUrl() };
    if (!this.imageRemoved() && this.target()?.imageUrl) return { preview: null };
    return null;
  });
  protected readonly visualCar = computed(() => ({
    brand: this.form.controls.brand.value || 'New',
    model: this.form.controls.model.value || 'car',
    type: this.formType() ?? this.target()?.type ?? 'SEDAN',
    imageUrl: this.imageRemoved() ? null : (this.target()?.imageUrl ?? null),
  }));

  constructor() {
    // Reset everything each time the dialog opens.
    // Only open() and car() are dependencies. The reset reads other signals (previewUrl in
    // clearStaged); tracking them would re-run the reset and discard a freshly staged image.
    effect(() => {
      if (!this.open()) return;
      const c = this.car();
      untracked(() => this.reset(c));
    });
    for (const c of Object.values(this.form.controls) as AbstractControl[]) {
      c.valueChanges.subscribe(() => {
        clearServerError(c);
        this.error.set(null);
      });
    }
    this.form.controls.type.valueChanges.subscribe((t) => this.formType.set(t));
    inject(DestroyRef).onDestroy(() => this.clearStaged());
  }

  private reset(c: CarResponseDto | null) {
    this.form.reset({
      brand: c?.brand ?? '',
      model: c?.model ?? '',
      type: c?.type ?? null,
      dailyFee: c ? Number(c.dailyFee) : null,
      inventory: c?.inventory ?? 1,
    });
    this.created.set(null);
    this.submitted.set(false);
    this.error.set(null);
    this.phase.set('idle');
    this.clearStaged();
    this.imageRemoved.set(false);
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

  // ----- image staging -----

  protected onDrag(e: DragEvent, over: boolean) {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    this.dragOver.set(over);
  }

  protected onDrop(e: DragEvent) {
    e.preventDefault();
    this.dragOver.set(false);
    this.onFileChosen(e.dataTransfer?.files ?? null);
  }

  protected onFileChosen(files: FileList | null) {
    const file = files?.[0];
    if (!file || this.phase() !== 'idle') return;
    // Quick checks for instant feedback; the server checks the actual file content.
    if (file.type && !(IMAGE_TYPES as readonly string[]).includes(file.type)) {
      this.imageError.set('Only JPEG, PNG and WebP images are supported.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      this.imageError.set('Images can be at most 5 MB.');
      return;
    }
    this.clearStaged();
    this.stagedFile.set(file);
    this.previewUrl.set(URL.createObjectURL(file));
    this.imageRemoved.set(false);
  }

  protected removeImage() {
    const hadStored = !!this.target()?.imageUrl;
    this.clearStaged();
    this.imageRemoved.set(hadStored);
  }

  private clearStaged() {
    const url = this.previewUrl();
    if (url) URL.revokeObjectURL(url);
    this.previewUrl.set(null);
    this.stagedFile.set(null);
    this.imageError.set(null);
  }

  // ----- save -----

  protected close() {
    this.clearStaged();
    this.closed.emit();
  }

  protected submit() {
    this.submitted.set(true);
    if (this.phase() !== 'idle') return;
    if (this.form.invalid) return focusFirstInvalid(this.host);

    const v = this.form.getRawValue();
    const full: CarRequestDto = {
      brand: v.brand.trim(),
      model: v.model.trim(),
      type: v.type!,
      dailyFee: Number(v.dailyFee),
      inventory: Number(v.inventory),
    };
    const existing = this.target();
    let saveCar$: Observable<CarResponseDto>;
    if (existing) {
      const patch: CarUpdateDto = {};
      if (full.brand !== existing.brand) patch.brand = full.brand;
      if (full.model !== existing.model) patch.model = full.model;
      if (full.type !== existing.type) patch.type = full.type;
      if (full.dailyFee !== Number(existing.dailyFee)) patch.dailyFee = full.dailyFee;
      if (full.inventory !== existing.inventory) patch.inventory = full.inventory;
      saveCar$ = Object.keys(patch).length ? this.api.update(existing.id, patch) : of(existing);
    } else {
      saveCar$ = this.api.create(full);
    }

    const file = this.stagedFile();
    const remove = this.imageRemoved() && !!existing?.imageUrl;
    if (existing && !file && !remove && this.isUnchanged(full, existing)) {
      return this.close();
    }

    this.phase.set('saving');
    this.error.set(null);
    this.imageError.set(null);
    let carSaved: CarResponseDto | null = null;

    saveCar$
      .pipe(
        tap((car) => {
          carSaved = car;
          if (!existing) this.created.set(car);
        }),
        switchMap((car) => {
          if (file) {
            this.phase.set('uploading');
            this.progress.set(0);
            return this.api.uploadImage(car.id, file).pipe(
              tap((e) => {
                if (e.type === HttpEventType.UploadProgress && e.total) {
                  this.progress.set(Math.round((e.loaded / e.total) * 100));
                }
              }),
              filter((e) => e.type === HttpEventType.Response),
              map((e) => e.body!),
            );
          }
          return remove ? this.api.deleteImage(car.id) : of(car);
        }),
      )
      .subscribe({
        next: (car) => {
          this.phase.set('idle');
          this.clearStaged();
          this.imageRemoved.set(false);
          this.saved.emit(car);
        },
        error: (e) => {
          this.phase.set('idle');
          const err = toApiError(e)!;
          if (carSaved) {
            // The car is saved; only the image step failed. Keep the staged file for a retry.
            this.imageError.set(imageMessage(err));
          } else if (err.status === 400 && Object.keys(err.fieldErrors).length) {
            const rest = applyServerErrors(this.form, err);
            if (rest.length) this.error.set({ ...err, message: rest.join(' ') });
            focusFirstInvalid(this.host);
          } else {
            this.error.set(err);
          }
        },
      });
  }

  private isUnchanged(full: CarRequestDto, c: CarResponseDto) {
    return (
      full.brand === c.brand &&
      full.model === c.model &&
      full.type === c.type &&
      full.dailyFee === Number(c.dailyFee) &&
      full.inventory === c.inventory
    );
  }
}

function imageMessage(err: ApiError): string {
  if (err.status === 413) return err.message || 'Images can be at most 5 MB.';
  if (err.status === 415) return err.message || 'Only JPEG, PNG and WebP images are supported.';
  return `The car is saved, but the image didn’t upload: ${err.message}`;
}
