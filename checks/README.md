# Checks

Where and when each change is checked: before a commit or a push (git hooks), in the root scripts (`lint`), and in CI. Each directory here has its own `README.md`. The Swift checks are in [`maintenance/code-style/`](../maintenance/code-style/README.md), and the scripts and hooks only call them.

## Where each check runs

This table is the one map of every check and the moment it runs. A PR that adds a check or moves one changes its row here; the files in the last column hold the reasons.

A git hook takes a check that runs in seconds, and the PR's CI takes the rest. A push skips the checks that exactly this code already passed ([githooks/README.md](githooks/README.md)).

| Check                                                                                                                   | Git hook     | Claude, before `gh pr create`             | PR into `dev`                 | PR into `main`       | Set in                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------- | ----------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `commitlint`                                                                                                            | `commit-msg` | yes, the PR title                         | yes, the PR title too         | —                    | `.githooks/commit-msg`, `.claude/hooks/block-pr-until-title-passes-commitlint.mjs`, `.github/workflows/commits.yml` |
| Biome (JavaScript, JSON, Markdown)                                                                                      | `pre-commit` | —                                         | yes                           | yes                  | `biome.json`, `.github/workflows/lint.yml`                                                                          |
| Wrapped comments                                                                                                        | `pre-commit` | —                                         | yes                           | yes                  | `checks/lint/wrapped-comments.mjs`, `.github/workflows/lint.yml`                                                    |
| zizmor on the workflow files                                                                                            | `pre-commit` | —                                         | yes                           | yes                  | `package.json` (`lint:workflows`), `.github/workflows/lint.yml`                                                     |
| SwiftLint, SwiftFormat                                                                                                  | `pre-commit` | —                                         | yes                           | yes                  | `.githooks/pre-commit`, `.github/workflows/test.yml`                                                                |
| Tests of the scripts, which run 100% of their code with no unexpected warning (`test:root`), and of `Packages/Priority` | `pre-push`   | —                                         | yes                           | yes                  | `.githooks/pre-push`, `.github/workflows/test.yml`                                                                  |
| Unit tests run no less code than on the base                                                                            | —            | —                                         | yes, a note and `needs-human` | yes, in the log only | `checks/tests/longer-exceptions.mjs`, `.github/workflows/test.yml`                                                  |
| SwiftLint's analyzer rules                                                                                              | —            | yes, when the branch changes a Swift file | yes                           | yes                  | `.claude/hooks/block-pr-until-swift-analyze-passes.sh`, `.github/workflows/test.yml`                                |
| The build                                                                                                               | —            | —                                         | yes                           | yes                  | `.github/workflows/test.yml`                                                                                        |
| The release's dry run                                                                                                   | —            | —                                         | yes                           | yes                  | `.github/workflows/test.yml`                                                                                        |
| The release blockers: an open issue labelled `blocks-release` fails the PR                                              | —            | —                                         | —                             | yes                  | `.github/workflows/release-blockers.yml`                                                                            |

A PR that changes only docs (`*.md`, `docs/`) or `LICENSE`, `.gitignore` and `.editorconfig` gets no run of `test.yml`. No status check is required: a person reads the check list before each merge.

## Commands

- `bun run check`: every check a git hook runs, in one call.
- `bun run test`: `test:root` (the tests in `checks/`, `maintenance/` and `setup/`; fails on code no test runs, [`tests/`](tests/README.md)), then `test:swift` (`Packages/Priority`).
