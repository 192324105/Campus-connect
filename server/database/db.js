const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'campusconnect.db');
const db = new DatabaseSync(dbPath);

// Enable WAL mode for high performance
db.exec('PRAGMA journal_mode = WAL;');

// Initialize Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT CHECK(role IN ('student', 'teacher', 'admin')) NOT NULL,
    department TEXT DEFAULT 'Computer Science',
    cabin_block TEXT DEFAULT 'RB',
    cabin_room TEXT DEFAULT 'Room 304',
    status TEXT DEFAULT 'Available',
    status_note TEXT DEFAULT 'Free for consultations',
    rating REAL DEFAULT 4.8,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_name TEXT NOT NULL,
    student_email TEXT NOT NULL,
    teacher_id INTEGER NOT NULL,
    teacher_name TEXT NOT NULL,
    topic TEXT NOT NULL,
    date TEXT NOT NULL,
    time_slot TEXT NOT NULL,
    status TEXT CHECK(status IN ('pending', 'accepted', 'declined', 'cancelled')) DEFAULT 'pending',
    teacher_note TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_email TEXT NOT NULL,
    action TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed Initial Users if database is empty
const userCountStmt = db.prepare('SELECT COUNT(*) as count FROM users');
const userCount = userCountStmt.get().count;

if (userCount === 0) {
  console.log('Seeding initial CampusConnect users into SQLite database...');

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password, role, department, cabin_block, cabin_room, status, status_note, rating)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Demo Students
  insertUser.run('Ananya Rao', 'ananya.rao@college.edu', 'password123', 'student', 'Computer Science', '', '', 'Available', '', 0);
  insertUser.run('Rohan Verma', 'rohan.v@college.edu', 'password123', 'student', 'Electronics', '', '', 'Available', '', 0);

  // Demo Teachers
  insertUser.run('Dr. Vikram Sharma', 'vikram.sharma@college.edu', 'password123', 'teacher', 'Computer Science', 'RB', 'Room 304', 'Available', 'Free for doubts & project guidance', 4.9);
  insertUser.run('Prof. Meera Nair', 'meera.nair@college.edu', 'password123', 'teacher', 'Electronics', 'Scad', 'Room 108', 'Office Hours', 'Holding open office hours for 3rd semester', 4.7);
  insertUser.run('Dr. Rajesh Gupta', 'rajesh.gupta@college.edu', 'password123', 'teacher', 'Computer Science', 'Sail', 'Room 201', 'Busy', 'In Department Meeting until 4 PM', 4.8);
  insertUser.run('Prof. Anita Desai', 'anita.desai@college.edu', 'password123', 'teacher', 'AHS', 'AHS', 'Room 402', 'Available', 'In cabin for project evaluations', 4.9);

  // Demo Admin
  insertUser.run('Master Administrator', 'admin@college.edu', 'adminpass123', 'admin', 'Administration', 'Admin Tower', 'Suite 501', 'Available', 'System Master Control Active', 5.0);

  console.log('SQLite database seeded successfully.');
}

module.exports = db;
