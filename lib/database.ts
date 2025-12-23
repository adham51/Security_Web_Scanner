import Database from 'better-sqlite3';
import path from 'path';
import { ScanResult } from './types';

const dbPath = path.join(process.cwd(), 'scans.db');
const db = new Database(dbPath);

// Initialize database schema
export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      target_url TEXT NOT NULL,
      start_time INTEGER NOT NULL,
      end_time INTEGER,
      duration INTEGER,
      status TEXT NOT NULL,
      results TEXT,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );

    CREATE INDEX IF NOT EXISTS idx_scans_created_at ON scans(created_at DESC);
  `);
}

export function saveScan(scanResult: ScanResult) {
  const stmt = db.prepare(`
    INSERT INTO scans (id, target_url, start_time, end_time, duration, status, results)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    scanResult.scanId,
    scanResult.targetUrl,
    scanResult.startTime.getTime(),
    scanResult.endTime.getTime(),
    scanResult.duration,
    'complete',
    JSON.stringify(scanResult)
  );
}

export function getScan(scanId: string): ScanResult | null {
  const stmt = db.prepare('SELECT results FROM scans WHERE id = ?');
  const row = stmt.get(scanId) as { results: string } | undefined;
  
  if (!row) return null;
  const result = JSON.parse(row.results) as any;
  // Convert date strings back to Date objects
  result.startTime = new Date(result.startTime);
  result.endTime = new Date(result.endTime);
  return result as ScanResult;
}

export function getAllScans(limit = 50): ScanResult[] {
  const stmt = db.prepare('SELECT results FROM scans ORDER BY created_at DESC LIMIT ?');
  const rows = stmt.all(limit) as { results: string }[];
  
  return rows.map(row => {
    const result = JSON.parse(row.results) as any;
    // Convert date strings back to Date objects
    result.startTime = new Date(result.startTime);
    result.endTime = new Date(result.endTime);
    return result as ScanResult;
  });
}

// Initialize on import
initDatabase();

