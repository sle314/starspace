/** Throws as a browser's storage does when it refuses (private mode, quota full). */
export const refused = () => {
  throw new DOMException("storage refused", "QuotaExceededError");
};

/** A `localStorage` stand-in for tests, holding `saved`; unwritable, every write is refused. */
export function fakeStorage(saved: Record<string, string>, { writable }: { writable: boolean }) {
  const items = new Map(Object.entries(saved));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: writable ? (key: string, value: string) => void items.set(key, value) : refused,
    removeItem: writable ? (key: string) => void items.delete(key) : refused,
  };
}
