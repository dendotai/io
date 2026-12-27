# io

A macOS menu bar app that remembers the priority order of your audio devices and switches to the highest one that is connected. Its panel repeats the system Sound menu, so the system Sound icon can be hidden.

## How it works

- Drag a device up or down to set its place. io uses the highest connected device in each list. Dragging never switches the device in use: it stays until it disconnects, a device above it connects, or you click "Back to Auto".
- A new output goes to the top, so headphones you connect for the first time play at once. A new input goes to the bottom, so a new microphone never takes over. A new aggregate or virtual device, such as one an app installs, goes to the bottom of either list.
- Pick an AirPlay speaker in the Sound menu or Control Center, and io leaves it in use. An "AirPlay" row shows at the top of the Output list until AirPlay stops, you click another output, or you click "Back to Auto".
- Click a device to use it for now. Your choice holds until that device disconnects, a device higher in the list connects, or you click "Back to Auto".
- While the device in use is not the highest connected one in its list, that section's header shows "Back to Auto". Click it to go back to the order: io uses the highest connected device again.
- To hide a disconnected device, point at its row and click the eye with a line through it. If it connects again, it counts as new. Built-in devices, such as MacBook Pro Speakers, stay in the list.

Right-click the io icon for "Open at Login" and "Quit io".

When a newer version exists, "Update to <version>" appears at the bottom of the panel and at the top of the right-click menu. One click installs it and relaunches io.

Requires macOS 27 or later.

Out of scope:

- The format label and the playing app's icon from the Sound menu's header, because macOS gives no public or reliable way to read them.
- Changing the device outside io while io runs, such as in the Sound menu or from another app: io moves it back to the device it chose, unless the new output is AirPlay. macOS also moves the output on its own, and it gives no public or reliable way to tell those moves from a click.
- An AirPlay speaker as a row of its own: io cannot pick AirPlay itself, because macOS gives no public or reliable way to make AirPlay the system output; pick it in the Sound menu. The routes tested are in [`docs/airplay.md`](docs/airplay.md).

## Install

```bash
curl -fsSL https://github.com/dendotai/io/releases/latest/download/io.zip -o /tmp/io.zip && ditto -x -k /tmp/io.zip /Applications && open /Applications/io.app
```

## Development

Run `bun install` once after a clone or in a new worktree. It installs commitlint and Biome, and turns on the git hooks in `.githooks/`: the commit message check, the lint before a commit, and the tests before a push ([`checks/`](checks/README.md)).

`bun run format` formats every file and joins each JavaScript or TypeScript comment point wrapped over several lines, and `bun run lint` checks them, and checks the workflow files for security faults with zizmor; a warning fails it. `maintenance/code-style/format-swift.sh --check` lists the Swift files that need formatting. The Swift tools and zizmor download on the first run ([`maintenance/tools/`](maintenance/tools/README.md)). `bun run test` runs the tests of the scripts and of the Swift package at the same time, and `bun run check` runs every check a git hook runs.

## License

MIT, see [LICENSE](LICENSE).
