
const Database = require('better-sqlite3');
const path = require('path');

// Try multiple paths to find the DB
const paths = [
    path.join(__dirname, 'backend/database/appointments.db'),
    path.join(__dirname, 'appointments.db')
];

let db;
for (const p of paths) {
    try {
        db = new Database(p, { fileMustExist: true });
        console.log(`Using database at: ${p}`);
        break;
    } catch (e) { }
}

if (!db) {
    console.log("Could not find appointments.db");
    process.exit(1);
}

try {
    const users = db.prepare('SELECT name, email, password FROM User').all();
    if (users.length === 0) {
        console.log("No users found in database.");
    } else {
        users.forEach(u => {
            console.log(`User: ${u.name} | Email: ${u.email} | Password: ${u.password}`);
        });
    }
} catch (err) {
    console.error("Error reading users:", err.message);
}
