
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database', 'appointments.db');
const db = new Database(DB_PATH);

try {
    console.log('Adding cancellation_token column...');
    db.prepare('ALTER TABLE appointments ADD COLUMN cancellation_token TEXT').run();

    console.log('Updating existing records with new UUIDs...');
    // Manually generate a simple token for existing records since we can't use node uuid easily in SQL
    const appointments = db.prepare('SELECT id FROM appointments').all();
    for (const appt of appointments) {
        // simple random token fallback
        const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
        db.prepare('UPDATE appointments SET cancellation_token = ? WHERE id = ?').run(token, appt.id);
    }
} catch (e) {
    if (e.message.includes('duplicate column name')) {
        console.log('Column cancellation_token already exists.');
    } else {
        console.error('Error migrating:', e);
    }
}

console.log('Database migration complete.');
