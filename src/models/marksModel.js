const pool = require('../config/database');

async function create({ studentId, courseId, assessmentTitle, maxMarks, marksObtained }) {
  const [r] = await pool.execute(
    `INSERT INTO marks (student_id, course_id, assessment_title, max_marks, marks_obtained)
     VALUES (?, ?, ?, ?, ?)`,
    [studentId, courseId, assessmentTitle, maxMarks, marksObtained]
  );
  return r.insertId;
}

async function update(id, { assessmentTitle, maxMarks, marksObtained }) {
  const sets = [];
  const vals = [];
  if (assessmentTitle !== undefined) {
    sets.push('assessment_title = ?');
    vals.push(assessmentTitle);
  }
  if (maxMarks !== undefined) {
    sets.push('max_marks = ?');
    vals.push(maxMarks);
  }
  if (marksObtained !== undefined) {
    sets.push('marks_obtained = ?');
    vals.push(marksObtained);
  }
  if (!sets.length) return 0;
  vals.push(id);
  const [r] = await pool.execute(`UPDATE marks SET ${sets.join(', ')} WHERE id = ?`, vals);
  return r.affectedRows;
}

async function deleteMark(id) {
  const [r] = await pool.execute(`DELETE FROM marks WHERE id = ?`, [id]);
  return r.affectedRows;
}

async function listFiltered({ studentId, courseId, offset, limit }) {
  let sql = `SELECT m.*, s.student_code, s.full_name AS student_name, c.code AS course_code, c.title AS course_title
             FROM marks m
             JOIN students s ON s.id = m.student_id
             JOIN courses c ON c.id = m.course_id
             WHERE 1=1`;
  const params = [];
  if (studentId) {
    sql += ` AND m.student_id = ?`;
    params.push(studentId);
  }
  if (courseId) {
    sql += ` AND m.course_id = ?`;
    params.push(courseId);
  }
  sql += ` ORDER BY m.id DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  const [rows] = await pool.execute(sql, params);

  let csql = `SELECT COUNT(*) AS total FROM marks m WHERE 1=1`;
  const cparams = [];
  if (studentId) {
    csql += ` AND m.student_id = ?`;
    cparams.push(studentId);
  }
  if (courseId) {
    csql += ` AND m.course_id = ?`;
    cparams.push(courseId);
  }
  const [crows] = await pool.execute(csql, cparams);
  return { rows, total: crows[0].total };
}

async function analyticsForStudent(studentId) {
  const [rows] = await pool.execute(
    `SELECT m.*, c.code AS course_code, c.title AS course_title
     FROM marks m
     JOIN courses c ON c.id = m.course_id
     WHERE m.student_id = ?`,
    [studentId]
  );
  return rows;
}

async function courseAverages(courseIds) {
  if (!courseIds.length) return [];
  const ph = courseIds.map(() => '?').join(',');
  const [rows] = await pool.execute(
    `SELECT course_id,
            AVG(marks_obtained / NULLIF(max_marks, 0) * 100) AS avg_pct
     FROM marks
     WHERE course_id IN (${ph})
     GROUP BY course_id`,
    courseIds
  );
  return rows;
}

module.exports = { create, update, deleteMark, listFiltered, analyticsForStudent, courseAverages };
