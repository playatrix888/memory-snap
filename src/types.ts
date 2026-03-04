export interface Snapshot {
  id: string;
  timestamp: number;
  label: string;
  memory: string;
  context: string;
  metadata: string;
}

export interface SnapshotRow {
  id: string;
  timestamp: number;
  label: string;
  memory: string;
  context: string;
  metadata: string;
}
