import { SnapshotDatabase } from './database';
import { Snapshot } from './types';

export class SnapshotManager {
  private db: SnapshotDatabase;

  constructor(dbPath?: string) {
    this.db = new SnapshotDatabase(dbPath);
  }

  capture(label: string, memory: string, context: string, metadata: string = '{}'): string {
    const snapshot: Snapshot = {
      id: this.generateId(),
      timestamp: Date.now(),
      label: label || `Snapshot ${new Date().toISOString()}`,
      memory,
      context,
      metadata
    };

    this.db.createSnapshot(snapshot);
    return snapshot.id;
  }

  captureFromFile(label: string, filePath: string): string {
    const fs = require('fs');
    const content = fs.readFileSync(filePath, 'utf-8');
    return this.capture(label, content, '{}', '{"source": "file"}');
  }

  getSnapshot(id: string): Snapshot | null {
    return this.db.getSnapshot(id);
  }

  listSnapshots(limit: number = 50): Snapshot[] {
    return this.db.listSnapshots(limit);
  }

  deleteSnapshot(id: string): boolean {
    return this.db.deleteSnapshot(id);
  }

  private generateId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 9);
    return `${timestamp}-${random}`;
  }

  close(): void {
    this.db.close();
  }
}
