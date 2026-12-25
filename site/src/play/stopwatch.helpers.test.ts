import { describe, expect, it } from "vitest";
import {
  elapsedAt,
  formatElapsed,
  onMark,
  pauseStopwatch,
  resumeStopwatch,
  startStopwatch,
  stopStopwatch,
  withEarlierTime,
} from "@/play/stopwatch.helpers";

describe("stopwatch", () => {
  it("counts from its start, leaving out the time it was paused", () => {
    let watch = startStopwatch(1000);
    expect(elapsedAt(watch, 1000)).toBe(0);
    watch = pauseStopwatch(watch, 3000);
    expect(elapsedAt(watch, 60_000)).toBe(2000);
    watch = resumeStopwatch(watch, 60_000);
    expect(elapsedAt(watch, 61_500)).toBe(3500);
  });

  it("ignores a second pause or resume in a row, and stays stopped once stopped", () => {
    const running = startStopwatch(0);
    expect(resumeStopwatch(running, 500)).toBe(running);
    const paused = pauseStopwatch(running, 1000);
    expect(pauseStopwatch(paused, 9000)).toBe(paused);
    expect(elapsedAt(paused, 9000)).toBe(1000);
    const stopped = stopStopwatch(startStopwatch(0), 4000);
    expect(resumeStopwatch(stopped, 9000)).toBe(stopped);
    expect(elapsedAt(stopped, 9000)).toBe(4000);
  });
});

describe("onMark", () => {
  it("starts on the first mark, paused if the page is hidden", () => {
    expect(onMark(null, 500, true)).toEqual(startStopwatch(500));
    expect(onMark(null, 500, false)).toEqual({ counted: 0, since: null, stopped: false });
  });

  it("resumes a paused watch on a visible page, and leaves a running or stopped one as it is", () => {
    const paused = pauseStopwatch(startStopwatch(0), 3000);
    expect(onMark(paused, 9000, true)).toEqual({ counted: 3000, since: 9000, stopped: false });
    expect(onMark(paused, 9000, false)).toBe(paused);
    const stopped = stopStopwatch(startStopwatch(0), 3000);
    expect(onMark(stopped, 9000, true)).toBe(stopped);
    const running = startStopwatch(0);
    expect(onMark(running, 9000, true)).toBe(running);
  });
});

describe("withEarlierTime", () => {
  it("adds time back to a watch, or starts one with it", () => {
    expect(elapsedAt(withEarlierTime(startStopwatch(1000), 8000, 2000), 2000)).toBe(9000);
    expect(withEarlierTime(null, 8000, 2000)).toEqual({
      counted: 8000,
      since: 2000,
      stopped: false,
    });
  });
});

describe("formatElapsed", () => {
  it("shows minutes and seconds, and hours from an hour on", () => {
    expect(formatElapsed(0)).toBe("0:00");
    expect(formatElapsed(5999)).toBe("0:05");
    expect(formatElapsed(3_599_999)).toBe("59:59");
    expect(formatElapsed(3_725_000)).toBe("1:02:05");
  });
});
