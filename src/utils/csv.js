/**
 * Escapes CSV field and builds a text/csv row set.
 */
function escapeField(val) {
  if (val == null) return '';
  const s = String(val);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function rowsToCsv(headers, rows) {
  const head = headers.map(escapeField).join(',');
  const body = rows.map((r) => r.map(escapeField).join(',')).join('\r\n');
  return `${head}\r\n${body}`;
}

module.exports = { rowsToCsv };
