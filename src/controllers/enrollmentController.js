const enrollmentModel = require('../models/enrollmentModel');
const access = require('../utils/access');
const { writeAudit } = require('../utils/audit');

async function listCourseStudents(req, res) {
  const courseId = Number(req.params.courseId);
  await access.assertCanManageCourse(req, courseId);
  const rows = await enrollmentModel.listByCourse(courseId);
  res.json({ success: true, data: rows });
}

async function enroll(req, res) {
  const courseId = Number(req.params.courseId);
  const studentId = Number(req.body.student_id);
  await access.assertCanManageCourse(req, courseId);
  const result = await enrollmentModel.enroll(studentId, courseId);
  if (result.duplicate) {
    return res.status(409).json({ success: false, error: 'Already enrolled' });
  }
  await writeAudit({
    userId: req.auth.userId,
    action: 'enrollment_add',
    entityType: 'enrollment',
    entityId: result.id,
    details: { studentId, courseId },
    ip: req.ip,
  });
  res.status(201).json({ success: true, data: { id: result.id } });
}

async function unenroll(req, res) {
  const courseId = Number(req.params.courseId);
  const studentId = Number(req.params.studentId);
  await access.assertCanManageCourse(req, courseId);
  const n = await enrollmentModel.unenroll(studentId, courseId);
  if (!n) return res.status(404).json({ success: false, error: 'Enrollment not found' });
  await writeAudit({
    userId: req.auth.userId,
    action: 'enrollment_remove',
    entityType: 'enrollment',
    entityId: null,
    details: { studentId, courseId },
    ip: req.ip,
  });
  res.json({ success: true });
}

module.exports = { listCourseStudents, enroll, unenroll };
