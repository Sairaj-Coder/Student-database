const { Router } = require('express');
const { body, param } = require('express-validator');
const marksController = require('../controllers/marksController');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const asyncHandler = require('../middleware/asyncHandler');

const r = Router();

r.get('/', authenticate, asyncHandler(marksController.list));

r.post(
  '/',
  authenticate,
  requireRoles('admin', 'teacher'),
  body('student_id').isInt(),
  body('course_id').isInt(),
  body('assessment_title').trim().notEmpty(),
  body('max_marks').isFloat({ min: 0 }),
  body('marks_obtained').isFloat({ min: 0 }),
  asyncHandler(marksController.create)
);

r.put(
  '/:id',
  authenticate,
  requireRoles('admin', 'teacher'),
  param('id').isInt(),
  body('assessment_title').optional().trim().notEmpty(),
  body('max_marks').optional().isFloat({ min: 0 }),
  body('marks_obtained').optional().isFloat({ min: 0 }),
  asyncHandler(marksController.update)
);

r.delete(
  '/:id',
  authenticate,
  requireRoles('admin', 'teacher'),
  param('id').isInt(),
  asyncHandler(marksController.remove)
);

module.exports = r;
