const { Router } = require('express');
const exportController = require('../controllers/exportController');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const asyncHandler = require('../middleware/asyncHandler');

const r = Router();

r.get('/students.csv', authenticate, requireRoles('admin'), asyncHandler(exportController.studentsCsv));

module.exports = r;
