# Updates

Every version pin in this repo gets an update rule or a reason why it has none. A version pin is any place that picks a version of something from outside the repo: an exact version, a range, a major only (`@v6`), a label that names a version, `latest`, or copied content with no version string.

## How updates run

Renovate opens the update PRs. [`.github/workflows/renovate.yml`](../../.github/workflows/renovate.yml) runs it every Monday at 03:17 UTC, and **Run workflow** on the workflow's page in the Actions tab starts a run at any time. It runs as a GitHub App: a PR opened with `GITHUB_TOKEN` starts no workflow, so its checks would never run. A failed run is read at Renovate's debug level with **Re-run jobs** → **Enable debug logging** on the run's page, because the log at the default level does not name a failed lock file update or post-upgrade command.

The workflow starts Renovate through `maintenance/updates/run-renovate.mjs`, because Renovate itself ends green when it could not update a PR. The script reads Renovate's report (`reportType: file`) and ends red when a branch in it has the result `error`, or when Renovate stopped before any PR, such as on an invalid `renovate.json` (`exitCodeForErrors`). Renovate's warnings do not turn a run red, because most good runs have some.

Each update PR runs every check in [`.github/workflows/test.yml`](../../.github/workflows/test.yml) on the new version, so a green PR shows the bump works for what those checks run. `test.yml` does not run `renovate.yml` or `maintenance.yml`: the next Renovate run is the proof for a pin in `renovate.yml`, and a pin in `maintenance.yml` has no check on an update PR. Nothing merges unattended.

A bump merged into `dev` ships with the next release, so an update PR needs no `fix:` prefix. Every update arrives in one PR a week (`group:all`), the major ones too, so a green PR is one check run and one merge. A PR per major update would change the same `package.json` and `bun.lock` as the weekly PR, so a merge of one would put the others in conflict.

Renovate proposes a version only once it is 5 days old (`minimumReleaseAge`), so malware scanners get time to flag a bad release and npm's 72-hour unpublish window has closed. A `[SECURITY]` update skips the wait, because Renovate's `vulnerabilityAlerts` defaults set `minimumReleaseAge` to null.

An update PR's description holds the table of updates, Renovate's warnings and notes, the rebase/retry checkbox, and the release notes, in that order (`prBodyTemplate`). The checkbox comes before the release notes, because Renovate cuts a description at 50,000 characters, and a cut inside a code block of the release notes leaves the box unreachable. Renovate's configuration section and footer are left out, because they say the same in every PR.

Every update PR runs `maintenance/updates/update-intermediate-packages.mjs`, which resolves `bun.lock` and `.github/bun.lock` again, so every intermediate package (one no `package.json` lists) moves to the newest version its parents' ranges allow, and each `package.json` stays as it is. Renovate moves only the packages a `package.json` lists, so without it a security fix for an intermediate package never arrives. An intermediate package waits as long as `minimumReleaseAge` (bun's `--minimum-release-age`), except for a security fix: after the install the script runs `bun audit fix`, which reads the advisories from the npm registry with no token and moves each package with a hole to the lowest version without it that every parent's range allows, also a version that is younger than the wait. Everything else keeps its wait, and the log names each such fix. `bun audit fix` also moves an exact version in a `package.json`; the script puts that back, because a `[SECURITY]` update brings it. The run fails when the registry gives no list of advisories. A package that every `package.json` lists at an exact version skips bun's wait, because Renovate already applied it; a listed range keeps the wait, because bun picks its version. A package a listed parent needs in a younger version gets in too, because bun otherwise fails the install. A fix that only an intermediate package needs arrives without the wait for Monday when an update PR is made again with **Run workflow**, or, with no update PR, from `bun maintenance/updates/update-intermediate-packages.mjs` in a PR of its own. Renovate runs only the commands that `RENOVATE_ALLOWED_COMMANDS` in `.github/workflows/renovate.yml` matches, so a new task command adds its pattern there.

Every update PR that bumps `@biomejs/biome` also runs `bun install`, then `bunx biome check --write --linter-enabled=false .` with the new Biome, and Renovate commits each file it changes. A Biome release can format or sort the same code another way, and no code passes `lint` under both versions, so the new form has to come in the PR that bumps Biome. A new lint rule that reports at error level still fails the PR, because its fix is a code decision; it gets a commit by hand ("An update PR with hand commits" below). An update of SwiftFormat has no such rule: Swift code it formats another way also gets a commit by hand.

## A version another package does not allow

A package can name the versions of another package it works with (`peerDependencies`), and `bun install` puts a version outside that range beside it with exit code 0 and no warning. So after Renovate made its PRs, `maintenance/updates/run-renovate.mjs` compares each listed package in a PR's `bun.lock` with the ranges the other listed packages allow, and runs Renovate again for each pair that does not fit:

