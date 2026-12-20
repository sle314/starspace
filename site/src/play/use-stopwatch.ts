import { useEffect, useState } from "react";
import {
  elapsedAt,
  onMark,
  pauseStopwatch,
  resumeStopwatch,
  type Stopwatch,
  stopStopwatch,
  withEarlierTime,
} from "@/play/stopwatch.helpers";

const TICK = 1000;

/** Time spent solving, counted only while the page is shown and has the focus. */
export function useStopwatch() {
  const [watch, setWatch] = useState<Stopwatch | null>(null);
  const [now, setNow] = useState(0);
  const running = watch !== null && watch.since !== null;

  useEffect(() => {
    const pause = () => setWatch((current) => current && pauseStopwatch(current, Date.now()));
    const resume = () => setWatch((current) => current && resumeStopwatch(current, Date.now()));
    const onVisibility = () => {
      if (document.visibilityState === "hidden") pause();
      else if (document.hasFocus()) resume();
    };
    const onFocus = () => {
      if (document.visibilityState === "visible") resume();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", pause);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", pause);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), TICK);
    return () => window.clearInterval(timer);
  }, [running]);

  return {
    elapsed: watch ? elapsedAt(watch, now) : 0,
    /** Starts counting at the first mark, or resumes it at a later one. */
    mark: () =>
      setWatch((current) => onMark(current, Date.now(), document.visibilityState === "visible")),
    /** Stops for good, when the puzzle is solved. */
    stop: () => setWatch((current) => current && stopStopwatch(current, Date.now())),
    /** Back to zero; returns the time counted so far, to give back if the reset is undone. */
    setAside: () => {
      const counted = watch ? elapsedAt(watch, Date.now()) : 0;
      setWatch(null);
      return counted;
    },
    giveBack: (earlier: number) =>
      setWatch((current) => withEarlierTime(current, earlier, Date.now())),
  };
}
