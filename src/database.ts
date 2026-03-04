import Database from 'better-sqlite3';
import { join, dirname } from 'path';
import { homedir } from 'os';
import * as fs from 'fs';
import { Snapshot, SnapshotRow } from './types';

export class SnapshotDatabase {
  private db: Database.Database;

  constructor(dbPath?: string) {
    const defaultPath = join(homedir(), '.memory-snap', 'snapshots.db');
    const path = dbPath || defaultPath;
    
    // Ensure directory exists
    const dir = dirname(path);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    this.db = new Database(path);
    this.db.pragma('journal_mode = WAL');
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS snapshots (
        id TEXT PRIMARY KEY,
        timestamp INTEGER NOT NULL,
        label TEXT NOT NULL,
        memory TEXT NOT NULL,
        context TEXT NOT NULL,
        metadata TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_timestamp ON snapshots(timestamp);
      CREATE INDEX IF NOT EXISTS idx_label ON snapshots(label);
    `);
  }

  createSnapshot(snapshot: Snapshot): void {
    const stmt = this.db.prepare(`
      INSERT INTO snapshots (id, timestamp, label, memory, context, metadata)
      VALUES (@id, @timestamp, @label, @memory, @context, @metadata)
    `);
    stmt.run(snapshot);
  }

  getSnapshot(id: string): Snapshot | null {
    const stmt = this.db.prepare('SELECT * FROM snapshots WHERE id = ?');
    const row = stmt.get(id) as SnapshotRow | undefined;
    
    if (!row) return null;
    
    return {
      id: row.id,
      timestamp: row.timestamp,
      label: row.label,
      memory: row.memory,
      context: row.context,
      metadata: row.metadata
    };
  }

  listSnapshots(limit: number = 50): Snapshot[] {
    const stmt = this.db.prepare(`
      SELECT * FROM snapshots 
      ORDER BY timestamp DESC 
      LIMIT ?
    `);
    const rows = stmt.all(limit) as SnapshotRow[];
    
    return rows.map(row => ({
      id: row.id,
      timestamp: row.timestamp,
      label: row.label,
      memory: row.memory,
      context: row.context,
      metadata: row.metadata
    }));
  }

  deleteSnapshot(id: string): boolean {
    const stmt = this.db.prepare('DELETE FROM snapshots WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  close(): void {
    this.db.close();
  }
}
