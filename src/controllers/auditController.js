const auditModel = require('../models/auditModel');
const { parsePagination, meta } = require('../utils/pagination');

async function list(req, res) {
  const { page, limit, offset } = parsePagination(req.query);
  const { rows, total } = await auditModel.listPaginated(offset, limit);
  res.json({ success: true, data: rows, pagination: meta(page, limit, total) });
}

module.exports = { list };
