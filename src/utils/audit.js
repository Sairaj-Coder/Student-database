const pool = require('../config/database');

/**
 * Persists an audit record for sensitive actions (non-blocking for main flow).
 */
async function writeAudit({ userId, action, entityType, entityId, details, ip }) {
  try {
    await pool.execute(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId ?? null,
        action,
        entityType,
        entityId != null ? String(entityId) : null,
        details ? JSON.stringify(details) : null,
        ip || null,
      ]
    );
  } catch {
    /* avoid failing request if audit insert fails */
  }
}

module.exports = { writeAudit };
