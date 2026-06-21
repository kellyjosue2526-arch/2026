// ============================================================
// CONTROLADOR DE CHATS
// ------------------------------------------------------------
// Cada chat esta ligado 1:1 a un match (lost <-> found aceptado).
// Solo los dos usuarios involucrados en ese match pueden ver
// y enviar mensajes. Nunca se exponen emails: solo id + name.
// ============================================================
const prisma = require('../config/db');
const { asyncHandler, httpError } = require('../utils/asyncHandler');

async function loadChatWithMatch(chatId) {
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      match: {
        include: {
          lostReport: { select: { userId: true, itemId: true } },
          foundReport: { select: { userId: true, itemId: true } },
        },
      },
    },
  });
  if (!chat) throw httpError(404, 'Chat no encontrado.');
  return chat;
}

function assertParticipant(chat, userId) {
  const { lostReport, foundReport } = chat.match;
  if (lostReport.userId !== userId && foundReport.userId !== userId) {
    throw httpError(403, 'No perteneces a este chat.');
  }
}

const listMine = asyncHandler(async (req, res) => {
  const chats = await prisma.chat.findMany({
    where: {
      match: {
        OR: [
          { lostReport: { userId: req.user.id } },
          { foundReport: { userId: req.user.id } },
        ],
      },
    },
    include: {
      match: {
        include: {
          lostReport: { include: { item: true, user: { select: { id: true, name: true } } } },
          foundReport: { include: { item: true, user: { select: { id: true, name: true } } } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ chats });
});

const getMessages = asyncHandler(async (req, res) => {
  const chat = await loadChatWithMatch(req.params.id);
  assertParticipant(chat, req.user.id);

  const messages = await prisma.message.findMany({
    where: { chatId: chat.id },
    include: { sender: { select: { id: true, name: true } } }, // nunca email
    orderBy: { createdAt: 'asc' },
  });

  res.json({ messages, match: chat.match });
});

const postMessage = asyncHandler(async (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    throw httpError(400, 'El mensaje no puede estar vacio.');
  }

  const chat = await loadChatWithMatch(req.params.id);
  assertParticipant(chat, req.user.id);

  const message = await prisma.message.create({
    data: { chatId: chat.id, senderId: req.user.id, content: content.trim() },
    include: { sender: { select: { id: true, name: true } } },
  });

  res.status(201).json({ message });
});

module.exports = { listMine, getMessages, postMessage };
