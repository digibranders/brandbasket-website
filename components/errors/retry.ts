/** How long "Try again" shows the basket catching the page before it retries. */
export const CATCH_MS = 600;

/** Retries after the catch has played, or at once for reduced motion. */
export function retryAfterCatch(retry: () => void, setCatching: (catching: boolean) => void, still: boolean): void {
  if (still) {
    retry();
    return;
  }
  setCatching(true);
  setTimeout(() => {
    // Cleared before retrying: a retry that fails again keeps this screen, and its button must work.
    setCatching(false);
    retry();
  }, CATCH_MS);
}
