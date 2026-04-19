/**
 * Parses ?page=&limit= with sane defaults and caps.
 */
function parsePagination(query, defaults = { page: 1, limit: 10, maxLimit: 100 }) {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);
  if (Number.isNaN(page) || page < 1) page = defaults.page;
  if (Number.isNaN(limit) || limit < 1) limit = defaults.limit;
  if (limit > defaults.maxLimit) limit = defaults.maxLimit;
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function meta(page, limit, total) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { page, limit, total, total_pages: totalPages };
}

module.exports = { parsePagination, meta };
