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
  it("counts from its start", () => {
    const watch = startStopwatch(1000);
    expect(elapsedAt(watch, 1000)).toBe(0);
    expect(elapsedAt(watch, 4500)).toBe(3500);
  });

  it("leaves out the time it was paused", () => {
    let watch = startStopwatch(0);
    watch = pauseStopwatch(watch, 2000);
    expect(elapsedAt(watch, 60_000)).toBe(2000);
    watch = resumeStopwatch(watch, 60_000);
    expect(elapsedAt(watch, 61_500)).toBe(3500);
  });

  it("ignores a second pause or resume in a row", () => {
    const running = startStopwatch(0);
    expect(resumeStopwatch(running, 500)).toBe(running);
    const paused = pauseStopwatch(running, 1000);
    expect(pauseStopwatch(paused, 9000)).toBe(paused);
    expect(elapsedAt(paused, 9000)).toBe(1000);
  });

  it("stays stopped once stopped", () => {
    const stopped = stopStopwatch(startStopwatch(0), 4000);
    expect(resumeStopwatch(stopped, 9000)).toBe(stopped);
    expect(elapsedAt(stopped, 9000)).toBe(4000);
  });

  it("adds nothing for a clock read before the current stretch began", () => {
    expect(elapsedAt({ counted: 4000, since: 10_000, stopped: false }, 9000)).toBe(4000);
  });
});

describe("onMark", () => {
  it("starts on the first mark, paused if the page is hidden", () => {
    expect(onMark(null, 500, true)).toEqual(startStopwatch(500));
    expect(onMark(null, 500, false)).toEqual({ counted: 0, since: null, stopped: false });
  });

  it("resumes a paused watch on a visible page, but not a stopped one", () => {
    const paused = pauseStopwatch(startStopwatch(0), 3000);
    expect(onMark(paused, 9000, true)).toEqual({ counted: 3000, since: 9000, stopped: false });
    expect(onMark(paused, 9000, false)).toBe(paused);
    const stopped = stopStopwatch(startStopwatch(0), 3000);
    expect(onMark(stopped, 9000, true)).toBe(stopped);
  });

  it("leaves a running watch running", () => {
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
  it("shows minutes and seconds under an hour", () => {
    expect(formatElapsed(0)).toBe("0:00");
    expect(formatElapsed(5999)).toBe("0:05");
    expect(formatElapsed(272_000)).toBe("4:32");
    expect(formatElapsed(3_599_999)).toBe("59:59");
  });

  it("adds hours from an hour on", () => {
    expect(formatElapsed(3_600_000)).toBe("1:00:00");
    expect(formatElapsed(3_725_000)).toBe("1:02:05");
  });
});
