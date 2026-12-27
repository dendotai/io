# Setup

What is set up once per repository.

## Repo settings

`github-repo-settings.mjs` sets the GitHub repo settings the project needs, from `github-repo-settings.json`. It needs `gh` signed in as a repo admin, and a rerun changes only what differs. Script, because a wrong setting shows no error:

```bash
bun setup/github-repo-settings.mjs           # set the settings on the repo of this directory
bun setup/github-repo-settings.mjs --check   # change nothing; fail on each difference
```

It sets:

- The merge rules, through the repo settings and two rulesets: a feature PR squashes into `dev`, so each lands as one commit titled with the PR title, and a release PR takes a merge commit into `main`, because semantic-release reads each commit it brings.
- Wiki and Projects off: docs live in the repo's files, and work lives in issues.
- Dependabot alerts and the dependency graph on: the `dependency-submission` workflow fails on each push to `dev` while either is off, because GitHub refuses its snapshot ([maintenance/updates/README.md](../maintenance/updates/README.md#security-advisories)). The alerts can be on while the graph is off, so the script checks each. When the graph stays off after the script's call, it prints the repo's Advanced Security settings page, where the "Dependency graph" switch turns it on.
- Dependabot security-fix PRs off: the weekly Renovate run opens the security PRs.
- Required pinning of actions to a full-length commit SHA, so a workflow that names an action by a tag does not run.
- The branches that may deploy to the GitHub environments: `prod` takes runs from `main` alone, so a run on another branch reads none of its secrets. An environment the repo does not have is not created.
- The labels the workflows use ([docs/agents/triage-labels.md](../docs/agents/triage-labels.md)).
- Secret scanning with push protection, private vulnerability reporting, and CodeQL default setup, which scans the JavaScript and the workflows, not the Swift code ([docs/limitations.md](../docs/limitations.md)). A made-up secret in test code raises no alert, because [`.github/secret_scanning.yml`](../.github/secret_scanning.yml) keeps scanning off test source files.

It also lets only collaborators open issues and pull requests, because a coding agent reads those texts and can take an order hidden in one for a real one. A stranger still reports a security fault through private vulnerability reporting, and can still comment on an open issue.

The repo adds no `SECURITY.md`: its security policy is the organization's, in [dendotai/.github](https://github.com/dendotai/.github), and GitHub shows it under the Security tab of each repo of the organization that has no `SECURITY.md` of its own. The policy sends a reporter to the private vulnerability reporting form.

It reports an About box with no description or topics, and never writes them: they are filled once by hand, with `gh repo edit`.

One step has no API: on the repo page, open the gear next to About and untick Packages and Deployments. It is done once, in a browser signed in as a repo admin.

## Assignee of the issues and PRs workflows open

Each issue and PR a workflow opens (an advisory, a missed version pin, Renovate's updates) is assigned to the login in the organization variable `WORKFLOW_DEFAULT_ASSIGNEE`. With no value, they open with no assignee. With a login GitHub cannot assign, a `gh issue create` step opens the issue, then fails and names the login.

```bash
gh variable set WORKFLOW_DEFAULT_ASSIGNEE --org <org> --visibility all --body <login>
```
