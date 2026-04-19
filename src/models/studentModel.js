const pool = require('../config/database');

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT s.*, u.email, u.is_active
     FROM students s JOIN users u ON u.id = s.user_id
     WHERE s.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function findByUserId(userId) {
  const [rows] = await pool.execute(`SELECT * FROM students WHERE user_id = ?`, [userId]);
  return rows[0] || null;
}

async function countAll() {
  const [rows] = await pool.execute(`SELECT COUNT(*) AS c FROM students`);
  return rows[0].c;
}

/**
 * Students enrolled in any course taught by this teacher (distinct).
 */
async function listForTeacher({ teacherId, q, offset, limit }) {
  let sql = `
    SELECT DISTINCT s.id, s.student_code, s.full_name, s.phone, s.dob, s.address, s.profile_photo_path, u.email, u.is_active
    FROM students s
    JOIN users u ON u.id = s.user_id
    JOIN enrollments e ON e.student_id = s.id
    JOIN courses c ON c.id = e.course_id AND c.teacher_id = ?
    WHERE 1=1
  `;
  const params = [teacherId];
  if (q) {
    sql += ` AND (s.full_name LIKE ? OR s.student_code LIKE ? OR u.email LIKE ?) `;
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  sql += ` ORDER BY s.id DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  const [rows] = await pool.execute(sql, params);

  let countSql = `
    SELECT COUNT(DISTINCT s.id) AS total
    FROM students s
    JOIN users u ON u.id = s.user_id
    JOIN enrollments e ON e.student_id = s.id
    JOIN courses c ON c.id = e.course_id AND c.teacher_id = ?
    WHERE 1=1
  `;
  const cparams = [teacherId];
  if (q) {
    countSql += ` AND (s.full_name LIKE ? OR s.student_code LIKE ? OR u.email LIKE ?) `;
    const like = `%${q}%`;
    cparams.push(like, like, like);
  }
  const [crows] = await pool.execute(countSql, cparams);
  return { rows, total: crows[0].total };
}

async function searchAndList({ q, courseId, offset, limit }) {
  let sql = `
    SELECT DISTINCT s.id, s.student_code, s.full_name, s.phone, s.dob, s.address, s.profile_photo_path, u.email, u.is_active
    FROM students s
    JOIN users u ON u.id = s.user_id
  `;
  const params = [];
  if (courseId) {
    sql += ` JOIN enrollments e ON e.student_id = s.id AND e.course_id = ? `;
    params.push(courseId);
  }
  sql += ` WHERE 1=1 `;
  if (q) {
    sql += ` AND (s.full_name LIKE ? OR s.student_code LIKE ? OR u.email LIKE ?) `;
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  sql += ` ORDER BY s.id DESC LIMIT ? OFFSET ? `;
  params.push(limit, offset);
  const [rows] = await pool.execute(sql, params);

  let countSql = `
    SELECT COUNT(DISTINCT s.id) AS total FROM students s
    JOIN users u ON u.id = s.user_id
  `;
  const countParams = [];
  if (courseId) {
    countSql += ` JOIN enrollments e ON e.student_id = s.id AND e.course_id = ? `;
    countParams.push(courseId);
  }
  countSql += ` WHERE 1=1 `;
  if (q) {
    countSql += ` AND (s.full_name LIKE ? OR s.student_code LIKE ? OR u.email LIKE ?) `;
    const like = `%${q}%`;
    countParams.push(like, like, like);
  }
  const [crows] = await pool.execute(countSql, countParams);
  return { rows, total: crows[0].total };
}

async function createWithUser(conn, { email, passwordHash, studentCode, fullName, phone, dob, address }) {
  const [u] = await conn.execute(
    `INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'student')`,
    [email, passwordHash]
  );
  const userId = u.insertId;
  const [s] = await conn.execute(
    `INSERT INTO students (user_id, student_code, full_name, phone, dob, address) VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, studentCode, fullName, phone || null, dob || null, address || null]
  );
  return { userId, studentId: s.insertId };
}

async function updateProfile(id, fields) {
  const allowed = ['full_name', 'phone', 'dob', 'address', 'profile_photo_path'];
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
  const [r] = await pool.execute(`UPDATE students SET ${sets.join(', ')} WHERE id = ?`, vals);
  return r.affectedRows;
}

async function deleteStudent(id) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute(`SELECT user_id FROM students WHERE id = ?`, [id]);
    if (!rows.length) {
      await conn.rollback();
      return false;
    }
    const userId = rows[0].user_id;
    await conn.execute(`DELETE FROM users WHERE id = ?`, [userId]);
    await conn.commit();
    return true;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

module.exports = {
  findById,
  findByUserId,
  countAll,
  listForTeacher,
  searchAndList,
  createWithUser,
  updateProfile,
  deleteStudent,
};
