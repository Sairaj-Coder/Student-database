const path = require('path');
const fs = require('fs');
const multer = require('multer');

const uploadRoot = path.join(__dirname, '..', '..', 'uploads');

function ensureDir(sub) {
  const dir = path.join(uploadRoot, sub);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const profileStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, ensureDir('profiles')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').slice(0, 10) || '.bin';
    const safe = `${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`;
    cb(null, safe);
  },
});

const docStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, ensureDir('documents')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').slice(0, 15) || '.bin';
    const safe = `${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`;
    cb(null, safe);
  },
});

const imageFilter = (req, file, cb) => {
  if (!file.mimetype || !file.mimetype.startsWith('image/')) {
    return cb(new Error('Only image uploads are allowed for profile photos'));
  }
  cb(null, true);
};

const docFilter = (req, file, cb) => {
  const ok =
    file.mimetype &&
    (file.mimetype.includes('pdf') ||
      file.mimetype.includes('image') ||
      file.mimetype.includes('msword') ||
      file.mimetype.includes('officedocument'));
  if (!ok) return cb(new Error('Unsupported file type'));
  cb(null, true);
};

const uploadProfile = multer({ storage: profileStorage, limits: { fileSize: 3 * 1024 * 1024 }, fileFilter: imageFilter });
const uploadDoc = multer({ storage: docStorage, limits: { fileSize: 8 * 1024 * 1024 }, fileFilter: docFilter });

module.exports = { uploadProfile, uploadDoc, uploadRoot };
