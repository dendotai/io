# CI

The workflows in [`.github/workflows/`](../../.github/workflows) run the checks in CI; the directory stays where GitHub reads it.

`test-jobs.test.mjs` fails when a `bun run` step names a script that does not exist, when the root tests have no job, when a job has no time limit, when a parent script leaves out one of its children, or when the workflow of `commitlint` or `lint` has a path filter.

Every job runs on GitHub's machines: `xcode-27` for the Swift jobs and `ubuntu-26.04` for the rest. A job that needs Node.js and Bun sets them up through [`.github/actions/setup`](../../.github/actions/setup/action.yml), which reads `.node-version` and `packageManager`. `release.yml` keeps its own steps, because no PR runs the action on macOS. `renovate.yml` and `dependency-submission.yml` keep theirs, because they pin the Node.js that Renovate accepts.
