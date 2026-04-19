/**
 * Role guard — use after authenticate. Example: requireRoles('admin')
 */
function requireRoles(...allowed) {
  const set = new Set(allowed);
  return (req, res, next) => {
    if (!req.auth) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }
    if (!set.has(req.auth.role)) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }
    next();
  };
}

module.exports = { requireRoles };
