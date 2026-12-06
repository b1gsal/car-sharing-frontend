import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps in-app paths', () => expect(safeReturnUrl('/cars/7?x=1')).toBe('/cars/7?x=1'));
  it('rejects absolute and protocol-relative URLs', () => {
    expect(safeReturnUrl('https://evil.example')).toBe('/account/rentals');
    expect(safeReturnUrl('//evil.example')).toBe('/account/rentals');
    expect(safeReturnUrl('/\\evil.example')).toBe('/account/rentals');
  });
  it('avoids bouncing back to auth pages', () => expect(safeReturnUrl('/login')).toBe('/account/rentals'));
  it('falls back when empty', () => expect(safeReturnUrl(undefined)).toBe('/account/rentals'));
});
