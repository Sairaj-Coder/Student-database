const courseModel = require('../models/courseModel');
const { parsePagination, meta } = require('../utils/pagination');
const { writeAudit } = require('../utils/audit');

async function list(req, res) {
  const { page, limit, offset } = parsePagination(req.query);
  const q = req.query.q || '';

  if (req.auth.role === 'admin') {
    const { rows, total } = await courseModel.listPaginated(offset, limit, q, null);
    return res.json({ success: true, data: rows, pagination: meta(page, limit, total) });
  }
  if (req.auth.role === 'teacher') {
    const { rows, total } = await courseModel.listPaginated(offset, limit, q, req.auth.teacherId);
    return res.json({ success: true, data: rows, pagination: meta(page, limit, total) });
  }
  if (req.auth.role === 'student') {
    const { rows, total } = await courseModel.listForStudent(req.auth.studentId, offset, limit);
    return res.json({ success: true, data: rows, pagination: meta(page, limit, total) });
  }
  return res.status(403).json({ success: false, error: 'Forbidden' });
}

async function getOne(req, res) {
  const id = Number(req.params.id);
  const row = await courseModel.findById(id);
  if (!row) return res.status(404).json({ success: false, error: 'Course not found' });

  if (req.auth.role === 'admin') {
    return res.json({ success: true, data: row });
  }
  if (req.auth.role === 'teacher' && row.teacher_id === req.auth.teacherId) {
    return res.json({ success: true, data: row });
  }
  if (req.auth.role === 'student') {
    const enrollmentModel = require('../models/enrollmentModel');
    const ok = await enrollmentModel.isEnrolled(req.auth.studentId, id);
    if (!ok) return res.status(403).json({ success: false, error: 'Forbidden' });
    return res.json({ success: true, data: row });
  }
  return res.status(403).json({ success: false, error: 'Forbidden' });
}

async function create(req, res) {
  const { code, title, description, credits, teacher_id } = req.body;
  const id = await courseModel.create({
    code,
    title,
    description,
    credits,
    teacherId: teacher_id || null,
  });
  await writeAudit({
    userId: req.auth.userId,
    action: 'course_create',
    entityType: 'course',
    entityId: id,
    ip: req.ip,
  });
  res.status(201).json({ success: true, data: { id } });
}

async function update(req, res) {
  const id = Number(req.params.id);
  const n = await courseModel.update(id, {
    code: req.body.code,
    title: req.body.title,
    description: req.body.description,
    credits: req.body.credits,
    teacher_id: req.body.teacher_id,
  });
  if (!n) return res.status(404).json({ success: false, error: 'Course not found' });
  await writeAudit({
    userId: req.auth.userId,
    action: 'course_update',
    entityType: 'course',
    entityId: id,
    ip: req.ip,
  });
  res.json({ success: true });
}

async function remove(req, res) {
  const id = Number(req.params.id);
  const n = await courseModel.deleteCourse(id);
  if (!n) return res.status(404).json({ success: false, error: 'Course not found' });
  await writeAudit({
    userId: req.auth.userId,
    action: 'course_delete',
    entityType: 'course',
    entityId: id,
    ip: req.ip,
  });
  res.json({ success: true });
}

module.exports = { list, getOne, create, update, remove };
