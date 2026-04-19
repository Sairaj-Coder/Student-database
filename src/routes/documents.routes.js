const { Router } = require('express');
const { param } = require('express-validator');
const documentController = require('../controllers/documentController');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const asyncHandler = require('../middleware/asyncHandler');
const { uploadDoc } = require('../middleware/upload');

const r = Router();

r.get('/students/:studentId/documents', authenticate, param('studentId').isInt(), asyncHandler(documentController.list));

r.post(
  '/students/:studentId/documents',
  authenticate,
  requireRoles('admin', 'teacher'),
  param('studentId').isInt(),
  uploadDoc.single('file'),
  asyncHandler(documentController.upload)
);

r.get(
  '/documents/:docId/download',
  authenticate,
  param('docId').isInt(),
  asyncHandler(documentController.download)
);

r.delete(
  '/documents/:docId',
  authenticate,
  requireRoles('admin'),
  param('docId').isInt(),
  asyncHandler(documentController.remove)
);

module.exports = r;
