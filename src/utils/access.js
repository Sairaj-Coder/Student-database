const courseModel = require('../models/courseModel');
const enrollmentModel = require('../models/enrollmentModel');

function forbidden(msg = 'Forbidden') {
  const e = new Error(msg);
  e.status = 403;
  return e;
}

async function teacherTeachesCourse(teacherId, courseId) {
  const c = await courseModel.findById(courseId);
  if (!c) return { ok: false, course: null };
  if (c.teacher_id === teacherId) return { ok: true, course: c };
  return { ok: false, course: c };
}

async function teacherHasStudent(teacherId, studentId) {
  const pool = require('../config/database');
  const [rows] = await pool.execute(
    `SELECT s.id FROM students s
     JOIN enrollments e ON e.student_id = s.id
     JOIN courses c ON c.id = e.course_id AND c.teacher_id = ?
     WHERE s.id = ?
     LIMIT 1`,
    [teacherId, studentId]
  );
  return rows.length > 0;
}

async function assertCanViewStudent(req, studentId) {
  if (req.auth.role === 'admin') return;
  if (req.auth.role === 'student' && req.auth.studentId === studentId) return;
  if (req.auth.role === 'teacher') {
    const ok = await teacherHasStudent(req.auth.teacherId, studentId);
    if (ok) return;
  }
  throw forbidden();
}

async function assertCanManageCourse(req, courseId) {
  if (req.auth.role === 'admin') return;
  if (req.auth.role === 'teacher') {
    const { ok } = await teacherTeachesCourse(req.auth.teacherId, courseId);
    if (ok) return;
  }
  throw forbidden();
}

async function assertEnrolledStudentInCourse(studentId, courseId) {
  const ok = await enrollmentModel.isEnrolled(studentId, courseId);
  if (!ok) {
    const e = new Error('Student is not enrolled in this course');
    e.status = 400;
    throw e;
  }
}

module.exports = {
  forbidden,
  teacherTeachesCourse,
  teacherHasStudent,
  assertCanViewStudent,
  assertCanManageCourse,
  assertEnrolledStudentInCourse,
};
