const bcrypt = require('bcryptjs');
const { signPayload } = require('../config/jwt');
const userModel = require('../models/userModel');
const { writeAudit } = require('../utils/audit');

/**
 * Validates credentials and returns a JWT plus role flags for the UI.
 */
async function login(req, res) {
  const { email, password } = req.body;
  const user = await userModel.findByEmail(email);
  if (!user || !user.is_active) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
  const token = signPayload({
    sub: user.id,
    role: user.role,
    studentId: user.student_id || null,
    teacherId: user.teacher_id || null,
  });
  await writeAudit({
    userId: user.id,
    action: 'login',
    entityType: 'user',
    entityId: user.id,
    ip: req.ip,
  });
  res.json({
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        studentId: user.student_id,
        teacherId: user.teacher_id,
      },
    },
  });
}

async function me(req, res) {
  const row = await userModel.findById(req.auth.userId);
  if (!row) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }
  res.json({
    success: true,
    data: {
      id: row.id,
      email: row.email,
      role: row.role,
      studentId: row.student_id,
      teacherId: row.teacher_id,
    },
  });
}

module.exports = { login, me };
