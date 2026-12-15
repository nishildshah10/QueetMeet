
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database', 'appointments.db');
const db = new Database(DB_PATH);

try {
    const users = db.prepare('SELECT id, name, email, password FROM User').all();
    if (users.length === 0) {
        console.log('No users found in database.');
    } else {
        console.table(users);
    }
} catch (err) {
    console.error('Error fetching users:', err.message);
    // Try fallback in case table doesn't exist or is different case
    try {
        const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
        console.log('Tables in DB:', tables.map(t => t.name).join(', '));
    } catch (e) {
        console.error('Cannot list tables:', e.message);
    }
}
