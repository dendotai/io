## Conventions

Every commit message takes a conventional prefix (`feat:`, `fix:`, `chore:`, …). The prefixes set the release version when `dev` merges into `main`. The release flow is in `RELEASING.md`, the docs read before a release PR is marked ready included.

Feature branches open PRs into `dev`, which squash; `dev` merges into `main` for a release.

A value copied from the Sound menu comes from `docs/sound-menu.md` (ADR 0002); a code constant that holds one names its element there.

A comparison of a Debug build's icon with the Sound icon first hides the Debug mark with `defaults write ai.den.io hideDebugMark -bool true`; `defaults delete ai.den.io hideDebugMark` shows it again.

A check that opens the panel, picks, or hides a device in a Debug build uses the `defaults` keys in `io/Debug/DebugActions.swift`, because on macOS 27 the menu bar icon has no window and no Accessibility element while the panel is closed.

A gap a change would leave goes to the user as a question: fix it now, open an issue, or accept it. For a gap only a rare case reaches, the question recommends accept, because a fix adds code to maintain for a case almost no one reaches. Only an accepted one goes into `docs/limitations.md`, with the reason why it is accepted.

## Layout

A directory holds all the files of one subject, whatever their kind (scripts, tests, data), with its doc as the directory's `README.md`. A file a tool reads at a fixed path (`renovate.json`, `.github/workflows/`) stays there, and the subject's `README.md` links to it.

A file often fits more than one directory. One that exists stays where it is, because a move breaks each path that names it, and a move is proposed to the owner with what it gains.

| Path               | What it is                                                                   |
| ------------------ | ---------------------------------------------------------------------------- |
| `io/`, `Packages/` | the app and its Swift packages                                               |
| `scripts/`         | the app's build, for a pull request and for a release                        |
| `checks/`          | where and when each change is checked: `githooks/`, `lint/`, `ci/`, `tests/` |
| `maintenance/`     | keeps the project current: `code-style/`, `tools/`, `updates/`               |
| `setup/`           | sets the GitHub repository up once                                           |

A new top-level directory with JavaScript adds itself to `DIRECTORIES` in the root `vitest.config.ts`, or its tests never run.

## Code layout

These rules decide how code is grouped into modules and what guards a module's inside; implementation and review judge code by them, so their judgements match. The reasons are in [ADR 0004](docs/adr/0004-code-layout-and-file-names.md).

- A module that fits in one file stays a file; what it does not export is its inside.
- A JavaScript or TypeScript module that spans several files is a directory whose `index.ts` is its interface. Outside the directory, a file imports only the directory, never a file inside it.
- A directory with no `index.ts` only groups files, and its files are imported one by one: `checks/tests/`, `maintenance/updates/`.
- An import cycle is fixed at its misplaced edge, in this order: a function that sits in the wrong module moves to the module whose job it does; otherwise the caller that imports both passes it into the lower-level module; otherwise the module splits along its two concerns.
- A test outside a module imports only its `index.ts`; a test of an inner part lives in the module's directory. A test that a test at the interface already covers is deleted.
- An export added to an `index.ts` only so a test can reach it is a fault: the test moves into the directory.
- A Swift module that spans several files is its own SwiftPM target, as `Packages/Priority` is; a directory under `io/` only groups files.

Lint fails on an import cycle, and on an import past the `index.ts` of a directory that `biome.json` names. A new directory with an `index.ts` gets its name there in the same change (`checks/lint/README.md`, "Imports").

## File names

A JavaScript or TypeScript file is kebab-case, `needs-human.mjs`, and its test is `needs-human.test.mjs`; lint fails on another form. A Swift file is PascalCase, `StatusItemController.swift`, which lint does not check.

A rename that changes only capitals is a `git mv`, because a Mac does not see it as a change.

## Comments

A comment earns its place by adding something the code can't say itself: a reason, a constraint, a deliberate divergence. One that restates the code, or a reason already plain from the code, is left out.

## Line breaks

In a file in this repo, write each paragraph, list item, and comment point on one line; the editor soft-wraps, and no tool in this repo wraps text. Line breaks go between paragraphs, list items, table rows, code blocks, separate comment points, and directive lines (`biome-ignore`, `swiftlint:disable`, `@ts-expect-error`, JSDoc `@` tags). For comments in JavaScript and TypeScript, lint fails on a wrapped point and `bun run format` joins it (`checks/lint/README.md`, "Wrapped comments"). Nothing checks Swift comments or Markdown.

## Tests

Unit tests of the scripts run 100% of the code: every line, function and branch. `bun run test` fails on a line no test runs, and `checks/tests/README.md` says what to do then. A test states a behaviour someone relies on, because a test that only runs the code hides that nothing checks it.

Fixture people are `Ada` / `ada@example.com`: reuse that identity wherever a test needs a named user.

A test run uses parallelism: first where it costs nothing (a flag, a config option), then through changes in order of increasing cost.

## Commands

Document every `package.json` script in the nearest README: one line on what it does.

A program a `package.json` script runs is a devDependency of the project or a tool in `tools.toml`, never a global install, because a global one runs whatever version the machine has.

A script stays only where no agent is there to run its step: a CI job, a scheduled workflow, a git hook, a Claude Code hook, or a `package.json` lifecycle script starts it. A step an agent runs in a chat is a line in the nearest README, run with commands that already exist.

## Git hooks

In a fresh clone, run `bun install` before the first commit, because the `prepare` script turns the hooks in `.githooks/` on at install, and a commit before it is checked only in CI.

Never pass `--no-verify`: fix what the hook reports. A hook runs only a check that takes seconds, because it stops every commit or push for that long. A new fast check goes into the `githook:*` script of the hook it fits in `package.json`. How the hooks work, and the Claude Code hooks that check a PR title and the Swift code before a `gh pr create`, are in `checks/githooks/README.md`, and which check runs when is in `checks/README.md`.

## Version pins

A change that adds, moves, renames or reshapes a line a `customManagers` rule in `renovate.json` reads updates `renovate.json` and `maintenance/updates/renovate-pins.json` in the same commit, because Renovate skips a version pin it cannot find and reports no error. `maintenance/updates/check-renovate.test.mjs` fails when the two disagree, and the `dependency-submission` workflow, on each push to `dev`, opens a `needs-human` issue when Renovate missed one. What counts as a version pin, and the ones with no update rule, are in `maintenance/updates/README.md`.

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues (`gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

See `docs/agents/triage-labels.md`.

### Domain docs

Single context: `GLOSSARY.md` at the root, ADRs in `docs/adr/`. See `docs/agents/domain.md`.
