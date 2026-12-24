import { defineConfig } from "vitest/config";
import base from "./vitest.config";

// The level sweep takes minutes, so it runs only when asked for: `pnpm sweep:levels`.
export default defineConfig({
  ...base,
  test: { ...base.test, include: ["src/**/*.sweep.ts"], testTimeout: 600_000, silent: false },
});
