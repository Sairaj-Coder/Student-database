const { Router } = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const r = Router();

r.get('/', authenticate, asyncHandler(dashboardController.dashboard));

module.exports = r;
