// ============================================================
// SEED DE DATOS DE PRUEBA
// ------------------------------------------------------------
// Crea 2 usuarios y un par de reportes (lost + found) de la
// MISMA categoria, cerca en distancia y fecha, para que al
// arrancar la app ya exista al menos una coincidencia visible
// en /matches.
//
// Uso:
//   node prisma/seed.js
// ============================================================
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function upsertUser(firstName, lastName, email, password, phone, phoneCountry, phoneCode) {
  const passwordHash = await bcrypt.hash(password, 10);
  const name = `${firstName} ${lastName}`;
  return prisma.user.upsert({
    where: { email },
    update: { firstName, lastName, name, phone, phoneCountry, phoneCode, preferredLanguage: 'es' },
    create: { firstName, lastName, name, email, phone, phoneCountry, phoneCode, preferredLanguage: 'es', passwordHash },
  });
}

async function main() {
  console.log('Creando usuarios de prueba...');
  const ana = await upsertUser('Ana', 'García', 'ana@example.com', 'password123', '600123456', 'España', '+34');
  const luis = await upsertUser('Luis', 'Pérez', 'luis@example.com', 'password123', '600654321', 'España', '+34');

  console.log('Creando item perdido (Ana)...');
  const lostItem = await prisma.item.create({
    data: {
      title: 'Llaves con llavero rojo',
      description: 'Llaves de casa y coche, con un llavero de cuero rojo',
      category: 'llaves',
      status: 'lost',
      createdBy: ana.id,
      lostReport: {
        create: {
          userId: ana.id,
          approxLocationLat: 40.4168,
          approxLocationLng: -3.7038,
          approxDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // hace 2 dias
        },
      },
    },
    include: { lostReport: true },
  });

  console.log('Creando item encontrado (Luis), cerca y misma categoria...');
  const foundItem = await prisma.item.create({
    data: {
      title: 'Llaves encontradas cerca de Sol',
      description: 'Encontré unas llaves con llavero rojo en la calle',
      category: 'llaves',
      status: 'found',
      createdBy: luis.id,
      foundReport: {
        create: {
          userId: luis.id,
          foundLocationLat: 40.4170, // ~30m de distancia
          foundLocationLng: -3.7035,
          foundDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // hace 1 dia
        },
      },
    },
    include: { foundReport: true },
  });

  console.log('Calculando coincidencia entre ambos reportes...');
  const { evaluateCandidate } = require('../src/utils/matching');
  const result = evaluateCandidate({
    lostReport: lostItem.lostReport,
    foundReport: foundItem.foundReport,
    lostItem,
    foundItem,
  });

  if (result) {
    await prisma.matchRecord.upsert({
      where: {
        lostReportId_foundReportId: {
          lostReportId: lostItem.lostReport.id,
          foundReportId: foundItem.foundReport.id,
        },
      },
      update: { matchScore: result.score },
      create: {
        lostReportId: lostItem.lostReport.id,
        foundReportId: foundItem.foundReport.id,
        matchScore: result.score,
      },
    });
    console.log(`Match creado con score: ${result.score}`);
  } else {
    console.log('No se genero match (revisa los parametros de distancia/fecha).');
  }

  console.log('\nListo. Credenciales de prueba:');
  console.log('  ana@example.com   / password123  (perdió las llaves)');
  console.log('  luis@example.com  / password123  (encontró las llaves)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
