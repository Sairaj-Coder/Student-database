const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();

// Security & parsing
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
  })
);
app.use(morgan('dev'));
app.use(express.json({ limit: '2mb' }));

const rootDir = path.join(__dirname, '..');
// Login page lives at project root (next to package.json) for easy access in the file tree
function sendLoginPage(req, res) {
  res.sendFile(path.join(rootDir, 'index.html'));
}
app.get('/', sendLoginPage);
app.get('/index.html', sendLoginPage);

// Static assets: project-root css/ & js/ (easy paths for index.html), then public/ pages
app.use('/css', express.static(path.join(rootDir, 'css')));
app.use('/js', express.static(path.join(rootDir, 'js')));
app.use('/uploads', express.static(path.join(rootDir, 'uploads')));
app.use(express.static(path.join(rootDir, 'public')));

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/dashboard', require('./routes/dashboard.routes'));
app.use('/api/students', require('./routes/students.routes'));
app.use('/api/teachers', require('./routes/teachers.routes'));
app.use('/api/courses', require('./routes/courses.routes'));
app.use('/api/courses/:courseId/enrollments', require('./routes/enrollments.routes'));
app.use('/api/attendance', require('./routes/attendance.routes'));
app.use('/api/marks', require('./routes/marks.routes'));
app.use('/api/audit', require('./routes/audit.routes'));
app.use('/api/export', require('./routes/export.routes'));
app.use('/api', require('./routes/documents.routes'));

// Multer and other upload errors
app.use((err, req, res, next) => {
  if (err && err.message && (err.code === 'LIMIT_FILE_SIZE' || err.message.includes('upload'))) {
    return res.status(400).json({ success: false, error: err.message || 'Upload failed' });
  }
  next(err);
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
