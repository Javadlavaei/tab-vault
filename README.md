# Tab Vault

Local-first Chrome extension (Manifest V3) for switching tabs with fuzzy search, closing duplicates, grouping by domain, and saving window snapshots. No backend, no telemetry.

## Features

- Keyboard-first fuzzy tab switcher (`Ctrl+Shift+K` / `Cmd+Shift+K`)
- Arrow key navigation + `Enter` to jump (`Shift+Enter` to close)
- Supports `site:<domain>` filter in the search input
- One-click duplicate cleanup (ignores hashes and `utm_*`/`fbclid`/`gclid` params)
- Group current window tabs by domain using native Chrome Tab Groups
- Save and restore named workspaces in a new window
- Export/import workspace backups as JSON

## Load Unpacked

1. Clone this repository.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and choose this directory.

## Tests

```bash
npm test
```

## License

MIT
