# Memory Snap

A CLI tool for taking periodic snapshots of AI agent working memory, conversation history, and context state. Allows developers to rewind and inspect agent behavior at any point in time.

## Features

- **Capture** agent state at any point with custom labels
- **List** all snapshots chronologically
- **Show** detailed snapshot contents
- **Diff** compare snapshots to track state changes
- **Rewind** export snapshots for agent restoration
- SQLite-based storage for efficient queries
- JSON import/export for integration

## Installation

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Install globally (optional)
npm link
```

Or use directly without installation:

```bash
npx memory-snap <command>
```

## Usage

### Capture a Snapshot

```bash
# Capture with default settings
memory-snap capture

# Capture with a custom label
memory-snap capture --label "Before user interaction"

# Capture with explicit memory and context (JSON strings)
memory-snap capture --label "Important state" --memory '{"key": "value"}' --context '{"conversation": []}'

# Capture from a JSON file
memory-snap capture --file snapshot-data.json
```

JSON file format:
```json
{
  "memory": {
    "workingMemory": ["item1", "item2"],
    "context": "some context"
  },
  "context": {
    "userId": "123",
    "sessionId": "abc"
  },
  "metadata": {
    "tags": ["important"]
  }
}
```

### List Snapshots

```bash
# List all snapshots (last 50 by default)
memory-snap list

# Limit to 10 most recent
memory-snap list --limit 10

# Output as JSON
memory-snap list --json
```

### Show Snapshot Details

```bash
# Show full snapshot
memory-snap show <snapshot-id>

# Show only memory
memory-snap show <snapshot-id> --memory-only

# Show only context
memory-snap show <snapshot-id> --context-only

# Output as JSON
memory-snap show <snapshot-id> --json
```

### Compare Snapshots

```bash
# Compare two snapshots (both memory and context)
memory-snap diff <id1> <id2>

# Compare only memory
memory-snap diff <id1> <id2> --memory

# Compare only context
memory-snap diff <id1> <id2> --context
```

### Rewind/Export Snapshot

```bash
# Export to default filename
memory-snap rewind <snapshot-id>

# Export to specific file
memory-snap rewind <snapshot-id> --output restore.json
```

The export file contains:
```json
{
  "snapshot": {
    "id": "...",
    "label": "...",
    "timestamp": 1234567890
  },
  "restore": {
    "memory": {...},
    "context": {...},
    "metadata": {...}
  }
}
```

### Delete Snapshot

```bash
# Delete with confirmation
memory-snap delete <snapshot-id>

# Delete without confirmation
memory-snap delete <snapshot-id> --force
```

## Storage

Snapshots are stored in SQLite format at:
- `~/.memory-snap/snapshots.db`

The database uses WAL mode for better performance and concurrency.

## Programmatic Usage

```typescript
import { SnapshotManager } from 'memory-snap';

const manager = new SnapshotManager();

// Capture a snapshot
const id = manager.capture(
  'My snapshot label',
  JSON.stringify({ workingMemory: ['item1', 'item2'] }),
  JSON.stringify({ userId: '123', sessionId: 'abc' }),
  JSON.stringify({ tags: ['important'] })
);

// List snapshots
const snapshots = manager.listSnapshots(10);

// Get a specific snapshot
const snapshot = manager.getSnapshot(id);

// Delete a snapshot
manager.deleteSnapshot(id);

// Clean up
manager.close();
```

## Use Cases

- **Debugging**: Capture agent state before and after complex operations
- **Testing**: Snapshot before test runs to compare expected vs actual state
- **Auditing**: Track agent decision-making over time
- **Rollback**: Restore agent to a known good state
- **Analysis**: Compare how agent memory evolves across conversations

## Requirements

- Node.js 18+ or 20+
- npm or yarn

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev -- capture --label "Test snapshot"

# Build for production
npm run build

# Run built CLI
npm start -- list
```

## License

MIT

## Contributing

Contributions welcome! Please feel free to submit a Pull Request.
