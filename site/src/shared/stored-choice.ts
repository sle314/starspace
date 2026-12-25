/** A choice kept in `localStorage`; with `clearOnFallback`, saving `fallback` removes it. */
export function storedChoice<T extends string>({
  key,
  choices,
  fallback,
  clearOnFallback = false,
}: {
  key: string;
  choices: readonly T[];
  fallback: T;
  clearOnFallback?: boolean;
}) {
  // A choice storage refused to save (private mode, quota full) lasts for this page only, and
  // wins over whatever storage still holds.
  let unstored: T | null = null;
  return {
    read(): T {
      if (unstored) return unstored;
      try {
        const stored = localStorage.getItem(key);
        return choices.find((choice) => choice === stored) ?? fallback;
      } catch {
        return fallback;
      }
    },
    save(choice: T): void {
      try {
        if (clearOnFallback && choice === fallback) localStorage.removeItem(key);
        else localStorage.setItem(key, choice);
        unstored = null;
      } catch {
        unstored = choice;
      }
    },
  };
}
