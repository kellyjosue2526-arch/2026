// ============================================================
// ALGORITMO DE COINCIDENCIAS (MATCHING)
// ------------------------------------------------------------
// Cuando se crea un nuevo lost_report o found_report, buscamos
// candidatos "opuestos" (found <-> lost) que:
//   1. Tengan la MISMA categoria de item.
//   2. Esten dentro de una distancia razonable (radio en km).
//   3. Tengan fechas cercanas (dentro de una ventana de dias).
//
// Por cada candidato que cumpla los criterios minimos,
// calculamos un match_score (0-100) combinando:
//   - Cercania geografica (mas cerca = mas puntos)
//   - Cercania temporal (fechas mas cercanas = mas puntos)
//   - Coincidencia de categoria (ya es un filtro obligatorio,
//     pero tambien aporta puntos base)
// ============================================================

const MAX_DISTANCE_KM = 15; // radio maximo para considerar candidato
const MAX_DATE_DIFF_DAYS = 14; // ventana maxima de dias entre fechas

// Distancia entre dos coordenadas (formula de Haversine), en km.
function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // radio de la Tierra en km

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function dateDiffDays(d1, d2) {
  const diffMs = Math.abs(new Date(d1).getTime() - new Date(d2).getTime());
  return diffMs / (1000 * 60 * 60 * 24);
}

/**
 * Calcula un score 0-100 dado distancia (km) y diferencia de fechas (dias).
 * - 50 puntos base por coincidir categoria (se asume ya filtrado antes de llamar esto)
 * - hasta 30 puntos por cercania geografica (lineal, 0km=30pts, MAX_DISTANCE_KM=0pts)
 * - hasta 20 puntos por cercania temporal (lineal, 0 dias=20pts, MAX_DATE_DIFF_DAYS=0pts)
 */
function computeMatchScore(distanceKm, dateDiffDaysValue) {
  const categoryPoints = 50;

  const distanceScore = Math.max(0, 30 * (1 - distanceKm / MAX_DISTANCE_KM));
  const dateScore = Math.max(0, 20 * (1 - dateDiffDaysValue / MAX_DATE_DIFF_DAYS));

  const total = categoryPoints + distanceScore + dateScore;
  return Math.round(Math.min(100, total) * 100) / 100; // redondeado a 2 decimales
}

/**
 * Determina si un par (lostReport, foundReport) es candidato a match,
 * y si lo es, devuelve el score. Si no, devuelve null.
 */
function evaluateCandidate({ lostReport, foundReport, lostItem, foundItem }) {
  if (lostItem.category !== foundItem.category) return null;

  const distanceKm = haversineDistanceKm(
    lostReport.approxLocationLat,
    lostReport.approxLocationLng,
    foundReport.foundLocationLat,
    foundReport.foundLocationLng
  );
  if (distanceKm > MAX_DISTANCE_KM) return null;

  const diffDays = dateDiffDays(lostReport.approxDate, foundReport.foundDate);
  if (diffDays > MAX_DATE_DIFF_DAYS) return null;

  const score = computeMatchScore(distanceKm, diffDays);
  return { score, distanceKm, diffDays };
}

module.exports = {
  MAX_DISTANCE_KM,
  MAX_DATE_DIFF_DAYS,
  haversineDistanceKm,
  dateDiffDays,
  computeMatchScore,
  evaluateCandidate,
};
