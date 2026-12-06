import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ApiError } from '../../core/models';

/** Mirrors the backend's @NotBlank: whitespace-only is empty. */
export const notBlank: ValidatorFn = (c) =>
  typeof c.value === 'string' && c.value.trim().length > 0 ? null : { required: true };

/** Mirrors @FieldMatch(first, second) on the request DTO; the error lands on `second`. */
export function fieldsMatch(first: string, second: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(first);
    const b = group.get(second);
    if (!a || !b) return null;
    const mismatch = a.value !== b.value && !!b.value;
    const errors = { ...(b.errors ?? {}) };
    if (mismatch) errors['mismatch'] = true;
    else delete errors['mismatch'];
    b.setErrors(Object.keys(errors).length ? errors : null);
    return null;
  };
}

/** Human message for the first error on a control; shown after touch or submit. */
export function errorText(
  control: AbstractControl | null,
  submitted: boolean,
  labels: Record<string, string> = {},
): string | null {
  if (!control || !control.errors || !(control.touched || submitted)) return null;
  const e = control.errors;
  if (e['server']) return e['server'];
  if (e['required']) return labels['required'] ?? 'This field is required.';
  if (e['email']) return 'Enter a valid email address, like name@example.com.';
  if (e['mismatch']) return 'Passwords don’t match.';
  return labels['invalid'] ?? 'Check this field.';
}

/**
 * Applies a 400 validation map ({ field: message }) to form controls.
 * Class-level errors (e.g. @FieldMatch) arrive keyed by the DTO name; `globalTarget` decides where they show.
 * Returns messages that matched no control.
 */
export function applyServerErrors(form: FormGroup, error: ApiError, globalTarget?: string): string[] {
  const unmatched: string[] = [];
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    const control = form.get(key) ?? (globalTarget && key.endsWith('Dto') ? form.get(globalTarget) : null);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), server: message });
      control.markAsTouched();
    } else {
      unmatched.push(message);
    }
  }
  return unmatched;
}

/** Server errors go stale once the user edits the field. */
export function clearServerError(control: AbstractControl | null) {
  if (!control?.errors?.['server']) return;
  const { server: _server, ...rest } = control.errors;
  control.setErrors(Object.keys(rest).length ? rest : null);
}

/** After a failed submit, move focus to the first field marked invalid (runs after render). */
export function focusFirstInvalid(host: HTMLElement) {
  setTimeout(() => host.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}
