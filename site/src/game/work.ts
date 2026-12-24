/** Work a search has done, in steps, for budgeting. A search that would pass `limit` stops,
 * leaving `ranOut` set, so `steps` never ends up over it. */
export interface Work {
  steps: number;
  limit?: number;
  ranOut?: boolean;
}

/** Charges `steps` to `work`; false, charging nothing, when that would pass its limit. */
export function spend(work: Work, steps: number): boolean {
  if (work.steps + steps > (work.limit ?? Number.POSITIVE_INFINITY)) {
    work.ranOut = true;
    return false;
  }
  work.steps += steps;
  return true;
}
