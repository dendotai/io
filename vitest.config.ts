import { defineConfig } from "vitest/config";
import { unitTests } from "./checks/tests/unit-tests.ts";

// The top-level directories with scripts, from the Layout table in `CLAUDE.md`. `scripts/` holds only shell scripts.
const DIRECTORIES = ["checks", "maintenance", "setup"];

export default defineConfig({
  test: {
    ...unitTests({
      source: [
        ".claude/hooks/*.mjs",
        ...DIRECTORIES.map((directory) => `${directory}/**/*.{mjs,ts}`),
      ],
    }),
    include: DIRECTORIES.map((directory) => `${directory}/**/*.test.mjs`),
  },
});
