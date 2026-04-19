const pool = require('../config/database');

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT c.*, t.full_name AS teacher_name
     FROM courses c
     LEFT JOIN teachers t ON t.id = c.teacher_id
     WHERE c.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function countAll() {
  const [rows] = await pool.execute(`SELECT COUNT(*) AS c FROM courses`);
  return rows[0].c;
}

async function listPaginated(offset, limit, q, teacherId) {
  let sql = `
    SELECT c.*, t.full_name AS teacher_name
    FROM courses c
    LEFT JOIN teachers t ON t.id = c.teacher_id
    WHERE 1=1
  `;
  const params = [];
  if (teacherId != null) {
    sql += ` AND c.teacher_id = ?`;
    params.push(teacherId);
  }
  if (q) {
    sql += ` AND (c.title LIKE ? OR c.code LIKE ?)`;
    const like = `%${q}%`;
    params.push(like, like);
  }
  sql += ` ORDER BY c.id DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  const [rows] = await pool.execute(sql, params);

  let csql = `
    SELECT COUNT(*) AS total FROM courses c WHERE 1=1
  `;
  const cparams = [];
  if (teacherId != null) {
    csql += ` AND c.teacher_id = ?`;
    cparams.push(teacherId);
  }
  if (q) {
    csql += ` AND (c.title LIKE ? OR c.code LIKE ?)`;
    const like = `%${q}%`;
    cparams.push(like, like);
  }
  const [crows] = await pool.execute(csql, cparams);
  return { rows, total: crows[0].total };
}

async function create({ code, title, description, credits, teacherId }) {
  const [r] = await pool.execute(
    `INSERT INTO courses (code, title, description, credits, teacher_id) VALUES (?, ?, ?, ?, ?)`,
    [code, title, description || null, credits ?? 3, teacherId || null]
  );
  return r.insertId;
}

async function update(id, fields) {
  const allowed = ['code', 'title', 'description', 'credits', 'teacher_id'];
  const sets = [];
  const vals = [];
  for (const k of allowed) {
    if (fields[k] !== undefined) {
      sets.push(`${k} = ?`);
      vals.push(fields[k]);
    }
  }
  if (!sets.length) return 0;
  vals.push(id);
  const [r] = await pool.execute(`UPDATE courses SET ${sets.join(', ')} WHERE id = ?`, vals);
  return r.affectedRows;
}

async function deleteCourse(id) {
  const [r] = await pool.execute(`DELETE FROM courses WHERE id = ?`, [id]);
  return r.affectedRows;
}

async function listForStudent(studentId, offset, limit) {
  const [rows] = await pool.execute(
    `SELECT c.*, t.full_name AS teacher_name, e.enrolled_at
     FROM enrollments e
     JOIN courses c ON c.id = e.course_id
     LEFT JOIN teachers t ON t.id = c.teacher_id
     WHERE e.student_id = ?
     ORDER BY c.code
     LIMIT ? OFFSET ?`,
    [studentId, limit, offset]
  );
  const [crows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM enrollments WHERE student_id = ?`,
    [studentId]
  );
  return { rows, total: crows[0].total };
}

module.exports = { findById, countAll, listPaginated, create, update, deleteCourse, listForStudent };
