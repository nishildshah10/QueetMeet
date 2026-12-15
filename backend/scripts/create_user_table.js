
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database', 'appointments.db');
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
    console.log("User table created.");

    // Seed a demo user
    const demoEmail = 'user@example.com';
    const existing = db.prepare('SELECT * FROM User WHERE email = ?').get(demoEmail);

    if (!existing) {
        db.prepare('INSERT INTO User (name, email, password, role) VALUES (?, ?, ?, ?)').run(
            'Demo User',
            demoEmail,
            'password123',
            'USER'
        );
        console.log("Demo user created: user@example.com / password123");
    } else {
        console.log("Demo user already exists.");
    }

} catch (err) {
    console.error("Error creating User table:", err);
}
