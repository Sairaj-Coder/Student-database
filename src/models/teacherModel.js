const pool = require('../config/database');

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT t.*, u.email FROM teachers t JOIN users u ON u.id = t.user_id WHERE t.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function findByUserId(userId) {
  const [rows] = await pool.execute(`SELECT * FROM teachers WHERE user_id = ?`, [userId]);
  return rows[0] || null;
}

async function countAll() {
  const [rows] = await pool.execute(`SELECT COUNT(*) AS c FROM teachers`);
  return rows[0].c;
}

async function listPaginated(offset, limit, q) {
  let sql = `SELECT t.id, t.full_name, t.phone, t.department, u.email, u.is_active, t.created_at
             FROM teachers t JOIN users u ON u.id = t.user_id WHERE 1=1`;
  const params = [];
  if (q) {
    sql += ` AND (t.full_name LIKE ? OR u.email LIKE ? OR t.department LIKE ?)`;
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  sql += ` ORDER BY t.id DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  const [rows] = await pool.execute(sql, params);

  let csql = `SELECT COUNT(*) AS total FROM teachers t JOIN users u ON u.id = t.user_id WHERE 1=1`;
  const cparams = [];
  if (q) {
    csql += ` AND (t.full_name LIKE ? OR u.email LIKE ? OR t.department LIKE ?)`;
    const like = `%${q}%`;
    cparams.push(like, like, like);
  }
  const [crows] = await pool.execute(csql, cparams);
  return { rows, total: crows[0].total };
}

async function createWithUser(conn, { email, passwordHash, fullName, phone, department }) {
  const [u] = await conn.execute(
    `INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'teacher')`,
    [email, passwordHash]
  );
  const userId = u.insertId;
  const [t] = await conn.execute(
    `INSERT INTO teachers (user_id, full_name, phone, department) VALUES (?, ?, ?, ?)`,
    [userId, fullName, phone || null, department || null]
  );
  return { userId, teacherId: t.insertId };
}

async function updateTeacher(id, fields) {
  const allowed = ['full_name', 'phone', 'department'];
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
  const [r] = await pool.execute(`UPDATE teachers SET ${sets.join(', ')} WHERE id = ?`, vals);
  return r.affectedRows;
}

async function deleteTeacher(id) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute(`SELECT user_id FROM teachers WHERE id = ?`, [id]);
    if (!rows.length) {
      await conn.rollback();
      return false;
    }
    await conn.execute(`DELETE FROM users WHERE id = ?`, [rows[0].user_id]);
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
  listPaginated,
  createWithUser,
  updateTeacher,
  deleteTeacher,
};
