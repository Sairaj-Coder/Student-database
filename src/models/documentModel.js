const pool = require('../config/database');

async function addDocument({ studentId, originalName, storedPath, mimeType, uploadedByUserId }) {
  const [r] = await pool.execute(
    `INSERT INTO student_documents (student_id, original_name, stored_path, mime_type, uploaded_by_user_id)
     VALUES (?, ?, ?, ?, ?)`,
    [studentId, originalName, storedPath, mimeType || null, uploadedByUserId]
  );
  return r.insertId;
}

async function listForStudent(studentId) {
  const [rows] = await pool.execute(
    `SELECT id, original_name, mime_type, created_at FROM student_documents WHERE student_id = ? ORDER BY id DESC`,
    [studentId]
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.execute(`SELECT * FROM student_documents WHERE id = ?`, [id]);
  return rows[0] || null;
}

async function remove(id) {
  const [r] = await pool.execute(`DELETE FROM student_documents WHERE id = ?`, [id]);
  return r.affectedRows;
}

module.exports = { addDocument, listForStudent, findById, remove };
