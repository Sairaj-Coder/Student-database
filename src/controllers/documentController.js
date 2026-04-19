const path = require('path');
const fs = require('fs');
const documentModel = require('../models/documentModel');
const access = require('../utils/access');
const { writeAudit } = require('../utils/audit');
const { uploadRoot } = require('../middleware/upload');

async function list(req, res) {
  const studentId = Number(req.params.studentId);
  await access.assertCanViewStudent(req, studentId);
  const rows = await documentModel.listForStudent(studentId);
  res.json({ success: true, data: rows });
}

async function upload(req, res) {
  const studentId = Number(req.params.studentId);
  await access.assertCanViewStudent(req, studentId);
  if (!req.file) return res.status(400).json({ success: false, error: 'File required' });
  const rel = path.join('documents', req.file.filename).replace(/\\/g, '/');
  const id = await documentModel.addDocument({
    studentId,
    originalName: req.file.originalname,
    storedPath: rel,
    mimeType: req.file.mimetype,
    uploadedByUserId: req.auth.userId,
  });
  await writeAudit({
    userId: req.auth.userId,
    action: 'document_upload',
    entityType: 'student_document',
    entityId: id,
    ip: req.ip,
  });
  res.status(201).json({ success: true, data: { id, stored_path: rel } });
}

async function download(req, res) {
  const docId = Number(req.params.docId);
  const doc = await documentModel.findById(docId);
  if (!doc) return res.status(404).json({ success: false, error: 'Not found' });
  await access.assertCanViewStudent(req, doc.student_id);
  const abs = path.join(uploadRoot, doc.stored_path);
  if (!fs.existsSync(abs)) return res.status(404).json({ success: false, error: 'File missing' });
  res.download(abs, doc.original_name);
}

async function remove(req, res) {
  const docId = Number(req.params.docId);
  const doc = await documentModel.findById(docId);
  if (!doc) return res.status(404).json({ success: false, error: 'Not found' });
  if (req.auth.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Only admins can delete documents' });
  }
  const abs = path.join(uploadRoot, doc.stored_path);
  await documentModel.remove(docId);
  try {
    if (fs.existsSync(abs)) fs.unlinkSync(abs);
  } catch {
    /* ignore */
  }
  await writeAudit({
    userId: req.auth.userId,
    action: 'document_delete',
    entityType: 'student_document',
    entityId: docId,
    ip: req.ip,
  });
  res.json({ success: true });
}

module.exports = { list, upload, download, remove };
