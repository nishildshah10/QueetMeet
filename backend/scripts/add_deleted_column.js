
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database', 'appointments.db');
const db = new Database(DB_PATH);

try {
    db.exec("ALTER TABLE appointments ADD COLUMN deleted INTEGER DEFAULT 0");
    console.log("Added 'deleted' column to appointments table.");
} catch (error) {
    if (error.message.includes('duplicate column name')) {
        console.log("'deleted' column already exists.");
    } else {
        console.error("Error adding column:", error);
    }
}
