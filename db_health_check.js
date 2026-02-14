
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(process.cwd(), 'backend', 'database', 'appointments.db');
console.log('Targeting DB at:', DB_PATH);

const db = new Database(DB_PATH);

try {
    // Create User table
    db.exec(`
    CREATE TABLE IF NOT EXISTS User (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'USER',
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
    console.log("✅ User table ensured in backend/database/appointments.db");

    // Add duration column if missing from appointments table
    try {
        db.exec("ALTER TABLE appointments ADD COLUMN duration INTEGER DEFAULT 30");
        console.log("✅ Added 'duration' column to appointments table.");
    } catch (e) { }

} catch (err) {
    console.error("❌ Error:", err);
}