- The next run allows only the versions in that range (`allowedVersions` in `RENOVATE_PACKAGE_RULES`), so the PR takes the newest version that fits. When no version fits, the package that asks for the range stays on its version of the base branch.
- `RENOVATE_CHECKED_BRANCHES` makes Renovate build the PR again. Without it, an update that drops out of Renovate's list stays in the open PR.
- One comment on the PR names each held package, its version, the version it did not take, and the package that does not allow it. Every run tries the update again and changes that comment, or deletes it when nothing is held back.
- After three more runs the job ends red, and the comment names the pair that is left.
- A PR with commits by hand and a `[SECURITY]` PR get only the comment. A new build would throw away the commits, and a security fix that does not fit is a person's decision.
- A pair that does not fit on the base branch already stays as it is, and the comment names it.

No rule names a package or a version, so a pair that starts to fit needs no edit.

## An update PR with hand commits

An update that needs a code change gets the fix as commits by hand in the PR's own branch, and the PR merges with them. Renovate stops updating a branch that has a commit by hand ([Renovate's docs](https://docs.renovatebot.com/updating-rebasing/)), so later runs leave the PR as it is until it merges.

- Never tick the checkbox on such a PR: the tick makes Renovate make its commit again and throws the hand commits away.
- A conflict there is cleared by merging the PR's base branch into the PR's branch by hand.
- A new Biome version can bring a lint rule that fails the PR. The fix goes into that same PR: change the code, mute the line with a reason (`checks/lint/README.md`), or turn the rule off in `biome.json` when nobody wants it.
- A run that finds no update left for such a branch adds `- abandoned` to the PR's title and leaves the PR open; merge it or close it by hand.

## An update PR in conflict

A merged PR that changes a `package.json` or its `bun.lock` can put the update PR in conflict. Tick the checkbox at the end of the update PR's description ("If you want to rebase/retry this PR, check this box"). The tick starts the `renovate` workflow, and Renovate makes the updates again from the newest `dev`: one new commit in place of the old one. `dev` stays as it is.

## `bun.lock` is never edited by hand

Deleting a line of `bun.lock` makes Bun ignore the whole file and resolve every package again, so a change meant for one package moves all of them. Bun changes the file: `bun add --exact <name>@<version>`, `bun remove <name>`, or `bun install` after an edit of a `package.json`.

## Version pins with an update rule

| Version pin                                                         | Where                                                                                                    | Update rule                                                                                    |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Swift packages (Sparkle)                                            | `io.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved`, `io.xcodeproj/project.pbxproj` | Two regex rules in `renovate.json`, for any package hosted on GitHub                           |
| Workflow actions (`uses:`)                                          | every workflow, and `.github/actions/setup/action.yml`                                                   | `helpers:pinGitHubActionDigests`: the full commit SHA and the `# vX.Y.Z` comment move together |
| `ubuntu-26.04` (`runs-on:`)                                         | every workflow but `release.yml`                                                                         | Renovate's `github-actions` manager                                                            |
| Node (`.node-version`, `node-version`)                              | `.node-version`, `dependency-submission.yml`, `renovate.yml`                                             | Renovate's `nodenv` and `github-actions` managers                                              |
| `devDependencies`, `packageManager`                                 | `package.json`, `bun.lock`                                                                               | Renovate's `bun` manager, at exact versions (`:pinAllExceptPeerDependencies`)                  |
| CI tools (`renovate`, `semantic-release`, `@semantic-release/exec`) | `.github/package.json`, `.github/bun.lock`                                                               | Renovate's `bun` manager, at exact versions (`:pinAllExceptPeerDependencies`)                  |
| Release binaries (SwiftFormat, SwiftLint, zizmor)                   | `tools.toml`                                                                                             | One regex rule in `renovate.json` with the `github-releases` datasource, for every entry       |

- **Swift packages (Sparkle):** Renovate's Swift manager reads only `Package.swift`, and an Xcode project stores its packages in `project.pbxproj` and `Package.resolved`. The `Package.resolved` rule edits `revision` and `version` together. The `project.pbxproj` rule edits `minimumVersion`, because a move to Sparkle 3 fails `upToNextMajorVersion` without that edit. Both rules take the package name from its GitHub URL, so both edits of one package land in one PR. `originHash` stays as it is, because SwiftPM hashes no version into it. Sparkle follows the same rules as every other pin. A green build is the proof, with no test release, so a broken Sparkle updater stays possible and costs a manual download.
- **CI tools:** every tool that runs only in a workflow is installed with `bun install --frozen-lockfile --cwd .github` and run from `.github/node_modules/.bin`, so the lockfile fixes every package it runs and the snapshot below sends them all to the dependency graph. `commitlint` stays in the root `package.json`, because the `commit-msg` hook runs it on every commit.
- **`semantic-release`:** the `semantic-release-dry-run` job in `test.yml` runs the new version with `--dry-run`, so a version that cannot load the release config fails its update PR, not the next release.

## Version pins with no update rule

- **`xcode-27` (`runs-on:` in `test.yml` and `release.yml`):** Renovate's `github-actions` manager accepts only `ubuntu`, `macos`, and `windows` labels and skips this one with no error, and the label has no list of versions a regex rule could read. It is the only GitHub-hosted label with the macOS 27 the package and the app require, and GitHub lists it as a preview ([runner images](https://github.com/actions/runner-images#available-images)). When GitHub lists a `macos-27` label, a PR changes these lines by hand.
- **Tools on the runners (`xcodebuild`, `codesign`, `security`, `notarytool`, `gh`, `jq`, `git`):** they come with the runner image, which `runs-on:` picks.
- **Swift and macOS versions (`swift-tools-version` in `Packages/Priority/Package.swift`, `SWIFT_VERSION` and `MACOSX_DEPLOYMENT_TARGET` in `io.xcodeproj/project.pbxproj`, `--swiftversion` in `.swiftformat`, which matches `SWIFT_VERSION`, `.macOS("27.0")` in `Packages/Priority/Package.swift`):** each is a decision about the code, not a dependency. A new Swift language mode can need code changes, and a higher macOS target drops users, so no bump comes on its own.
- **File format versions (`objectVersion`, `preferredProjectObjectVersion`, `LastSwiftUpdateCheck`, and `LastUpgradeCheck` in `io.xcodeproj/project.pbxproj`, `version` in `Package.resolved`, `lockfileVersion` in `bun.lock` and `.github/bun.lock`):** the tools that own these files write them.
- **`@semantic-release/*` plugins other than `exec`:** they come with `semantic-release`.
- **`$schema` in `renovate.json`:** an editor hint, always the newest on purpose.
- **`latest` in the appcast and download URLs (`io/Info.plist`, `README.md`, `RELEASING.md`):** they point at this repo's own releases, not at something from outside the repo.
- **Files copied from the project template (`checks/`, `setup/`, `renovate.json`, `.github/workflows/`, `.github/actions/`, `maintenance/updates/`):** copied content with no version string. The template is private, so no rule in this public repo can read it.
- **`docs/agents/` and the "Agent skills" section of `CLAUDE.md`:** settings for skills installed outside the repo.
- **Values copied from the Sound menu (`docs/sound-menu.md`):** copied content that follows macOS, measured by hand with the macOS version beside them (ADR 0002). The next measure replaces them.

## Security advisories

A security advisory for a pinned version reaches the maintainers as an update PR or an issue, never only as a notification or an email, because those have no owner and no reminder.

- **GitHub's Dependabot alerts:** GitHub's own parser reads `package.json`, `Package.resolved`, and workflows, not `bun.lock`, and raises no alert for an action pinned to a commit SHA. So on each push to `dev`, [`.github/workflows/dependency-submission.yml`](../../.github/workflows/dependency-submission.yml) sends every pin in Renovate's report, plus every package in `bun.lock` and `.github/bun.lock`, to the dependency graph as a snapshot (`maintenance/updates/build-dependency-snapshot.mjs`). Only installed versions go in: a range in a `package.json` goes in at the version that the nearest `bun.lock` installs for it, and a range that installs nothing is left out, because GitHub raises an alert for a range when any version in it has a hole. An action goes in at the version in its `# vX.Y.Z` comment. An npm package goes in as `runtime` when a path from a workspace's `dependencies`, `optionalDependencies` or `peerDependencies` reaches it in `bun.lock` (an optional peer does not count), and as `development` otherwise, so an alert says whether the app itself loads the package. A new snapshot replaces the last one, so a removed or bumped pin closes its alert. A pin kind the script has no package URL for fails the job, so no pin drops out unseen.
- **Until a tool turns an alert into an issue,** the weekly Renovate run is the signal: Renovate reads the repo's alerts and opens a `[SECURITY]` update PR.
- **A dependency's own advisory list:** GitHub raises an alert only for an advisory it has reviewed, so the scheduled `dependency-submission` run reads the lists in "Advisory lists read weekly", up to 7 days after an advisory is published.

### One-time repository setup for advisories

- Turn on the dependency graph and Dependabot alerts, because the submission API refuses a snapshot while they are off: `bun setup/github-repo-settings.mjs` turns them on ([setup/README.md](../../setup/README.md#repo-settings)).

## Version pins with no advisory source

These pins are left out of the snapshot, because GitHub keeps no advisories for them:

- **Runner images (`ubuntu-26.04`, `xcode-27`) and the tools on them, Xcode included:** no advisory database lists a runner image.
- **Node (`.node-version`, `node-version` in the workflows):** Node publishes its security releases on nodejs.org, in no GitHub ecosystem.
- **A pin with no version of its own:** `node-version-file` goes in where its version is.
- **Sparkle's `minimumVersion` in `project.pbxproj`:** a requirement, not the version in use; `Package.resolved` holds that one.

## Advisory lists read weekly

Each Monday, and on a run started with **Run workflow**, `dependency-submission` reads each list in `maintenance/updates/advisory-lists.json` (`maintenance/updates/check-advisory-lists.mjs`), takes each pinned version from Renovate's report, and opens one `bug` issue per advisory whose version range covers the pinned version, `p0` when critical and `p1` otherwise. An entry names the dependency as Renovate's report does (`depName`) and the repository that publishes its advisories (`repo`, the same as `depName` when left out). It opens no second issue for an advisory that has one in any state, so a closed issue is the decision on that advisory.

- **Sparkle:** read from `repos/sparkle-project/Sparkle/security-advisories` and compared with the version in `Package.resolved`. Some of Sparkle's advisories are in neither GitHub's reviewed database nor OSV. The script compares ranges and ignores the package name, because Sparkle's advisories name the package in three ways (`github.com/sparkle-project/Sparkle`, `sparkle-project/Sparkle`, `Sparkle`).
- **Bun (`packageManager` in `package.json`):** read from `repos/oven-sh/bun/security-advisories`. Bun publishes its advisories in its own repository, and GitHub's reviewed database holds none of them.

## One-time GitHub App setup

There is one app per repository visibility for an owner (a user or an organization). This public repo runs as the owner's public app.

- Create the app: GitHub → Settings → Developer settings → GitHub Apps → **New GitHub App**. Turn off the webhook, and give it these repository permissions:
  - Read and write: Checks, Commit statuses, Contents, Issues, Pull requests, Workflows.
  - Read: Administration, Dependabot alerts, Metadata.
  - Each workflow job that makes a token of the app lists the permissions it needs as `permission-<name>` inputs, so a permission added here reaches a job only when its list has it too.
- Generate a private key on the app's page.
- Install the app on each repository of that visibility that runs Renovate.
- Keep the app's **Client ID** and the private key in a secret store, then set them on the repository, not on an environment, because the Renovate job runs outside `prod`. For example, with the 1Password CLI:

```bash
gh variable set RENOVATE_CLIENT_ID --body "$(op read "op://<vault>/<item>/renovate/client-id")"
op read "op://<vault>/<item>/renovate/private-key" | gh secret set RENOVATE_PRIVATE_KEY
```

## Declining an update

Renovate keeps no record of the updates it proposed: each run proposes the newest version of every package that is behind.

- **One update in the weekly PR breaks a check:** revert that package in the PR's branch and merge the rest. The next run proposes it again, so a fixed release arrives on its own. Until one ships, add a rule to `renovate.json` that skips the broken version (`"matchPackageNames": ["<name>"], "allowedVersions": "!/^1\\.2\\.3$/"`) so the weekly PR stays green, and delete the rule once a newer release passes.
- **Closing the weekly PR declines nothing:** the next run opens it again with the same title.

## A new version pin

A change that adds a kind Renovate does not find on its own adds a rule to `renovate.json` in the same commit, or adds its reason here. The rule for a line a `customManagers` rule reads is in the "Version pins" section of `CLAUDE.md`.

## The check on each push

Renovate skips a line its regex rule cannot match, and a file its ignore presets cover (`config:recommended` ignores `**/test/**`, `**/tests/**`, `**/__tests__/**`, `**/__fixtures__/**`, `**/examples/**`, `**/vendor/**` and `**/node_modules/**`), and reports no error. So on each push to `dev`, [`.github/workflows/dependency-submission.yml`](../../.github/workflows/dependency-submission.yml) runs Renovate in extract-only mode on the checkout, and `maintenance/updates/check-renovate.mjs` compares its report with the repo:

- Every regex finding against the places in `maintenance/updates/renovate-pins.json`, both ways and counted, so a file with two versions of one name has two lines in the list, and the loss of one of them shows.
- Every tracked `package.json` with dependencies, and every workflow with a `uses:` line or a versioned `runs-on:`, against the files the `bun` and `github-actions` managers found.

A pin Renovate found that the list lacks opens one PR that adds a line for each such pin (`maintenance/updates/open-pins-pr.mjs`), so the PR needs no edit before it merges; a pin an open PR already adds joins that PR. When a rule in `renovate.json` matches a line it should not, fix the rule, then close the PR.

A listed pin Renovate no longer finds, or a file a manager skipped, opens one issue, **Renovate missed an expected version pin**, labelled `needs-human`, or comments on it when it is already open, because the fix needs to know whether the change was meant. Fix the rule or the list, then close the issue.

A script that reads another tool's output (a report, a `--json` answer) fails with its own message on any other shape, and its tests include an empty and a partial answer, because the other tool can change its shape in any release.
