/** Only same-origin app paths are allowed as post-login destinations (no open redirects). */
export function safeReturnUrl(value: string | null | undefined, fallback = '/account/rentals'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
  if (value.startsWith('/login') || value.startsWith('/register')) return fallback;
  return value;
}
