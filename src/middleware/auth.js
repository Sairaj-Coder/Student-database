const { verifyToken } = require('../config/jwt');

/**
 * Parses `Authorization: Bearer <jwt>` and attaches req.auth.
 */
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  try {
    const decoded = verifyToken(token);
    req.auth = {
      userId: decoded.sub,
      role: decoded.role,
      studentId: decoded.studentId ?? null,
      teacherId: decoded.teacherId ?? null,
    };
    return next();
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
}

module.exports = { authenticate };
