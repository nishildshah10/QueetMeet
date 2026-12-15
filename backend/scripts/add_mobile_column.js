
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database', 'appointments.db');
const db = new Database(DB_PATH);

try {
    db.exec("ALTER TABLE appointments ADD COLUMN mobile TEXT");
    console.log("Added 'mobile' column to appointments table.");
} catch (err) {
    if (err.message.includes('duplicate column name')) {
        console.log("'mobile' column already exists.");
    } else {
        console.error("Error adding column:", err);
    }
}
