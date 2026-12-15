
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

let db: any;

// Absolute path to the database file in the new structure
const ROOT_DB_PATH = path.join(process.cwd(), 'backend', 'database', 'appointments.db');
const BACKEND_DB_PATH = path.join(process.cwd(), 'database', 'appointments.db');

if (!(global as any).db) {
    try {
        const resolvedPath = fs.existsSync(ROOT_DB_PATH) ? ROOT_DB_PATH : BACKEND_DB_PATH;
        (global as any).db = new Database(resolvedPath);
        (global as any).db.pragma('journal_mode = WAL');
    } catch (e) {
        // Fallback to root just in case during migration
        const FALLBACK_PATH = path.join(process.cwd(), 'appointments.db');
        try {
            (global as any).db = new Database(FALLBACK_PATH);
            (global as any).db.pragma('journal_mode = WAL');
        } catch (err) {
            // Last resort
            (global as any).db = new Database('appointments.db');
            (global as any).db.pragma('journal_mode = WAL');
        }
    }
}

db = (global as any).db;

export default db;


