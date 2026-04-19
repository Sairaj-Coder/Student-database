const { Router } = require('express');
const { body, query } = require('express-validator');
const attendanceController = require('../controllers/attendanceController');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const asyncHandler = require('../middleware/asyncHandler');

const r = Router();

r.get(
  '/',
  authenticate,
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 200 }),
  asyncHandler(attendanceController.report)
);

r.post(
  '/',
  authenticate,
  requireRoles('admin', 'teacher'),
  body('student_id').isInt(),
  body('course_id').isInt(),
  body('attendance_date').matches(/^\d{4}-\d{2}-\d{2}$/),
  body('status').isIn(['present', 'absent']),
  body('notes').optional().isString(),
  asyncHandler(attendanceController.mark)
);

module.exports = r;
