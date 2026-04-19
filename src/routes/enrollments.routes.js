const { Router } = require('express');
const { body, param } = require('express-validator');
const enrollmentController = require('../controllers/enrollmentController');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const asyncHandler = require('../middleware/asyncHandler');

const r = Router({ mergeParams: true });

r.get(
  '/',
  authenticate,
  requireRoles('admin', 'teacher'),
  asyncHandler(enrollmentController.listCourseStudents)
);

r.post(
  '/',
  authenticate,
  requireRoles('admin', 'teacher'),
  body('student_id').isInt(),
  asyncHandler(enrollmentController.enroll)
);

r.delete(
  '/:studentId',
  authenticate,
  requireRoles('admin', 'teacher'),
  param('studentId').isInt(),
  asyncHandler(enrollmentController.unenroll)
);

module.exports = r;
