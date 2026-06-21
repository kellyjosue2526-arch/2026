// ============================================================
// CONTROLADOR DE COINCIDENCIAS (MATCHES)
// ------------------------------------------------------------
// listMine -> matches donde el usuario actual participa, ya sea
//             como reportante del "lost" o del "found".
// accept   -> marca el match como aceptado y crea el Chat asociado
//             (asi habilita la conversacion entre ambos usuarios).
// reject   -> marca el match como rechazado.
// ============================================================
const prisma = require('../config/db');
const { asyncHandler, httpError } = require('../utils/asyncHandler');

const matchInclude = {
  lostReport: { include: { item: true, user: { select: { id: true, name: true } } } },
  foundReport: { include: { item: true, user: { select: { id: true, name: true } } } },
  chat: true,
};

const listMine = asyncHandler(async (req, res) => {
  const matches = await prisma.matchRecord.findMany({
    where: {
      OR: [
        { lostReport: { userId: req.user.id } },
        { foundReport: { userId: req.user.id } },
      ],
    },
    include: matchInclude,
    orderBy: { matchScore: 'desc' },
  });

  res.json({ matches });
});

async function loadMatchOrThrow(matchId) {
  const match = await prisma.matchRecord.findUnique({
    where: { id: matchId },
    include: matchInclude,
  });
  if (!match) throw httpError(404, 'Match no encontrado.');
  return match;
}

function assertUserInMatch(match, userId) {
  const isLostOwner = match.lostReport.userId === userId;
  const isFoundOwner = match.foundReport.userId === userId;
  if (!isLostOwner && !isFoundOwner) {
    throw httpError(403, 'No tienes permiso sobre este match.');
  }
}

const accept = asyncHandler(async (req, res) => {
  const match = await loadMatchOrThrow(req.params.id);
  assertUserInMatch(match, req.user.id);

  const updated = await prisma.matchRecord.update({
    where: { id: match.id },
    data: { status: 'accepted' },
  });

  // Marca ambos items como "matched" (ya no estan simplemente lost/found)
  await prisma.item.update({ where: { id: match.lostReport.itemId }, data: { status: 'matched' } });
  await prisma.item.update({ where: { id: match.foundReport.itemId }, data: { status: 'matched' } });

  // Crea el chat si todavia no existe para este match
  let chat = await prisma.chat.findUnique({ where: { matchId: match.id } });
  if (!chat) {
    chat = await prisma.chat.create({ data: { matchId: match.id } });
  }

  res.json({ match: updated, chat });
});

const reject = asyncHandler(async (req, res) => {
  const match = await loadMatchOrThrow(req.params.id);
  assertUserInMatch(match, req.user.id);

  const updated = await prisma.matchRecord.update({
    where: { id: match.id },
    data: { status: 'rejected' },
  });

  res.json({ match: updated });
});

module.exports = { listMine, accept, reject };
