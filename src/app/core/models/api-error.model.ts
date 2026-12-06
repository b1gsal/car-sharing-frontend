/** Normalized error produced by errorInterceptor from the backend's mixed error bodies. */
export interface ApiError {
  status: number;
  message: string;
  /** Field → message map from 400 validation responses */
  fieldErrors: Record<string, string>;
}

export function isApiError(e: unknown): e is ApiError {
  return !!e && typeof e === 'object' && 'status' in e && 'message' in e && 'fieldErrors' in e;
}

/**
 * Normalizes anything thrown by HttpClient / resources into ApiError.
 * Angular resources wrap non-Error values in an Error and keep the original in `.cause`.
 */
export function toApiError(e: unknown): ApiError | null {
  if (e === null || e === undefined) return null;
  if (isApiError(e)) return e;
  if (e instanceof Error && isApiError(e.cause)) return e.cause;
  if (typeof e === 'string') return { status: 0, message: e, fieldErrors: {} };
  return { status: 0, message: 'Something went wrong. Try again in a moment.', fieldErrors: {} };
}
