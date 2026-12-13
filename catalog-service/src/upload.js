const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function buildSafeFilename(originalname, mimetype) {
  const rawExt = path.extname(originalname || '').toLowerCase();
  const validExts = new Set(['.jpg', '.jpeg', '.png', '.webp']);
  const safeExt = validExts.has(rawExt) ? rawExt : MIME_TO_EXT[mimetype] || '.jpg';

  const baseName = path.basename(originalname || 'portada', path.extname(originalname || ''));
  const safeBase =
    baseName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'portada';

  return `${Date.now()}-${safeBase}${safeExt}`;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    cb(null, buildSafeFilename(file.originalname, file.mimetype));
  },
});

const uploadCover = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (_req, file, cb) => {
    if (!Object.prototype.hasOwnProperty.call(MIME_TO_EXT, file.mimetype)) {
      const error = new Error(
        'Formato de imagen no válido. Solo se permiten archivos JPEG, PNG o WEBP'
      );
      error.statusCode = 400;
      return cb(error);
    }
    return cb(null, true);
  },
});

function removeFileIfExists(filePath) {
  if (!filePath) return;
  try {
    const resolved = path.resolve(filePath);
    const uploadsRoot = path.resolve(UPLOADS_DIR);
    if (resolved.startsWith(uploadsRoot + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch (err) {
    console.error('[catalog-service] No se pudo eliminar archivo:', err.message);
  }
}

function removeCoverByUrl(portadaUrl) {
  if (!portadaUrl || typeof portadaUrl !== 'string' || !portadaUrl.startsWith('/uploads/')) {
    return;
  }
  const filename = path.basename(portadaUrl);
  removeFileIfExists(path.join(UPLOADS_DIR, filename));
}

module.exports = {
  UPLOADS_DIR,
  uploadCover,
  removeFileIfExists,
  removeCoverByUrl,
};
