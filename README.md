# Lost & Found — MVP

Aplicación web (responsive) para publicar y recuperar objetos perdidos/encontrados,
con mapa, sistema de coincidencias, chat y confirmación de entrega mediante **código QR**.

## Stack elegido

| Capa       | Tecnología                                                   |
|------------|----------------------------------------------------------------|
| Frontend   | React + **Vite** (SPA pura, sin necesidad de SSR) + TailwindCSS |
| Backend    | Node.js + **Express** + JWT                                    |
| Base datos | PostgreSQL + **Prisma** ORM                                    |
| Mapas      | **Leaflet** / react-leaflet (OpenStreetMap, sin API key)       |
| QR         | `qrcode.react` (generar) + `html5-qrcode` (leer con cámara)    |

> Se eligió **Vite** sobre Next.js porque la app es una SPA que solo consume una
> API REST externa; no necesita rendering en servidor ni rutas API propias.
> Se eligió **Express** sobre NestJS por simplicidad para un MVP de este tamaño.
> Se eligió **Leaflet** sobre Mapbox porque no requiere API key ni facturación.

## Estructura del proyecto

```
lostfound/
├── backend/
│   ├── prisma/schema.prisma      # Modelo de datos completo
│   └── src/
│       ├── config/db.js          # Cliente Prisma
│       ├── middleware/           # auth (JWT) y manejo de errores
│       ├── utils/                # matching.js (algoritmo de coincidencias), upload.js, asyncHandler.js
│       ├── controllers/          # auth, items, matches, chats, deliveries, upload
│       ├── routes/                # definicion de endpoints REST
│       └── index.js              # entry point
└── frontend/
    └── src/
        ├── api/client.js         # axios + interceptor JWT
        ├── context/AuthContext.jsx
        ├── components/           # Navbar, ProtectedRoute, ItemCard, LocationPicker
        └── pages/                 # Home, Login, Register, LostNew, FoundNew,
                                    # MapPage, ItemDetail, Matches, Chat,
                                    # DeliveryShowQR, DeliveryScan
```

## 0. Arranque rápido con Docker (opcional)

Si tienes Docker instalado, puedes levantar todo (PostgreSQL + backend +
frontend) con un solo comando, sin instalar Node ni Postgres localmente:

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend:  http://localhost:4000

El backend ejecuta `prisma db push` al arrancar para crear/sincronizar las
tablas desde `backend/prisma/schema.prisma`.

La primera vez, en otra terminal, carga datos de prueba (2 usuarios y un
match ya generado):

```bash
docker compose exec backend node prisma/seed.js
```

Credenciales de prueba creadas por el seed:
- `ana@example.com` / `password123` (publicó un objeto perdido)
- `luis@example.com` / `password123` (publicó el objeto encontrado que coincide)

Si prefieres instalación manual (sin Docker), sigue los pasos siguientes.

## 1. Requisitos previos

- Node.js 18+
- PostgreSQL 14+ corriendo localmente (o accesible por URL)

## 2. Backend

```bash
cd backend
cp .env.example .env
# Edita .env: DATABASE_URL, JWT_SECRET, etc.

npm install
npx prisma migrate dev --name init   # crea las tablas en PostgreSQL
npm run prisma:seed                  # (opcional) carga datos de prueba
npm run dev                          # http://localhost:4000
```

Variables de entorno (`backend/.env`):

```
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/lostfound?schema=public"
JWT_SECRET="un-secreto-largo-y-aleatorio"
JWT_EXPIRES_IN="7d"
PORT=4000
CORS_ORIGIN="http://localhost:5173"
QR_EXPIRATION_HOURS=2
```

## 3. Frontend

```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://localhost:4000

npm install
npm run dev                          # http://localhost:5173
```

## 4. Flujo completo de prueba

1. Regístrate con dos usuarios distintos (dos navegadores o uno en incógnito).
2. Usuario A: publica un objeto **perdido** (`/lost/new`).
3. Usuario B: publica un objeto **encontrado** (`/found/new`) de la misma
   categoría, cerca y en fecha cercana → el backend genera automáticamente
   un registro en `matches`.
4. Ambos usuarios ven la coincidencia en `/matches` y la **aceptan** → se crea
   el `chat` asociado.
5. Coordinan la entrega en `/chat/:chatId` y pulsan **"Generar QR de
   entrega"** → se crea un `delivery` con `qr_token` (expira en 2h por
   defecto).
6. El **receptor** (dueño del objeto) es redirigido a `/deliveries/:id/show-qr`
   y muestra el QR.
7. El **entregador** (quien lo encontró) es redirigido a
   `/deliveries/:id/scan`, usa la cámara del móvil para leer el QR.
8. El backend valida el token, marca `confirmed=true`, guarda
   `delivery_time` + ubicación GPS, y cambia `item.status` a `delivered`.

## 5. Resumen de endpoints (API REST)

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me                (requiere JWT)

POST   /api/items/lost             (requiere JWT) -> crea item+lost_report, dispara matching
POST   /api/items/found            (requiere JWT) -> crea item+found_report, dispara matching
GET    /api/items?category=&status=
GET    /api/items/:id

GET    /api/matches                (requiere JWT) -> matches del usuario actual
POST   /api/matches/:id/accept     (requiere JWT) -> crea el chat asociado
POST   /api/matches/:id/reject     (requiere JWT)

GET    /api/chats                  (requiere JWT)
GET    /api/chats/:id/messages     (requiere JWT)
POST   /api/chats/:id/messages     (requiere JWT)

POST   /api/deliveries             (requiere JWT) -> { matchId } genera qr_token
GET    /api/deliveries/:id         (requiere JWT)
POST   /api/deliveries/scan        (requiere JWT) -> { qrToken, lat, lng } confirma entrega

POST   /api/upload                 (requiere JWT) -> multipart/form-data, field "image"
```

### Ejemplo: crear objeto perdido

```bash
curl -X POST http://localhost:4000/api/items/lost \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Llaves con llavero rojo",
    "description": "Llaves de casa y coche, llavero de cuero rojo",
    "category": "llaves",
    "lat": 40.4168,
    "lng": -3.7038,
    "approxDate": "2026-06-15"
  }'
```

### Ejemplo: confirmar entrega por QR

```bash
curl -X POST http://localhost:4000/api/deliveries/scan \
  -H "Authorization: Bearer <TOKEN_DEL_GIVER>" \
  -H "Content-Type: application/json" \
  -d '{ "qrToken": "abc123...", "lat": 40.41, "lng": -3.70 }'
```

## 6. Algoritmo de coincidencias (resumen)

Ver `backend/src/utils/matching.js`. Por cada nuevo reporte:

1. Filtra candidatos de **misma categoría**.
2. Calcula distancia con la fórmula de **Haversine**; descarta si supera 15 km.
3. Calcula diferencia de fechas; descarta si supera 14 días.
4. Calcula `match_score` (0–100): 50 pts base por categoría + hasta 30 pts
   por cercanía geográfica + hasta 20 pts por cercanía temporal.

## 7. Seguridad y notas

- Contraseñas hasheadas con bcrypt (10 rounds).
- JWT firmado con `JWT_SECRET`, expira según `JWT_EXPIRES_IN`.
- El chat nunca expone emails, solo `id` y `name` del remitente.
- El QR de entrega expira (`QR_EXPIRATION_HOURS`) y solo puede confirmarlo el
  usuario `giver` correcto del `delivery`.
- Las imágenes se guardan localmente en `backend/src/uploads/` (servidas en
  `/uploads/<archivo>`); para producción se recomienda migrar a S3/Cloudinary.
