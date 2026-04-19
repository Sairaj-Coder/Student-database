const pool = require('../config/database');

async function findByEmail(email) {
  const [rows] = await pool.execute(
    `SELECT u.id, u.email, u.password_hash, u.role, u.is_active,
            s.id AS student_id, t.id AS teacher_id
     FROM users u
     LEFT JOIN students s ON s.user_id = u.id
     LEFT JOIN teachers t ON t.user_id = u.id
     WHERE u.email = ?`,
    [email]
  );
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT u.id, u.email, u.role, u.is_active,
            s.id AS student_id, t.id AS teacher_id
     FROM users u
     LEFT JOIN students s ON s.user_id = u.id
     LEFT JOIN teachers t ON t.user_id = u.id
     WHERE u.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function countAll() {
  const [rows] = await pool.execute(`SELECT COUNT(*) AS c FROM users`);
  return rows[0].c;
}

async function listPaginated(offset, limit) {
  const [rows] = await pool.execute(
    `SELECT u.id, u.email, u.role, u.is_active, u.created_at,
            s.student_code, s.full_name AS student_name,
            t.full_name AS teacher_name
     FROM users u
     LEFT JOIN students s ON s.user_id = u.id
     LEFT JOIN teachers t ON t.user_id = u.id
     ORDER BY u.id
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  const [c] = await pool.execute(`SELECT COUNT(*) AS total FROM users`);
  return { rows, total: c[0].total };
}

module.exports = { findByEmail, findById, countAll, listPaginated };
