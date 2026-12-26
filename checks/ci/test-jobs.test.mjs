import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";

const ROOT = join(import.meta.dirname, "../..");
const readPackage = (dir) => JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
const ROOT_PACKAGE = readPackage(ROOT);

// Every workspace glob in the root `package.json` is `<folder>/*`; a project of one package has none.
const WORKSPACES = (ROOT_PACKAGE.workspaces ?? [])
  .map((glob) => join(ROOT, glob.replace(/\/\*$/, "")))
  .filter(existsSync)
  .flatMap((parent) => readdirSync(parent).map((name) => join(parent, name)))
  .filter((dir) => existsSync(join(dir, "package.json")))
  .map((dir) => ({ folder: basename(dir), ...readPackage(dir) }));

const WORKFLOWS = join(ROOT, ".github/workflows");
const workflow = (file) => parse(readFileSync(join(WORKFLOWS, file), "utf8"));
const words = (command) => command.split(/\s+/).map((word) => word.replace(/['"]/g, ""));
// One line per command, as `<folder of the step's working-directory>: <command>`; a step at the root has no folder. A `run: |` step holds one command per line.
const commands = (job) =>
  (job?.steps ?? []).flatMap((step) =>
    (step.run ?? "")
      .split("\n")
      .map((line) => words(line.trim()).join(" "))
      .filter(Boolean)
      .map((command) => `${basename(step["working-directory"] ?? "")}: ${command}`),
  );
// The folder and the script of a line that is `bun run <script>` and nothing more.
const bunRun = (line) => line.match(/^(\S*): bun run ([^\s-]\S*)$/)?.slice(1) ?? [];

const JOBS = workflow("test.yml").jobs;

describe("test jobs", () => {
  // `bun run test` runs a new workspace's tests at once, but CI runs them only from a job of their own, so a workspace without one has tests that never run in CI. The job runs it in the workspace's folder; `.github/workflows/test.yml` has the reason.
  for (const workspace of WORKSPACES.filter((workspace) => workspace.scripts?.test)) {
    test(`\`${workspace.folder}\` runs the tests of ${workspace.name}`, () => {
      expect(commands(JOBS[workspace.folder])).toContain(`${workspace.folder}: bun run test`);
    });
  }

  test("`root` runs the tests of the root folders", () => {
    expect(commands(JOBS.root)).toContain(": bun run test:root");
  });

  test("each `bun run` step names a script that exists, and a test step is in the job named after it", () => {
    const wrong = [];
    for (const [name, job] of Object.entries(JOBS)) {
      for (const line of commands(job)) {
        const [folder, script] = bunRun(line);
        if (!script) continue;
        const scripts = folder
          ? WORKSPACES.find((workspace) => workspace.folder === folder)?.scripts
          : ROOT_PACKAGE.scripts;
        const owner = script === "test:root" ? "root" : script === "test" ? folder : name;
        if (!scripts?.[script] || owner !== name) wrong.push(`${name}: ${line}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe("e2e jobs", () => {
  // With no `e2e.yml`, a workspace that has a suite still fails the test below.
  const e2eCommands = existsSync(join(WORKFLOWS, "e2e.yml"))
    ? Object.values(workflow("e2e.yml").jobs).flatMap(commands)
    : [];

  // No job runs the root `e2e` script, so an e2e suite with no job of its own never runs in CI. A suite is an `e2e` script that does more than call other `e2e` scripts.
  for (const workspace of WORKSPACES) {
    const suites = Object.entries(workspace.scripts ?? {}).filter(
      ([script, command]) =>
        /^e2e(:|$)/.test(script) &&
        !command.split("&&").every((part) => /^bun run e2e\S*$/.test(part.trim())),
    );
    for (const [script] of suites) {
      // A step may add arguments after the script, as `web-browser-chromium` adds `--pass-with-no-tests` on a promotion run.
      test(`a job runs \`${script}\` of ${workspace.name}`, () => {
        const run = `${workspace.folder}: bun run ${script}`;
        expect(
          e2eCommands.filter((line) => line === run || line.startsWith(`${run} `)),
        ).not.toEqual([]);
      });
    }
  }

  test("each `bun run` step names a script of the workspace it runs in", () => {
    const wrong = e2eCommands.filter((line) => {
      const [folder, script] = bunRun(line);
      const workspace = WORKSPACES.find((candidate) => candidate.folder === folder);
      return script && !workspace?.scripts?.[script];
    });
    expect(wrong).toEqual([]);
  });
});

// A job with no limit runs for GitHub's six hours when a step hangs.
describe("time limits", () => {
  for (const file of readdirSync(WORKFLOWS)) {
    for (const [name, job] of Object.entries(workflow(file).jobs)) {
      test(`\`${name}\` in ${file} has \`timeout-minutes\``, () => {
        expect(job["timeout-minutes"]).toBeTypeOf("number");
      });
    }
  }
});

// A path filter belongs to a whole workflow. `commitlint` reads a PR's commits, not its files, and `lint` checks the format of Markdown too, so the workflow of each has no filter and a PR that changes only docs still gets both checks. `release-blockers` holds back a release of docs alone too.
for (const job of ["commitlint", "lint", "release-blockers"]) {
  test(`the workflow of \`${job}\` has no path filter`, () => {
    const triggers = readdirSync(WORKFLOWS)
      .map(workflow)
      .filter(({ jobs }) => jobs[job])
      .flatMap(({ on }) => Object.values(on));
    expect(triggers).not.toHaveLength(0);
    const filters = triggers.flatMap((trigger) =>
      Object.keys(trigger ?? {}).filter((key) => key.startsWith("paths")),
    );
    expect(filters).toEqual([]);
  });
}

// A deployment is named in full by whoever runs it, so `deploy` never runs `deploy:dev`.
const RUN_BY_NAME = ["deploy"];
// WebKit runs only in its own CI job, on a PR into main, so `e2e:browser` runs Chromium alone.
const RUN_ONLY_IN_CI = ["e2e:browser:webkit"];
// A person runs these and waits at the screen, so no parent script may reach them.
const INTERACTIVE = /:(ui|watch|debug)$/;

describe("script trees", () => {
  for (const { name, scripts = {} } of [ROOT_PACKAGE, ...WORKSPACES]) {
    const checked = Object.keys(scripts).filter(
      (script) =>
        !RUN_BY_NAME.includes(script.split(":")[0]) &&
        !RUN_ONLY_IN_CI.includes(script) &&
        !INTERACTIVE.test(script),
    );
    const parentOf = (script) => {
      const parent = script.slice(0, Math.max(script.lastIndexOf(":"), 0));
      return !parent || scripts[parent] ? parent : parentOf(parent);
    };

    // A glob (`'e2e:*'`) matches across colons, so it also runs each parent below it, and their leaves run more than once. A parent names each child.
    test(`${name}: no script runs a script glob`, () => {
      const globs = Object.entries(scripts).filter(([, command]) =>
        words(command).some((word) => word.endsWith(":*")),
      );
      expect(globs).toEqual([]);
    });

    for (const child of checked.filter((script) => parentOf(script))) {
      const parent = parentOf(child);

      test(`${name}: \`${parent}\` reaches \`${child}\``, () => {
        expect(words(scripts[parent])).toContain(child);
      });
    }
  }
});
