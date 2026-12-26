import type { Messages } from "./messages";

export const locale = "en";

/** The namespaces client components read: only these are sent to the browser. */
export const CLIENT_NAMESPACES = [
  "error",
  "menu",
  "board",
  "learn",
  "theme",
] as const satisfies readonly (keyof Messages)[];

type ClientNamespace = (typeof CLIENT_NAMESPACES)[number];

export function clientMessages(all: Messages): Pick<Messages, ClientNamespace> {
  // Object.fromEntries can't keep each key paired with its own type.
  return Object.fromEntries(
    CLIENT_NAMESPACES.map((namespace) => [namespace, all[namespace]]),
  ) as Pick<Messages, ClientNamespace>;
}

/** Any translator that knows the given messages, so code that formats text never depends on
 * next-intl. */
export type Translate<Key extends string> = (
  key: Key,
  values?: Record<string, string | number>,
) => string;
