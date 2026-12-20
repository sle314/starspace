/** Time spent solving: what has been counted so far, when the current stretch began (null
 * while paused), and whether it has stopped for good. Times are milliseconds. */
export interface Stopwatch {
  counted: number;
  since: number | null;
  stopped: boolean;
}

export function startStopwatch(now: number): Stopwatch {
  return { counted: 0, since: now, stopped: false };
}

/** The watch once the player makes a mark: started, or resumed after a pause, while the page
 * is visible. Focus is not asked for, as phones may never send it back after a hidden tab;
 * a mark made on a visible page shows the player is there. */
export function onMark(watch: Stopwatch | null, now: number, visible: boolean): Stopwatch {
  if (!watch) return { counted: 0, since: visible ? now : null, stopped: false };
  return visible ? resumeStopwatch(watch, now) : watch;
}

/** The watch with `earlier` milliseconds added back, running from `now` if it had none. */
export function withEarlierTime(watch: Stopwatch | null, earlier: number, now: number): Stopwatch {
  return watch
    ? { ...watch, counted: watch.counted + earlier }
    : { counted: earlier, since: now, stopped: false };
}

export function pauseStopwatch(watch: Stopwatch, now: number): Stopwatch {
  return watch.since === null ? watch : { ...watch, counted: elapsedAt(watch, now), since: null };
}

export function resumeStopwatch(watch: Stopwatch, now: number): Stopwatch {
  return watch.since === null && !watch.stopped ? { ...watch, since: now } : watch;
}

/** Pauses for good: nothing resumes it. */
export function stopStopwatch(watch: Stopwatch, now: number): Stopwatch {
  return { ...pauseStopwatch(watch, now), stopped: true };
}

// A clock read before the stretch began (a tick from before it resumed) adds nothing.
export function elapsedAt(watch: Stopwatch, now: number): number {
  return watch.counted + (watch.since === null ? 0 : Math.max(0, now - watch.since));
}

/** Whole seconds as m:ss, or h:mm:ss from an hour on. */
export function formatElapsed(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
