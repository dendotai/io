# Setup

What is set up once per repository.

## Repo settings

`github-repo-settings.mjs` sets the GitHub repo settings the project needs, from `github-repo-settings.json`. It needs `gh` signed in as a repo admin, and a rerun changes only what differs:

```bash
bun setup/github-repo-settings.mjs           # set the settings on the repo of this directory
bun setup/github-repo-settings.mjs --check   # change nothing; fail on each difference
```

It sets:

- The merge rules, through the repo settings and two rulesets: a feature PR squashes into `dev`, so each lands as one commit titled with the PR title, and a release PR takes a merge commit into `main`, because semantic-release reads each commit it brings.
- Wiki and Projects off: docs live in the repo's files, and work lives in issues.
- Dependabot alerts on, with the dependency graph: the `dependency-submission` workflow fails on each push to `dev` while they are off, because GitHub refuses its snapshot ([maintenance/updates/README.md](../maintenance/updates/README.md#security-advisories)).
- Dependabot security-fix PRs off: the weekly Renovate run opens the security PRs.
- Required pinning of actions to a full-length commit SHA, so a workflow that names an action by a tag does not run.
- The label `stack` ([docs/agents/triage-labels.md](../docs/agents/triage-labels.md#the-label-stack)).
- Secret scanning with push protection, private vulnerability reporting, and CodeQL default setup. A made-up secret in test code raises no alert, because [`.github/secret_scanning.yml`](../.github/secret_scanning.yml) keeps scanning off test source files.

It reports an About box with no description or topics, and never writes them: they are filled once by hand, with `gh repo edit`.
