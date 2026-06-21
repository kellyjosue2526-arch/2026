// ============================================================
// Cliente Prisma (singleton) - evita abrir multiples conexiones
// en modo desarrollo con hot-reload (nodemon).
// ============================================================
const { PrismaClient } = require('@prisma/client');

const prisma = global.__prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}

module.exports = prisma;
