# Releasing

A release is a `dev` → `main` pull request. Its merge builds, signs, and notarizes the app, then publishes it on GitHub Releases, where the app finds it.

## The flow

- Feature pull requests squash into `dev`, so each lands as one commit titled with the PR title. The `commitlint` job in `.github/workflows/commits.yml` checks that each of their commits, and the PR title, has a conventional prefix (`feat:`, `fix:`, `chore:`, …). It does not run on the release pull request, whose commits passed it on their way into `dev`.
- Release only when `dev` holds a change users get, and no open issue has the label `blocks-release` ([docs/agents/triage-labels.md](docs/agents/triage-labels.md#the-label-blocks-release)): the `release-blockers` check of the release pull request is red while one is open.
- To release, open a **draft** pull request from `dev` into `main` titled `Release TBD`, with a `## What's Changed` list of the commits it brings.
- Read the docs against it: `README.md` and every file in `docs/` except `docs/adr/`. Check them against the commits in `## What's Changed` and against the version the PR's `semantic-release-dry-run` job logs (`The next release version is 0.5.0`). Push each fix to `dev`, where it joins the pull request, then mark it ready.
- Merge it with a **merge commit**. A squash merge turns the pull request title into the one commit semantic-release reads, and `Release TBD` carries no prefix.
- The push to `main` runs `.github/workflows/release.yml`. Its `Release` step runs semantic-release, which reads the commits since the last tag and picks the version.
- semantic-release's prepare step runs `scripts/build-release.sh`, which writes `dist/io.zip` and `dist/appcast.xml`. A failure there stops the run before the tag, so nothing is published.
- `scripts/build-release.sh` builds the app with `scripts/build-app.sh`, the script the `build` job in `.github/workflows/test.yml` runs on every pull request.
- semantic-release then pushes the tag (`v0.1.0`) and writes the GitHub release with its notes and both files.
- The `Rename the merged release PR` step renames the merged pull request to `Release v0.1.0`.

`package.json` stays at `0.0.0`: the release version lives in git tags and GitHub releases, so no release commit lands on `main`.

## Which prefix raises which part

| Commits since the last tag                              | Release             |
| ------------------------------------------------------- | ------------------- |
| a `fix:` or a `perf:`                                   | `v0.1.0` → `v0.1.1` |
| a `feat:`                                               | `v0.1.1` → `v0.2.0` |
| a `!` after any type, or `BREAKING CHANGE:` in the body | `v0.2.0` → `v1.0.0` |
| only `docs:`, `chore:`, `test:`, `refactor:`, `ci:`, …  | no release          |

The rules are the `conventionalcommits` preset, which reads the `!`, with semantic-release's default rules. A `docs:` commit releases nothing, because each release builds, signs and notarizes the app, and the update feed would then offer users a new version that changes nothing. `release.presetConfig.types` lists the types the release notes show, `docs` among them, so the next release's notes list the docs commits since the last tag. `preset` and `presetConfig` sit at the root of `release` in `package.json`. The preset package is in `.github/package.json` next to semantic-release, which loads it from there. The release jobs take Node from `.node-version`.

The tag `v0.0.0` on the commit before the first release makes that release `v0.1.0`, because semantic-release starts at `1.0.0` in a repo with no tag.

## A failed upload

A failed upload leaves a pushed tag and a draft release, and a rerun finds no new commits. Delete the draft and the tag, then rerun the workflow.

## How an update reaches the app

- The app reads `https://github.com/dendotai/io/releases/latest/download/appcast.xml` about once a day. That file lists the newest release only, as a full update.
- The script sets `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` to the release version, because Sparkle compares the feed's version with `CFBundleVersion`.
- The script builds with `PUBLISHED_RELEASE`, the only condition that starts the updater, so a local build never replaces itself with a release.

## Secrets

The `prod` GitHub environment holds them, and only `main` can read it.

| Secret                                 | Holds                                        |
| -------------------------------------- | -------------------------------------------- |
| `DEVELOPER_ID_APPLICATION_CERTIFICATE` | base64 of the Developer ID `.p12` file       |
| `DEVELOPER_ID_APPLICATION_PASSWORD`    | the password of that file                    |
| `ASC_KEY`                              | text of the App Store Connect API `.p8` file |
| `ASC_KEY_ID`                           | the ID of that key                           |
| `ASC_ISSUER_ID`                        | the issuer ID of that key                    |
| `SPARKLE_EDDSA_PRIVATE_KEY`            | the private key that signs updates           |

The public half of the EdDSA key is `SUPublicEDKey` in `io/Info.plist`. A new key pair locks out every installed app, because an installed app accepts only updates signed with the key it shipped with.

## A local run

`scripts/build-release.sh <version>` runs on a Mac with the secrets above in its environment and writes `dist/`. Set `SOURCE_PACKAGES_DIR` to the absolute path of a folder that holds already fetched packages, because a fetch into an empty folder can open a login keychain dialog.
