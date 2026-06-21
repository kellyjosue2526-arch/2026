// ============================================================
// Configuracion de subida de imagenes (almacenamiento LOCAL
// en disco, src/uploads/). Para produccion se recomendaria
// sustituir esto por S3 / Cloudinary, pero para el MVP basta
// con servir los archivos de forma estatica.
// ============================================================
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { nanoid } = require('nanoid');

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const allowedMimeTypes = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = allowedMimeTypes[file.mimetype] || '.jpg';
    cb(null, `${nanoid(12)}${ext}`);
  },
});

function fileFilter(req, file, cb) {
  if (allowedMimeTypes[file.mimetype]) {
    cb(null, true);
  } else {
    const err = new Error('Solo se permiten imagenes JPG, PNG o WebP.');
    err.status = 400;
    cb(err);
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

module.exports = upload;
