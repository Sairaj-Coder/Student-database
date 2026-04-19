const { Router } = require('express');
const { body, param } = require('express-validator');
const teacherController = require('../controllers/teacherController');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const asyncHandler = require('../middleware/asyncHandler');

const r = Router();

r.get('/', authenticate, requireRoles('admin'), asyncHandler(teacherController.list));

r.get('/:id', authenticate, param('id').isInt(), asyncHandler(teacherController.getOne));

r.post(
  '/',
  authenticate,
  requireRoles('admin'),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('full_name').trim().notEmpty(),
  body('phone').optional().isString(),
  body('department').optional().isString(),
  asyncHandler(teacherController.create)
);

r.put(
  '/:id',
  authenticate,
  requireRoles('admin'),
  param('id').isInt(),
  body('full_name').optional().trim().notEmpty(),
  body('phone').optional().isString(),
  body('department').optional().isString(),
  asyncHandler(teacherController.update)
);

r.delete('/:id', authenticate, requireRoles('admin'), param('id').isInt(), asyncHandler(teacherController.remove));

module.exports = r;
