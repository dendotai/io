# Lint

The root `lint` script in [`package.json`](../../package.json) runs four checks:

- `bun run lint:biome`: Biome on the JavaScript, JSON and Markdown files, with the rules in [`biome.json`](../../biome.json). It checks their format too.
- `bun run lint:comments`: `wrapped-comments.mjs` on the comments of the JavaScript and TypeScript files ("Wrapped comments" below).
- `bun run lint:workflows`: zizmor on the workflow files ("Workflow files" below).
- `bun run lint:swift`: SwiftLint on the Swift files ([`maintenance/code-style/README.md`](../../maintenance/code-style/README.md)).

`bun run format` rewrites the files in place, with `format:biome`, `format:comments` and `format:swift` for one of the three.

A Biome warning fails lint too (`--error-on-warnings`), because a warning that passes is read by no one. Fix the code, or mute the line with `// biome-ignore lint/<group>/<rule>: <reason>`. An info does not fail it: Biome has no flag for that.

`biome.json` leaves out the files Xcode and Icon Composer write (`io.xcodeproj`, `*.icon`, `*.xcassets`), because each save there would undo Biome's format.

## Imports

- `noImportCycles` fails when files import each other in a loop. A type-only import does not count. The order in which a loop is fixed is in [`CLAUDE.md`](../../CLAUDE.md), "Code layout".
- `noRestrictedImports` fails an import past a directory's `index.ts`, once `biome.json` names the directory. No directory here has an `index.ts`; the first one that gets it as its entry adds the rule with its pattern in the same change. `../reports/index.ts` then passes, `../reports/totals.ts` fails, and `./totals.ts` inside the directory passes:

```json
"noRestrictedImports": {
  "level": "error",
  "options": {
    "patterns": [
      {
        "group": ["**/reports/**", "!**/reports/index.ts"],
        "message": "Import a directory module through its index.ts, not a file inside it."
      }
    ]
  }
}
```

## File names

`useFilenamingConvention` asks for kebab-case, as the "File names" section of [`CLAUDE.md`](../../CLAUDE.md) says. The rule reads the names of JavaScript and TypeScript files, not of Swift, JSON or Markdown files, and never the name of a directory. A file whose name another program fixes is left out by its path in an `overrides` entry.

`file-names.test.mjs` lints empty files with good and bad names under the repo's config, and fails when the config stops flagging a bad one.

## Wrapped comments

`wrapped-comments.mjs` checks the "Line breaks" rule of [`CLAUDE.md`](../../CLAUDE.md) in the comments of each JavaScript, TypeScript and CSS file git tracks or would track. `bun run lint` fails on a comment point wrapped over several lines and names the file and the line; `bun run format` joins it. Biome cannot do it: it leaves the text of a comment alone. Nothing checks Swift comments or Markdown.

- A comment line continues the point above it, unless that line ends a sentence (`.`, `!`, `?`, `:`, `;`, a bracket), a heading between dashes (`// --- setup ---`) or a link, because this repo writes the points of one comment on consecutive lines. So a heading with no full stop is joined to the text under it: end it with a full stop, or put an empty comment line after it.
- An empty comment line, a list item (`-`, `* `, `1.`) and a JSDoc tag (`@`) start a new point.
- A directive (`biome-ignore`, `@ts-expect-error`), a line indented past the comment's text, a fenced block, the code of an `@example`, commented-out code and a divider line (`// ----`) stay as written.
- The check misses a wrapped line that looks like code: one that starts with a bracket or with a word such as `import`.
- A file with a syntax error is skipped, and Biome reports the error.

`wrapped-comments.test.mjs` holds each of these cases and runs the script in a scratch git repo.

## Workflow files

[zizmor](https://docs.zizmor.sh) checks the files in `.github/workflows/` and `.github/actions/` for security faults: a permission no job needs, a token that can do more than its step, a git login that later steps can read. GitHub's CodeQL check, which the repo setting runs on each PR, misses most of them. zizmor is a tool of `tools.toml` ([maintenance/tools/README.md](../../maintenance/tools/README.md)), and a run needs no network once it is installed. A new version can bring a new audit, so an update PR can fail here; the fix goes into that PR as a commit by hand.

A finding of any severity fails. Most have one fix:

- `artipacked`: `persist-credentials: false` on the checkout. No job needs git's login: the repo is public, so a `git fetch` works without it, and semantic-release puts `GITHUB_TOKEN` into the address it pushes the tag to.
- `self-repository`: a local action is `$/.github/actions/setup`, not `./.github/actions/setup`. It needs GitHub's runner 2.336.0 or newer.
- `excessive-permissions`: `permissions: {}` on the workflow, and each job lists its own.
- `github-app`: the step that makes an app token lists each permission as a `permission-<name>` input. The app must hold each one, or the step fails.

A false alarm is excused at the end of its line: `# zizmor: ignore[<audit>] <reason>`. There is no `zizmor.yml`: an ignore there is far from its line, and an empty one stops zizmor.

`bun run lint:workflows ../other/.github` checks another directory too.
