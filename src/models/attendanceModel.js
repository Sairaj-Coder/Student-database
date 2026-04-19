const pool = require('../config/database');

async function upsert({ studentId, courseId, date, status, recordedByUserId, notes }) {
  const [r] = await pool.execute(
    `INSERT INTO attendance (student_id, course_id, attendance_date, status, recorded_by_user_id, notes)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE status = VALUES(status), recorded_by_user_id = VALUES(recorded_by_user_id), notes = VALUES(notes)`,
    [studentId, courseId, date, status, recordedByUserId, notes || null]
  );
  return r.insertId || r.affectedRows;
}

async function report({ courseId, studentId, from, to, offset, limit, teacherId }) {
  let sql = `
    SELECT a.*, s.student_code, s.full_name AS student_name, c.code AS course_code, c.title AS course_title
    FROM attendance a
    JOIN students s ON s.id = a.student_id
    JOIN courses c ON c.id = a.course_id
    WHERE 1=1
  `;
  const params = [];
  if (teacherId != null) {
    sql += ` AND c.teacher_id = ?`;
    params.push(teacherId);
  }
  if (courseId) {
    sql += ` AND a.course_id = ?`;
    params.push(courseId);
  }
  if (studentId) {
    sql += ` AND a.student_id = ?`;
    params.push(studentId);
  }
  if (from) {
    sql += ` AND a.attendance_date >= ?`;
    params.push(from);
  }
  if (to) {
    sql += ` AND a.attendance_date <= ?`;
    params.push(to);
  }
  sql += ` ORDER BY a.attendance_date DESC, s.full_name LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  const [rows] = await pool.execute(sql, params);

  let csql = `
    SELECT COUNT(*) AS total FROM attendance a
    JOIN courses c ON c.id = a.course_id
    WHERE 1=1
  `;
  const cparams = [];
  if (teacherId != null) {
    csql += ` AND c.teacher_id = ?`;
    cparams.push(teacherId);
  }
  if (courseId) {
    csql += ` AND a.course_id = ?`;
    cparams.push(courseId);
  }
  if (studentId) {
    csql += ` AND a.student_id = ?`;
    cparams.push(studentId);
  }
  if (from) {
    csql += ` AND a.attendance_date >= ?`;
    cparams.push(from);
  }
  if (to) {
    csql += ` AND a.attendance_date <= ?`;
    cparams.push(to);
  }
  const [crows] = await pool.execute(csql, cparams);
  return { rows, total: crows[0].total };
}

async function statsForCourses(courseIds) {
  if (!courseIds.length) return [];
  const placeholders = courseIds.map(() => '?').join(',');
  const [rows] = await pool.execute(
    `SELECT course_id,
            SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present_count,
            SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
            COUNT(*) AS total
     FROM attendance
     WHERE course_id IN (${placeholders})
     GROUP BY course_id`,
    courseIds
  );
  return rows;
}

async function overallPresentRatio() {
  const [rows] = await pool.execute(
    `SELECT
       SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present_count,
       COUNT(*) AS total
     FROM attendance`
  );
  const r = rows[0];
  if (!r.total) return 0;
  return Number((100 * (r.present_count / r.total)).toFixed(2));
}

module.exports = { upsert, report, statsForCourses, overallPresentRatio };
