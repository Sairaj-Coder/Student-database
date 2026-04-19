const bcrypt = require('bcryptjs');
const path = require('path');
const pool = require('../config/database');
const studentModel = require('../models/studentModel');
const { parsePagination, meta } = require('../utils/pagination');
const { writeAudit } = require('../utils/audit');
const access = require('../utils/access');

async function list(req, res) {
  const { page, limit, offset } = parsePagination(req.query);
  const q = req.query.q || '';
  const courseId = req.query.course_id ? Number(req.query.course_id) : null;

  if (req.auth.role === 'admin') {
    const { rows, total } = await studentModel.searchAndList({ q, courseId, offset, limit });
    return res.json({ success: true, data: rows, pagination: meta(page, limit, total) });
  }
  if (req.auth.role === 'teacher') {
    const { rows, total } = await studentModel.listForTeacher({
      teacherId: req.auth.teacherId,
      q,
      offset,
      limit,
    });
    return res.json({ success: true, data: rows, pagination: meta(page, limit, total) });
  }
  return res.status(403).json({ success: false, error: 'Forbidden' });
}

async function getOne(req, res) {
  const id = Number(req.params.id);
  const row = await studentModel.findById(id);
  if (!row) return res.status(404).json({ success: false, error: 'Student not found' });
  await access.assertCanViewStudent(req, id);
  res.json({ success: true, data: row });
}

async function create(req, res) {
  const { email, password, student_code, full_name, phone, dob, address } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const hash = await bcrypt.hash(password, 12);
    const { userId, studentId } = await studentModel.createWithUser(conn, {
      email,
      passwordHash: hash,
      studentCode: student_code,
      fullName: full_name,
      phone,
      dob,
      address,
    });
    await conn.commit();
    await writeAudit({
      userId: req.auth.userId,
      action: 'student_create',
      entityType: 'student',
      entityId: studentId,
      details: { email, student_code },
      ip: req.ip,
    });
    res.status(201).json({ success: true, data: { id: studentId, user_id: userId } });
  } catch (e) {
    await conn.rollback();
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, error: 'Email or student code already exists' });
    }
    throw e;
  } finally {
    conn.release();
  }
}

async function update(req, res) {
  const id = Number(req.params.id);
  const existing = await studentModel.findById(id);
  if (!existing) return res.status(404).json({ success: false, error: 'Student not found' });

  if (req.auth.role === 'student' && req.auth.studentId !== id) {
    return res.status(403).json({ success: false, error: 'Forbidden' });
  }
  if (req.auth.role === 'student') {
    const { full_name, phone, address, dob } = req.body;
    await studentModel.updateProfile(id, { full_name, phone, address, dob });
    await writeAudit({
      userId: req.auth.userId,
      action: 'student_self_update',
      entityType: 'student',
      entityId: id,
      ip: req.ip,
    });
    return res.json({ success: true });
  }
  if (req.auth.role === 'admin') {
    const { full_name, phone, address, dob } = req.body;
    await studentModel.updateProfile(id, { full_name, phone, address, dob });
    await writeAudit({
      userId: req.auth.userId,
      action: 'student_update',
      entityType: 'student',
      entityId: id,
      ip: req.ip,
    });
    return res.json({ success: true });
  }
  return res.status(403).json({ success: false, error: 'Forbidden' });
}

async function remove(req, res) {
  const id = Number(req.params.id);
  const ok = await studentModel.deleteStudent(id);
  if (!ok) return res.status(404).json({ success: false, error: 'Student not found' });
  await writeAudit({
    userId: req.auth.userId,
    action: 'student_delete',
    entityType: 'student',
    entityId: id,
    ip: req.ip,
  });
  res.json({ success: true });
}

async function uploadPhoto(req, res) {
  const id = Number(req.params.id);
  const existing = await studentModel.findById(id);
  if (!existing) return res.status(404).json({ success: false, error: 'Student not found' });
  if (req.auth.role === 'student' && req.auth.studentId !== id) {
    return res.status(403).json({ success: false, error: 'Forbidden' });
  }
  if (req.auth.role === 'teacher') {
    const ok = await access.teacherHasStudent(req.auth.teacherId, id);
    if (!ok) return res.status(403).json({ success: false, error: 'Forbidden' });
  }
  if (!req.file) return res.status(400).json({ success: false, error: 'File required' });
  const rel = path.join('profiles', req.file.filename).replace(/\\/g, '/');
  await studentModel.updateProfile(id, { profile_photo_path: rel });
  await writeAudit({
    userId: req.auth.userId,
    action: 'student_photo',
    entityType: 'student',
    entityId: id,
    ip: req.ip,
  });
  res.json({ success: true, data: { profile_photo_path: rel } });
}

module.exports = { list, getOne, create, update, remove, uploadPhoto };
