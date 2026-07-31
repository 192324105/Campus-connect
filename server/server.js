const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Helper logging
function logAudit(actor_email, action) {
  try {
    const stmt = db.prepare('INSERT INTO audit_logs (actor_email, action) VALUES (?, ?)');
    stmt.run(actor_email, action);
  } catch (err) {
    console.error('Audit Log Error:', err.message);
  }
}

// ----------------------------------------------------
// Health Check Endpoint
// ----------------------------------------------------
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'CampusConnect SQLite API Server',
    timestamp: new Date().toISOString()
  });
});

// ----------------------------------------------------
// Authentication Routes
// ----------------------------------------------------
app.post('/api/auth/login', (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const stmt = db.prepare('SELECT * FROM users WHERE email = ? AND password = ?');
    const user = stmt.get(email, password);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (role && user.role !== role) {
      return res.status(403).json({ error: `Account exists but role is ${user.role}, not ${role}` });
    }

    logAudit(email, `User Logged In as ${user.role}`);
    const { password: _, ...userWithoutPassword } = user;
    res.json({ success: true, user: userWithoutPassword });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role, department } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Name, email, password, and role are required' });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO users (name, email, password, role, department)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(name, email, password, role, department || 'Computer Science');
    
    logAudit(email, `New ${role} Registered: ${name}`);

    const newStmt = db.prepare('SELECT id, name, email, role, department, status FROM users WHERE id = ?');
    const newUser = newStmt.get(result.lastInsertRowid);
    res.status(201).json({ success: true, user: newUser });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// Faculty Directory & Live Status Routes
// ----------------------------------------------------
app.get('/api/faculty', (req, res) => {
  try {
    const stmt = db.prepare("SELECT id, name, email, role, department, cabin_block, cabin_room, status, status_note, rating FROM users WHERE role = 'teacher' ORDER BY name ASC");
    const faculty = stmt.all();
    res.json({ faculty });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/faculty/:id/status', (req, res) => {
  const teacherId = req.params.id;
  const { status, status_note, cabin_block, cabin_room } = req.body;

  try {
    const stmt = db.prepare(`
      UPDATE users 
      SET status = COALESCE(?, status),
          status_note = COALESCE(?, status_note),
          cabin_block = COALESCE(?, cabin_block),
          cabin_room = COALESCE(?, cabin_room)
      WHERE id = ? AND role = 'teacher'
    `);
    stmt.run(status, status_note, cabin_block, cabin_room, teacherId);

    const getStmt = db.prepare('SELECT id, name, email, role, department, cabin_block, cabin_room, status, status_note FROM users WHERE id = ?');
    const updatedTeacher = getStmt.get(teacherId);

    if (updatedTeacher) {
      logAudit(updatedTeacher.email, `Teacher Updated Status to ${status}`);
    }

    res.json({ success: true, teacher: updatedTeacher });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// Consultation Request Routes
// ----------------------------------------------------
app.get('/api/requests', (req, res) => {
  const { student_email, teacher_id } = req.query;

  try {
    let query = 'SELECT * FROM requests';
    const params = [];

    if (student_email) {
      query += ' WHERE student_email = ?';
      params.push(student_email);
    } else if (teacher_id) {
      query += ' WHERE teacher_id = ?';
      params.push(teacher_id);
    }

    query += ' ORDER BY id DESC';

    const stmt = db.prepare(query);
    const requests = stmt.all(...params);
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/requests', (req, res) => {
  const { student_name, student_email, teacher_id, teacher_name, topic, date, time_slot } = req.body;

  if (!student_name || !student_email || !teacher_id || !topic || !time_slot) {
    return res.status(400).json({ error: 'Missing required booking fields' });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO requests (student_name, student_email, teacher_id, teacher_name, topic, date, time_slot)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      student_name,
      student_email,
      teacher_id,
      teacher_name || 'Faculty Member',
      topic,
      date || new Date().toISOString().split('T')[0],
      time_slot
    );

    logAudit(student_email, `Submitted Consultation Request to ${teacher_name} for ${time_slot}`);

    const getStmt = db.prepare('SELECT * FROM requests WHERE id = ?');
    const newRequest = getStmt.get(result.lastInsertRowid);
    res.status(201).json({ success: true, request: newRequest });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/requests/:id/status', (req, res) => {
  const requestId = req.params.id;
  const { status, teacher_note } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }

  try {
    const stmt = db.prepare('UPDATE requests SET status = ?, teacher_note = COALESCE(?, teacher_note) WHERE id = ?');
    stmt.run(status, teacher_note, requestId);

    const getStmt = db.prepare('SELECT * FROM requests WHERE id = ?');
    const updatedRequest = getStmt.get(requestId);

    if (updatedRequest) {
      logAudit(updatedRequest.teacher_name, `Updated Request ID ${requestId} Status to ${status}`);
    }

    res.json({ success: true, request: updatedRequest });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// Admin Control Routes
// ----------------------------------------------------
app.get('/api/admin/users', (req, res) => {
  try {
    const stmt = db.prepare('SELECT id, name, email, role, department, status, created_at FROM users ORDER BY id ASC');
    const users = stmt.all();
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/users/:id', (req, res) => {
  const userId = req.params.id;
  const { role, department, status } = req.body;

  try {
    const stmt = db.prepare('UPDATE users SET role = COALESCE(?, role), department = COALESCE(?, department), status = COALESCE(?, status) WHERE id = ?');
    stmt.run(role, department, status, userId);

    const getStmt = db.prepare('SELECT id, name, email, role, department, status FROM users WHERE id = ?');
    const user = getStmt.get(userId);

    logAudit('admin@college.edu', `Admin updated user ID ${userId} role/status to ${role || status}`);

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/logs', (req, res) => {
  try {
    const stmt = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 50');
    const logs = stmt.all();
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(` CampusConnect Backend Server running on http://localhost:${PORT}`);
  console.log(` SQLite Database Connected: server/database/campusconnect.db`);
  console.log(`================================================================`);
});
