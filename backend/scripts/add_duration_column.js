
const Database = require('better-sqlite3');
const db = new Database('appointments.db');

try {
    db.exec("ALTER TABLE appointments ADD COLUMN duration INTEGER DEFAULT 30");
    console.log("Added 'duration' column to appointments table.");
} catch (err) {
    if (err.message.includes('duplicate column name')) {
        console.log("'duration' column already exists.");
    } else {
        console.error("Error adding column:", err);
    }
}
