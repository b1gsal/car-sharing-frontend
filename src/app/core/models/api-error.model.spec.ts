import { toApiError } from './api-error.model';

describe('toApiError', () => {
  const api = { status: 400, message: 'You already have an active rental', fieldErrors: {} };

  it('passes ApiError through', () => expect(toApiError(api)).toBe(api));

  it('unwraps resource errors that carry the ApiError as cause', () =>
    expect(toApiError(new Error('wrapped', { cause: api }))).toBe(api));

  it('wraps plain strings', () => expect(toApiError('Nope')?.message).toBe('Nope'));

  it('returns null for no error', () => expect(toApiError(undefined)).toBeNull());
});
