const jwt = require('jsonwebtoken');
require('dotenv').config();

const secret = process.env.JWT_SECRET || 'dev_only_change_me';
const expiresIn = process.env.JWT_EXPIRES_IN || '8h';

function signPayload(payload) {
  return jwt.sign(payload, secret, { expiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, secret);
}

module.exports = { signPayload, verifyToken, secret, expiresIn };
