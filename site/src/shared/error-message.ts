/** What to log of a caught error: its message, not the whole object. */
export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
