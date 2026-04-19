const { Router } = require('express');
const auditController = require('../controllers/auditController');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const asyncHandler = require('../middleware/asyncHandler');

const r = Router();

r.get('/', authenticate, requireRoles('admin'), asyncHandler(auditController.list));

module.exports = r;
