# Lint

The root `lint` script in [`package.json`](../../package.json) runs three checks:

- `bun run lint:biome`: Biome on the JavaScript, JSON and Markdown files, with the rules in [`biome.json`](../../biome.json). It checks their format too.
- `bun run lint:comments`: `wrapped-comments.mjs` on the comments of the JavaScript and TypeScript files ("Wrapped comments" below).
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
