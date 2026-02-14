
const Database = require('better-sqlite3');
const db = new Database('appointments.db');

try {
    const users = db.prepare('SELECT id, name, email, password, role FROM User').all();
    if (users.length === 0) {
        console.log("No users found.");
    } else {
        console.log("Registered Users:");
        console.table(users);
    }
} catch (err) {
    console.error(err);
}
