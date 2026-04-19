const studentModel = require('../models/studentModel');
const { rowsToCsv } = require('../utils/csv');

async function studentsCsv(req, res) {
  const { rows } = await studentModel.searchAndList({ q: '', courseId: null, offset: 0, limit: 10000 });
  const headers = ['id', 'student_code', 'full_name', 'email', 'phone', 'dob', 'address'];
  const data = rows.map((r) => [
    r.id,
    r.student_code,
    r.full_name,
    r.email,
    r.phone || '',
    r.dob ? String(r.dob).slice(0, 10) : '',
    (r.address || '').replace(/\r?\n/g, ' '),
  ]);
  const csv = rowsToCsv(headers, data);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="students.csv"');
  res.send('\uFEFF' + csv);
}

module.exports = { studentsCsv };
