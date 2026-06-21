// ============================================================
// CONTROLADOR DE ITEMS / REPORTES (lost & found)
// ------------------------------------------------------------
// createLost  -> crea Item(status=lost) + LostReport, y dispara
//                la busqueda de coincidencias con found_reports existentes.
// createFound -> crea Item(status=found) + FoundReport, y dispara
//                la busqueda de coincidencias con lost_reports existentes.
// listItems   -> lista items con filtros (categoria, tipo/status)
// getItem     -> detalle de un item con su reporte asociado
// ============================================================
const prisma = require('../config/db');
const { asyncHandler, httpError } = require('../utils/asyncHandler');
const { evaluateCandidate } = require('../utils/matching');

const CATEGORIES = new Set(['llaves', 'móvil', 'cartera', 'mascota', 'documentos', 'otro']);

function cleanText(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}

function parseLocation(lat, lng) {
  const parsedLat = Number.parseFloat(lat);
  const parsedLng = Number.parseFloat(lng);

  if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
    throw httpError(400, 'La ubicacion no es valida.');
  }
  if (parsedLat < -90 || parsedLat > 90 || parsedLng < -180 || parsedLng > 180) {
    throw httpError(400, 'La ubicacion esta fuera de rango.');
  }

  return { lat: parsedLat, lng: parsedLng };
}

function parseReportDate(value, fieldName) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw httpError(400, `${fieldName} no es una fecha valida.`);
  }
  return date;
}

function validateImageUrl(imageUrl) {
  if (!imageUrl) return null;
  if (!/^\/uploads\/[A-Za-z0-9_-]{12}\.(jpg|png|webp)$/.test(imageUrl)) {
    throw httpError(400, 'La imagen indicada no es valida.');
  }
  return imageUrl;
}

function validateItemPayload({ title, description, category, imageUrl, lat, lng }) {
  const cleanTitle = cleanText(title, 120);
  const cleanDescription = cleanText(description, 1000);
  const cleanCategory = cleanText(category, 40);

  if (!cleanTitle || !cleanDescription || !cleanCategory || lat === undefined || lng === undefined) {
    throw httpError(400, 'title, description, category, lat y lng son obligatorios.');
  }
  if (!CATEGORIES.has(cleanCategory)) {
    throw httpError(400, 'Categoria no valida.');
  }

  const location = parseLocation(lat, lng);
  return {
    title: cleanTitle,
    description: cleanDescription,
    category: cleanCategory,
    imageUrl: validateImageUrl(imageUrl),
    ...location,
  };
}

// --------------------------------------------------------------
// Tras crear un LostReport, busca FoundReports compatibles (y viceversa)
// y crea registros en `matches` (MatchRecord) para los candidatos validos.
// --------------------------------------------------------------
async function generateMatchesForLostReport(lostReport, lostItem) {
  const candidates = await prisma.foundReport.findMany({
    include: { item: true },
    where: { item: { status: { in: ['found'] } } },
  });

  const toCreate = [];
  for (const foundReport of candidates) {
    const result = evaluateCandidate({
      lostReport,
      foundReport,
      lostItem,
      foundItem: foundReport.item,
    });
    if (result) {
      toCreate.push({
        lostReportId: lostReport.id,
        foundReportId: foundReport.id,
        matchScore: result.score,
      });
    }
  }

  for (const data of toCreate) {
    await prisma.matchRecord.upsert({
      where: {
        lostReportId_foundReportId: {
          lostReportId: data.lostReportId,
          foundReportId: data.foundReportId,
        },
      },
      update: { matchScore: data.matchScore },
      create: data,
    });
  }
  return toCreate.length;
}

async function generateMatchesForFoundReport(foundReport, foundItem) {
  const candidates = await prisma.lostReport.findMany({
    include: { item: true },
    where: { item: { status: { in: ['lost'] } } },
  });

  const toCreate = [];
  for (const lostReport of candidates) {
    const result = evaluateCandidate({
      lostReport,
      foundReport,
      lostItem: lostReport.item,
      foundItem,
    });
    if (result) {
      toCreate.push({
        lostReportId: lostReport.id,
        foundReportId: foundReport.id,
        matchScore: result.score,
      });
    }
  }

  for (const data of toCreate) {
    await prisma.matchRecord.upsert({
      where: {
        lostReportId_foundReportId: {
          lostReportId: data.lostReportId,
          foundReportId: data.foundReportId,
        },
      },
      update: { matchScore: data.matchScore },
      create: data,
    });
  }
  return toCreate.length;
}

const createLost = asyncHandler(async (req, res) => {
  const { title, description, category, imageUrl, lat, lng, approxDate } = req.body;

  if (!approxDate) {
    throw httpError(400, 'approxDate es obligatorio.');
  }
  const payload = validateItemPayload({ title, description, category, imageUrl, lat, lng });

  const item = await prisma.item.create({
    data: {
      title: payload.title,
      description: payload.description,
      category: payload.category,
      imageUrl: payload.imageUrl,
      status: 'lost',
      createdBy: req.user.id,
    },
  });

  const lostReport = await prisma.lostReport.create({
    data: {
      itemId: item.id,
      userId: req.user.id,
      approxLocationLat: payload.lat,
      approxLocationLng: payload.lng,
      approxDate: parseReportDate(approxDate, 'approxDate'),
    },
  });

  const matchesCreated = await generateMatchesForLostReport(lostReport, item);

  res.status(201).json({ item, lostReport, matchesCreated });
});

const createFound = asyncHandler(async (req, res) => {
  const { title, description, category, imageUrl, lat, lng, foundDate } = req.body;

  if (!foundDate) {
    throw httpError(400, 'foundDate es obligatorio.');
  }
  const payload = validateItemPayload({ title, description, category, imageUrl, lat, lng });

  const item = await prisma.item.create({
    data: {
      title: payload.title,
      description: payload.description,
      category: payload.category,
      imageUrl: payload.imageUrl,
      status: 'found',
      createdBy: req.user.id,
    },
  });

  const foundReport = await prisma.foundReport.create({
    data: {
      itemId: item.id,
      userId: req.user.id,
      foundLocationLat: payload.lat,
      foundLocationLng: payload.lng,
      foundDate: parseReportDate(foundDate, 'foundDate'),
    },
  });

  const matchesCreated = await generateMatchesForFoundReport(foundReport, item);

  res.status(201).json({ item, foundReport, matchesCreated });
});

const listItems = asyncHandler(async (req, res) => {
  const { category, status } = req.query;

  const where = {};
  if (category && CATEGORIES.has(category)) where.category = category;
  if (status && ['lost', 'found', 'matched', 'delivered'].includes(status)) where.status = status;

  const items = await prisma.item.findMany({
    where,
    include: { lostReport: true, foundReport: true, creator: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ items });
});

const getItem = asyncHandler(async (req, res) => {
  const item = await prisma.item.findUnique({
    where: { id: req.params.id },
    include: { lostReport: true, foundReport: true, creator: { select: { id: true, name: true } } },
  });
  if (!item) throw httpError(404, 'Item no encontrado.');
  res.json({ item });
});

module.exports = { createLost, createFound, listItems, getItem };
