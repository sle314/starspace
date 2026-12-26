import { useCallback, useLayoutEffect, useRef } from "react";

/** A function with one identity for the component's life that always runs the latest
 * `callback`, for handlers handed to memoised children. Call it from events, not render. */
export function useStableCallback<Args extends unknown[], Result>(
  callback: (...args: Args) => Result,
): (...args: Args) => Result {
  const latest = useRef(callback);
  useLayoutEffect(() => {
    latest.current = callback;
  });
  return useCallback((...args: Args) => latest.current(...args), []);
}
