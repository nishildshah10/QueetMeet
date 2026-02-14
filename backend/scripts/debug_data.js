
const Database = require('better-sqlite3');
const db = new Database('appointments.db');

try {
    const rows = db.prepare('SELECT id, name, mobile FROM appointments ORDER BY id DESC LIMIT 5').all();
    console.log(JSON.stringify(rows, null, 2));
} catch (e) {
    console.error(e);
}
