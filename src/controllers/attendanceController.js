const attendanceModel = require('../models/attendanceModel');
const access = require('../utils/access');
const { parsePagination, meta } = require('../utils/pagination');
const { writeAudit } = require('../utils/audit');

async function report(req, res) {
  const { page, limit, offset } = parsePagination(req.query);
  let courseId = req.query.course_id ? Number(req.query.course_id) : null;
  let studentId = req.query.student_id ? Number(req.query.student_id) : null;
  const from = req.query.from || null;
  const to = req.query.to || null;

  let teacherId = null;
  if (req.auth.role === 'student') {
    studentId = req.auth.studentId;
  } else if (req.auth.role === 'teacher') {
    teacherId = req.auth.teacherId;
    if (courseId) {
      await access.assertCanManageCourse(req, courseId);
    }
  } else if (req.auth.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Forbidden' });
  }

  const { rows, total } = await attendanceModel.report({
    courseId,
    studentId,
    from,
    to,
    offset,
    limit,
    teacherId,
  });
  res.json({ success: true, data: rows, pagination: meta(page, limit, total) });
}

async function mark(req, res) {
  const { student_id, course_id, attendance_date, status, notes } = req.body;
  await access.assertCanManageCourse(req, course_id);
  await access.assertEnrolledStudentInCourse(student_id, course_id);
  await attendanceModel.upsert({
    studentId: student_id,
    courseId: course_id,
    date: attendance_date,
    status,
    recordedByUserId: req.auth.userId,
    notes,
  });
  await writeAudit({
    userId: req.auth.userId,
    action: 'attendance_mark',
    entityType: 'attendance',
    entityId: `${student_id}:${course_id}:${attendance_date}`,
    details: { status },
    ip: req.ip,
  });
  res.json({ success: true });
}

module.exports = { report, mark };
