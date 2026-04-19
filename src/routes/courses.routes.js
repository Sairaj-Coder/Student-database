const { Router } = require('express');
const { body, param } = require('express-validator');
const courseController = require('../controllers/courseController');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const asyncHandler = require('../middleware/asyncHandler');

const r = Router();

r.get('/', authenticate, asyncHandler(courseController.list));

r.get('/:id', authenticate, param('id').isInt(), asyncHandler(courseController.getOne));

r.post(
  '/',
  authenticate,
  requireRoles('admin'),
  body('code').trim().notEmpty(),
  body('title').trim().notEmpty(),
  body('description').optional().isString(),
  body('credits').optional().isInt({ min: 1, max: 30 }),
  body('teacher_id').optional({ nullable: true }).isInt(),
  asyncHandler(courseController.create)
);

r.put(
  '/:id',
  authenticate,
  requireRoles('admin'),
  param('id').isInt(),
  body('code').optional().trim().notEmpty(),
  body('title').optional().trim().notEmpty(),
  body('description').optional().isString(),
  body('credits').optional().isInt({ min: 1, max: 30 }),
  body('teacher_id').optional({ nullable: true }).isInt(),
  asyncHandler(courseController.update)
);

r.delete('/:id', authenticate, requireRoles('admin'), param('id').isInt(), asyncHandler(courseController.remove));

module.exports = r;
