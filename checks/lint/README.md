# Lint

The root `lint` script in [`package.json`](../../package.json) runs two linters:

- `bun run lint:biome`: Biome on the JavaScript, JSON and Markdown files, with the rules in [`biome.json`](../../biome.json). It checks their format too.
- `bun run lint:swift`: SwiftLint on the Swift files ([`maintenance/code-style/README.md`](../../maintenance/code-style/README.md)).

`bun run format` rewrites the files in place, with `format:biome` and `format:swift` for one of the two.

`biome.json` leaves out the files Xcode and Icon Composer write (`io.xcodeproj`, `*.icon`, `*.xcassets`), because each save there would undo Biome's format.
