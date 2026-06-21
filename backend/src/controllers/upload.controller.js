// ============================================================
// CONTROLADOR DE SUBIDA DE IMAGENES
// Devuelve una URL local servida por /uploads/<archivo>
// que luego se guarda como item.imageUrl
// ============================================================
const { asyncHandler, httpError } = require('../utils/asyncHandler');
const fs = require('fs/promises');

function isAllowedImage(buffer, mimetype) {
  if (mimetype === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimetype === 'image/png') return buffer.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mimetype === 'image/webp') return buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.slice(8, 12).toString('ascii') === 'WEBP';
  return false;
}

const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw httpError(400, 'No se recibio ningun archivo.');

  const handle = await fs.open(req.file.path, 'r');
  const header = Buffer.alloc(12);
  await handle.read(header, 0, 12, 0);
  await handle.close();

  if (!isAllowedImage(header, req.file.mimetype)) {
    await fs.unlink(req.file.path).catch(() => {});
    throw httpError(400, 'El archivo no parece ser una imagen valida.');
  }

  const imageUrl = `/uploads/${req.file.filename}`;
  res.status(201).json({ imageUrl });
});

module.exports = { uploadImage };
