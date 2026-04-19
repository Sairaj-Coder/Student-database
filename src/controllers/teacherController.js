const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const teacherModel = require('../models/teacherModel');
const { parsePagination, meta } = require('../utils/pagination');
const { writeAudit } = require('../utils/audit');

async function list(req, res) {
  const { page, limit, offset } = parsePagination(req.query);
  const { rows, total } = await teacherModel.listPaginated(offset, limit, req.query.q || '');
  res.json({ success: true, data: rows, pagination: meta(page, limit, total) });
}

async function getOne(req, res) {
  const id = Number(req.params.id);
  const row = await teacherModel.findById(id);
  if (!row) return res.status(404).json({ success: false, error: 'Teacher not found' });
  if (req.auth.role === 'teacher' && req.auth.teacherId !== id) {
    return res.status(403).json({ success: false, error: 'Forbidden' });
  }
  res.json({ success: true, data: row });
}

async function create(req, res) {
  const { email, password, full_name, phone, department } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const hash = await bcrypt.hash(password, 12);
    const { userId, teacherId } = await teacherModel.createWithUser(conn, {
      email,
      passwordHash: hash,
      fullName: full_name,
      phone,
      department,
    });
    await conn.commit();
    await writeAudit({
      userId: req.auth.userId,
      action: 'teacher_create',
      entityType: 'teacher',
      entityId: teacherId,
      details: { email },
      ip: req.ip,
    });
    res.status(201).json({ success: true, data: { id: teacherId, user_id: userId } });
  } catch (e) {
    await conn.rollback();
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, error: 'Email already exists' });
    }
    throw e;
  } finally {
    conn.release();
  }
}

async function update(req, res) {
  const id = Number(req.params.id);
  const n = await teacherModel.updateTeacher(id, {
    full_name: req.body.full_name,
    phone: req.body.phone,
    department: req.body.department,
  });
  if (!n) return res.status(404).json({ success: false, error: 'Teacher not found' });
  await writeAudit({
    userId: req.auth.userId,
    action: 'teacher_update',
    entityType: 'teacher',
    entityId: id,
    ip: req.ip,
  });
  res.json({ success: true });
}

async function remove(req, res) {
  const id = Number(req.params.id);
  const ok = await teacherModel.deleteTeacher(id);
  if (!ok) return res.status(404).json({ success: false, error: 'Teacher not found' });
  await writeAudit({
    userId: req.auth.userId,
    action: 'teacher_delete',
    entityType: 'teacher',
    entityId: id,
    ip: req.ip,
  });
  res.json({ success: true });
}

module.exports = { list, getOne, create, update, remove };
