const pool = require('../config/database');

async function enroll(studentId, courseId) {
  try {
    const [r] = await pool.execute(
      `INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)`,
      [studentId, courseId]
    );
    return { ok: true, id: r.insertId };
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return { ok: false, duplicate: true };
    throw e;
  }
}

async function unenroll(studentId, courseId) {
  const [r] = await pool.execute(`DELETE FROM enrollments WHERE student_id = ? AND course_id = ?`, [studentId, courseId]);
  return r.affectedRows;
}

async function listByCourse(courseId) {
  const [rows] = await pool.execute(
    `SELECT s.id, s.student_code, s.full_name, u.email, e.enrolled_at
     FROM enrollments e
     JOIN students s ON s.id = e.student_id
     JOIN users u ON u.id = s.user_id
     WHERE e.course_id = ?
     ORDER BY s.full_name`,
    [courseId]
  );
  return rows;
}

async function listCoursesForStudent(studentId) {
  const [rows] = await pool.execute(
    `SELECT c.id, c.code, c.title, c.credits, e.enrolled_at, t.full_name AS teacher_name
     FROM enrollments e
     JOIN courses c ON c.id = e.course_id
     LEFT JOIN teachers t ON t.id = c.teacher_id
     WHERE e.student_id = ?
     ORDER BY c.code`,
    [studentId]
  );
  return rows;
}

async function isEnrolled(studentId, courseId) {
  const [rows] = await pool.execute(
    `SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? LIMIT 1`,
    [studentId, courseId]
  );
  return !!rows.length;
}

module.exports = { enroll, unenroll, listByCourse, listCoursesForStudent, isEnrolled };
