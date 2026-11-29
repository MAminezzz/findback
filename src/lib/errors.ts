export function toFriendlyError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (import.meta.env.DEV && err) {
    console.error(err);
  }
  return fallback;
}
