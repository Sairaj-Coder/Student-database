const pool = require('../config/database');

async function listPaginated(offset, limit) {
  const [rows] = await pool.execute(
    `SELECT a.*, u.email AS user_email
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.id DESC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  const [c] = await pool.execute(`SELECT COUNT(*) AS total FROM audit_logs`);
  return { rows, total: c[0].total };
}

module.exports = { listPaginated };
