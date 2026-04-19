const marksModel = require('../models/marksModel');
const access = require('../utils/access');
const { enrichMarkRow } = require('../utils/grade');
const { parsePagination, meta } = require('../utils/pagination');
const { writeAudit } = require('../utils/audit');
const pool = require('../config/database');

async function list(req, res) {
  const { page, limit, offset } = parsePagination(req.query);
  let courseId = req.query.course_id ? Number(req.query.course_id) : null;
  let studentId = req.query.student_id ? Number(req.query.student_id) : null;

  if (req.auth.role === 'student') {
    studentId = req.auth.studentId;
  } else if (req.auth.role === 'teacher') {
    if (courseId) await access.assertCanManageCourse(req, courseId);
    else {
      const [ids] = await pool.execute(
        `SELECT id FROM courses WHERE teacher_id = ?`,
        [req.auth.teacherId]
      );
      const courseIds = ids.map((r) => r.id);
      if (!courseIds.length) {
        return res.json({ success: true, data: [], pagination: meta(page, limit, 0) });
      }
      const placeholders = courseIds.map(() => '?').join(',');
      const [rows] = await pool.execute(
        `SELECT m.*, s.student_code, s.full_name AS student_name, c.code AS course_code, c.title AS course_title
         FROM marks m
         JOIN students s ON s.id = m.student_id
         JOIN courses c ON c.id = m.course_id
         WHERE m.course_id IN (${placeholders})
         ORDER BY m.id DESC LIMIT ? OFFSET ?`,
        [...courseIds, limit, offset]
      );
      const [crows] = await pool.execute(
        `SELECT COUNT(*) AS total FROM marks WHERE course_id IN (${placeholders})`,
        courseIds
      );
      const enriched = rows.map(enrichMarkRow);
      return res.json({
        success: true,
        data: enriched,
        pagination: meta(page, limit, crows[0].total),
      });
    }
  } else if (req.auth.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Forbidden' });
  }

  const { rows, total } = await marksModel.listFiltered({ studentId, courseId, offset, limit });
  const enriched = rows.map(enrichMarkRow);
  res.json({ success: true, data: enriched, pagination: meta(page, limit, total) });
}

async function create(req, res) {
  const { student_id, course_id, assessment_title, max_marks, marks_obtained } = req.body;
  await access.assertCanManageCourse(req, course_id);
  await access.assertEnrolledStudentInCourse(student_id, course_id);
  const id = await marksModel.create({
    studentId: student_id,
    courseId: course_id,
    assessmentTitle: assessment_title,
    maxMarks: max_marks,
    marksObtained: marks_obtained,
  });
  await writeAudit({
    userId: req.auth.userId,
    action: 'marks_create',
    entityType: 'marks',
    entityId: id,
    ip: req.ip,
  });
  res.status(201).json({ success: true, data: { id } });
}

async function update(req, res) {
  const id = Number(req.params.id);
  const [rows] = await pool.execute(`SELECT course_id FROM marks WHERE id = ?`, [id]);
  if (!rows.length) return res.status(404).json({ success: false, error: 'Not found' });
  await access.assertCanManageCourse(req, rows[0].course_id);
  await marksModel.update(id, {
    assessmentTitle: req.body.assessment_title,
    maxMarks: req.body.max_marks,
    marksObtained: req.body.marks_obtained,
  });
  await writeAudit({
    userId: req.auth.userId,
    action: 'marks_update',
    entityType: 'marks',
    entityId: id,
    ip: req.ip,
  });
  res.json({ success: true });
}

async function remove(req, res) {
  const id = Number(req.params.id);
  const [rows] = await pool.execute(`SELECT course_id FROM marks WHERE id = ?`, [id]);
  if (!rows.length) return res.status(404).json({ success: false, error: 'Not found' });
  await access.assertCanManageCourse(req, rows[0].course_id);
  await marksModel.deleteMark(id);
  await writeAudit({
    userId: req.auth.userId,
    action: 'marks_delete',
    entityType: 'marks',
    entityId: id,
    ip: req.ip,
  });
  res.json({ success: true });
}

module.exports = { list, create, update, remove };
