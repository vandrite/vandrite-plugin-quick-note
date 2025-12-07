# Quick Note

Create timestamped notes quickly with keyboard shortcuts.

## Features

- **Daily Notes** - Create a daily note with `Ctrl+Shift+D` (or `Cmd+Shift+D` on Mac)
- **Quick Notes** - Create a quick note with a title using `Ctrl+Shift+N`
- **Timestamps** - Insert the current time at cursor with `Ctrl+Shift+T`

## Commands

| Command           | Hotkey        | Description                            |
| ----------------- | ------------- | -------------------------------------- |
| Create Daily Note | `Mod+Shift+D` | Creates `Journal/YYYY-MM-DD.md`        |
| Create Quick Note | `Mod+Shift+N` | Prompts for title, creates in `Notes/` |
| Insert Timestamp  | `Mod+Shift+T` | Inserts current time in bold           |

## Installation

1. Download `quick-note-x.x.x.zip` from releases
2. Extract to your Vandrite plugins folder
3. Enable in Settings > Plugins

## Development

```bash
npm install
npm run build    # Build main.js
npm run release  # Create release ZIP
```

## License

MIT
