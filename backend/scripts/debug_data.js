
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database', 'appointments.db');
const db = new Database(DB_PATH);

try {
    const rows = db.prepare('SELECT id, name, mobile FROM appointments ORDER BY id DESC LIMIT 5').all();
    console.log(JSON.stringify(rows, null, 2));
} catch (e) {
    console.error(e);
}
