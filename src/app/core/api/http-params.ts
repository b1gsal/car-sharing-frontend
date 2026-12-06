import { HttpParams } from '@angular/common/http';
import { PageRequest } from '../models';

/** Builds HttpParams, skipping null/undefined/'' values; arrays become repeated params. */
export function buildParams(
  values: Record<string, string | number | boolean | string[] | null | undefined>,
): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined || value === '') continue;
    if (Array.isArray(value)) value.forEach((v) => (params = params.append(key, v)));
    else params = params.set(key, String(value));
  }
  return params;
}

export function pageParams(p: PageRequest = {}) {
  return { page: p.page, size: p.size, sort: p.sort };
}
