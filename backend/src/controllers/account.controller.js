const prisma = require('../config/db');
const { asyncHandler, httpError } = require('../utils/asyncHandler');

const LANGUAGES = new Set(['es', 'en', 'fr', 'pt']);

function scoreFromActivity(publicationsCount, deliveredCount) {
  const raw = 1 + Math.min(2, publicationsCount * 0.4) + Math.min(2, deliveredCount * 0.8);
  return Math.max(1, Math.min(5, Number(raw.toFixed(1))));
}

function itemWithReportSelect() {
  return {
    id: true,
    title: true,
    description: true,
    category: true,
    imageUrl: true,
    status: true,
    createdAt: true,
    lostReport: true,
    foundReport: true,
  };
}

const getAccount = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const [user, publications, givenDeliveries, claimedDeliveries] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        phoneCountry: true,
        phoneCode: true,
        preferredLanguage: true,
        createdAt: true,
      },
    }),
    prisma.item.findMany({
      where: { createdBy: userId },
      select: itemWithReportSelect(),
      orderBy: { createdAt: 'desc' },
    }),
    prisma.delivery.findMany({
      where: { giverId: userId, confirmed: true },
      include: { item: { select: itemWithReportSelect() } },
      orderBy: { deliveryTime: 'desc' },
    }),
    prisma.delivery.findMany({
      where: { receiverId: userId, confirmed: true },
      include: { item: { select: itemWithReportSelect() } },
      orderBy: { deliveryTime: 'desc' },
    }),
  ]);

  if (!user) throw httpError(404, 'Usuario no encontrado.');

  const deliveredCount = givenDeliveries.length;
  const publicationsCount = publications.length;

  res.json({
    user,
    metrics: {
      publicationsCount,
      deliveredCount,
      claimedCount: claimedDeliveries.length,
      score: scoreFromActivity(publicationsCount, deliveredCount),
    },
    publications,
    deliveredObjects: givenDeliveries.map((delivery) => ({ delivery, item: delivery.item })),
    claimedObjects: claimedDeliveries.map((delivery) => ({ delivery, item: delivery.item })),
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  const { preferredLanguage } = req.body;

  if (!LANGUAGES.has(preferredLanguage)) {
    throw httpError(400, 'Idioma no valido.');
  }

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { preferredLanguage },
    select: {
      id: true,
      name: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      phoneCountry: true,
      phoneCode: true,
      preferredLanguage: true,
      createdAt: true,
    },
  });

  res.json({ user });
});

module.exports = { getAccount, updateSettings };
