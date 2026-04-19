const { Router } = require('express');
const { body, param, query } = require('express-validator');
const studentController = require('../controllers/studentController');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const asyncHandler = require('../middleware/asyncHandler');
const validateRequest = require('../middleware/validateRequest');
const { uploadProfile } = require('../middleware/upload');

const r = Router();

r.get(
  '/',
  authenticate,
  requireRoles('admin', 'teacher'),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  asyncHandler(studentController.list)
);

r.get('/:id', authenticate, param('id').isInt(), asyncHandler(studentController.getOne));

r.post(
  '/',
  authenticate,
  requireRoles('admin'),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('student_code').trim().notEmpty(),
  body('full_name').trim().notEmpty(),
  body('phone').optional().isString(),
  body('dob').optional({ values: 'falsy' }).isISO8601(),
  body('address').optional().isString(),
  validateRequest,
  asyncHandler(studentController.create)
);

r.put(
  '/:id',
  authenticate,
  param('id').isInt(),
  body('full_name').optional().trim().notEmpty(),
  body('phone').optional().isString(),
  body('dob').optional({ values: 'falsy' }).isISO8601(),
  body('address').optional().isString(),
  validateRequest,
  asyncHandler(studentController.update)
);

r.delete('/:id', authenticate, requireRoles('admin'), param('id').isInt(), asyncHandler(studentController.remove));

r.post(
  '/:id/photo',
  authenticate,
  param('id').isInt(),
  uploadProfile.single('photo'),
  asyncHandler(studentController.uploadPhoto)
);

module.exports = r;
