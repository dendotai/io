---
status: accepted
---

# The panel copies the Sound menu as an AppKit `NSMenu` with SwiftUI content

## Context and Problem Statement

The panel copies the system Sound menu, so it feels like part of macOS and the system Sound icon can be hidden ([#59](https://github.com/dendotai/io/issues/59)). The ControlCenter process draws the Sound menu with private code. io needs a public way to get the same corners, glass, shadow, gap below the menu bar, closing on a click outside, and the move to the next menu when the pointer hovers another menu bar icon.

Three questions follow: what opens the panel, how its content splits into menu items, and how a right-click on the io icon opens a different menu.

## Considered Options

What opens the panel:

- **`NSMenu` on the `NSStatusItem`, with SwiftUI content in `NSHostingView`s**
- **SwiftUI `MenuBarExtra` with `.window` style**: in tobi/AudioPriorityBar its popup opened empty, collapsed, kept empty bands above and below the content, and dragged rows slowly on macOS 26, judging by that repo's fix pull requests (`#22`, `#23`, `#30`, `#33`, `#35`, `#37`).
- **`NSPopover`**: it draws an arrow the Sound menu lacks, and stays open on a click in another app while io is a background app. Hiding the arrow needs the private `shouldHideAnchor` setting, which can break in any macOS update.
- **A borderless `NSPanel` with an `NSGlassEffectView` background**: its corners, shadow, and closing behaviour differ from the Sound menu, and each needs its own code to come close.

How the content splits into menu items:

- **One `NSMenuItem` per section header, device row, and separator, with one stand-in item during a drag**
- **One `NSMenuItem` whose view holds every row**: rows slide during a drag, but a rebuild puts the drag, fold, and hover behaviour that works today at risk.
- **Moving the dragged row's item to the slot under the pointer as the drag goes**: it works, but the row jumps one slot at a time instead of sliding.

How a right-click opens the right-click menu ([#18](https://github.com/dendotai/io/issues/18)):

- **The panel stays set as `statusItem.menu`, and a local event monitor swaps in the right-click menu**
- **The action route** (an empty `statusItem.menu`, `sendAction(on:)`, and a menu attached per click, the common pattern): a hover from another menu onto the icon opened nothing with no click since launch and nothing after a right-click, and `NSMenu` is chosen partly for that move.
- **The pressed route** (the panel stays set, and its items swap on open): it needs no monitor, but it swaps every panel row on each open, and `updateItems` in `io/App/StatusItemController.swift` rewrites those rows.
- **The gesture route** (the panel stays set, with a right-button gesture recognizer): the panel opens on a right-click.

## Decision Outcome

Chosen option: "`NSMenu` on the `NSStatusItem`, with SwiftUI content in `NSHostingView`s", because it is the public way to get the Sound menu's look and behaviour from macOS.

The content is one `NSMenuItem` per section header, device row, and separator, each with an `NSHostingView` of its SwiftUI content as its view. The split was made for the "Hide" submenu of a device row, because a native submenu belongs to a whole item ([#23](https://github.com/dendotai/io/pull/23)). The panel has no such submenu ([#89](https://github.com/dendotai/io/pull/89)). The split stays, because it works and a rebuild puts the drag, fold, and hover behaviour at risk.

The panel stays set as `statusItem.menu`, so the move from another menu on hover reaches it. A local event monitor for `.rightMouseDown` sets `statusItem.menu` to the right-click menu just before the native click opens it, and `menuDidClose` sets the panel back.

### Consequences

- Good, because macOS draws the corners, glass, shadow, and gap, closes the menu on a click outside, and moves between menus on hover.
- Bad, because an item's view is cut off at its own frame. A drag swaps the section's row items for one item that holds the whole section, and the dragged row slides over its neighbours in it.
- Bad, because the dragged row's gesture keeps reporting after its item leaves the menu, with a wrong distance, on macOS 27. The drag reads the pointer position instead.
- Bad, because the menu grows while open when an item's frame changes, so a fold is one item whose height a timer drives. Like a drag, it stands in for the rows below it, because they overlap the group.
- Bad, because inside an open `NSMenu` a right-click reaches only `hitTest`, so a row can open no context menu.
- Bad, because inside an open `NSMenu` the pointer stays an arrow (`pointerStyle`, `NSCursor.set`, and a cursor rect tried).
- Bad, because the right-click menu rests on the local event monitor. If a later macOS stops sending it the event, a right-click opens the panel (https://developer.apple.com/forums/thread/832823).
