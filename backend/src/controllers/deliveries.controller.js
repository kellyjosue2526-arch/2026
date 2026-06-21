// ============================================================
// CONTROLADOR DE ENTREGAS (DELIVERIES) - FLUJO DE QR
// ------------------------------------------------------------
// Este es el nucleo de seguridad del intercambio fisico:
//
// 1) create: el usuario que tiene el objeto (normalmente quien
//    lo encontro = "giver") genera una entrega a partir de un
//    match ya aceptado. Se crea un qr_token aleatorio y unico,
//    con expiracion (QR_EXPIRATION_HOURS, por defecto 2h).
//    El "receiver" (dueno original) podra mostrar ese token como
//    QR en su pantalla "show-qr".
//
// 2) get: permite a giver/receiver consultar el estado de la
//    entrega (incluye el token, para poder pintarlo como QR).
//
// 3) scan: el giver escanea el QR del receiver con la camara del
//    movil (frontend decodifica el QR a texto -> qr_token) y lo
//    envia aqui. El backend:
//      - verifica que el token existe
//      - verifica que no ha expirado
//      - verifica que quien escanea es realmente el giver de esa
//        entrega (evita que un tercero confirme la entrega)
//      - marca confirmed=true, guarda delivery_time y la
//        ubicacion GPS enviada por el frontend
//      - cambia el status del item a "delivered"
// ============================================================
const { nanoid } = require('nanoid');
const prisma = require('../config/db');
const { asyncHandler, httpError } = require('../utils/asyncHandler');

const QR_EXPIRATION_HOURS = parseFloat(process.env.QR_EXPIRATION_HOURS || '2');

const create = asyncHandler(async (req, res) => {
  const { matchId } = req.body;
  if (!matchId) throw httpError(400, 'matchId es obligatorio.');

  const match = await prisma.matchRecord.findUnique({
    where: { id: matchId },
    include: { lostReport: true, foundReport: true },
  });
  if (!match) throw httpError(404, 'Match no encontrado.');
  if (match.status !== 'accepted') {
    throw httpError(400, 'El match debe estar aceptado antes de generar una entrega.');
  }

  const giverId = match.foundReport.userId; // quien encontro el objeto, lo entrega
  const receiverId = match.lostReport.userId; // dueno original, lo recibe

  if (req.user.id !== giverId && req.user.id !== receiverId) {
    throw httpError(403, 'No tienes permiso sobre este match.');
  }

  const qrToken = nanoid(32);
  const qrExpiresAt = new Date(Date.now() + QR_EXPIRATION_HOURS * 60 * 60 * 1000);

  const delivery = await prisma.delivery.create({
    data: {
      itemId: match.foundReport.itemId, // objeto fisico que se entrega
      giverId,
      receiverId,
      qrToken,
      qrExpiresAt,
      confirmed: false,
    },
  });

  res.status(201).json({ delivery });
});

async function loadDeliveryOrThrow(id) {
  const delivery = await prisma.delivery.findUnique({ where: { id } });
  if (!delivery) throw httpError(404, 'Entrega no encontrada.');
  return delivery;
}

const getById = asyncHandler(async (req, res) => {
  const delivery = await loadDeliveryOrThrow(req.params.id);

  if (req.user.id !== delivery.giverId && req.user.id !== delivery.receiverId) {
    throw httpError(403, 'No tienes permiso sobre esta entrega.');
  }

  res.json({ delivery });
});

const scan = asyncHandler(async (req, res) => {
  const { qrToken, lat, lng } = req.body;
  if (!qrToken) throw httpError(400, 'qrToken es obligatorio.');

  const delivery = await prisma.delivery.findUnique({ where: { qrToken } });
  if (!delivery) throw httpError(404, 'Codigo QR invalido.');

  if (delivery.confirmed) {
    throw httpError(409, 'Esta entrega ya fue confirmada anteriormente.');
  }

  if (new Date(delivery.qrExpiresAt).getTime() < Date.now()) {
    throw httpError(410, 'El codigo QR ha expirado. Genera uno nuevo.');
  }

  // Solo quien entrega (giver) puede confirmar escaneando el QR del receiver.
  if (req.user.id !== delivery.giverId) {
    throw httpError(403, 'Solo la persona que entrega el objeto puede escanear este QR.');
  }

  const updated = await prisma.delivery.update({
    where: { id: delivery.id },
    data: {
      confirmed: true,
      deliveryTime: new Date(),
      deliveryLocationLat: lat !== undefined ? parseFloat(lat) : null,
      deliveryLocationLng: lng !== undefined ? parseFloat(lng) : null,
    },
  });

  await prisma.item.update({
    where: { id: delivery.itemId },
    data: { status: 'delivered' },
  });

  res.json({ delivery: updated, message: 'Entrega confirmada con exito.' });
});

module.exports = { create, getById, scan };
