import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "../..");
const BIOME = join(ROOT, "node_modules/.bin/biome");

// No two paths may differ only in case: a Mac ignores case, so the second file would overwrite the first.
const PASS = [
  "checks/ci/needs-human.mjs",
  "checks/ci/needs-human.test.mjs",
  "checks/tests/vitest.setup.ts",
  "commitlint.config.mjs",
  ".claude/hooks/block-pr-until-title-passes-commitlint.mjs",
];

const FAIL = [
  "checks/ci/needsHuman.mjs",
  "maintenance/updates/bun_lock.mjs",
  "setup/GithubRepoSettings.ts",
];

// Each path is an empty file in a scratch directory, linted under the repo's `linter` settings, because the rule reads only a file's name, and a real misnamed file would fail `bun run lint`.
function flagged(paths) {
  const { linter } = JSON.parse(readFileSync(join(ROOT, "biome.json"), "utf8"));
  const dir = mkdtempSync(join(tmpdir(), "file-names-"));
  try {
    writeFileSync(join(dir, "biome.json"), JSON.stringify({ linter }));
    for (const path of paths) {
      mkdirSync(join(dir, dirname(path)), { recursive: true });
      writeFileSync(join(dir, path), "");
    }
    const { stdout } = spawnSync(
      BIOME,
      ["lint", "--reporter=json", "--max-diagnostics=none", ...paths],
      { cwd: dir, encoding: "utf8" },
    );
    return JSON.parse(stdout)
      .diagnostics.filter(({ category }) => category === "lint/style/useFilenamingConvention")
      .map(({ location }) => location.path)
      .sort();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("file names", () => {
  test("lint flags each file whose name is not kebab-case", () => {
    expect(flagged([...PASS, ...FAIL])).toEqual([...FAIL].sort());
  });
});
