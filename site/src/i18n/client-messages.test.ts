import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CLIENT_NAMESPACES } from "@/i18n";

const source = fileURLToPath(new URL("..", import.meta.url));

const clientFiles = readdirSync(source, { recursive: true, encoding: "utf8" })
  .filter((path) => path.endsWith(".tsx"))
  .map((path) => readFileSync(join(source, path), "utf8"))
  .filter((code) => /^\s*["']use client["']/.test(code));

// A call without a namespace reads them all, so it reports "" and fails.
const namespacesRead = clientFiles.flatMap((code) =>
  [...code.matchAll(/useTranslations\(\s*(?:["'`]([^"'`.]*))?/g)].map((match) => match[1] ?? ""),
);

describe("client messages", () => {
  it("send every namespace a client component reads", () => {
    expect(namespacesRead.length).toBeGreaterThan(0);
    const sent = new Set<string>(CLIENT_NAMESPACES);
    const missing = namespacesRead.filter((namespace) => !sent.has(namespace));
    expect(missing).toEqual([]);
  });

  it("never import all the messages, which would send every namespace", () => {
    const importingAll = clientFiles.filter((code) =>
      /messages\/en\.json["']|@\/i18n\/messages["']/.test(code),
    );
    expect(importingAll).toEqual([]);
  });
});
