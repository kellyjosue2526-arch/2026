// ============================================================
// ENTRY POINT - Lost & Found Backend
// ------------------------------------------------------------
// Levanta el servidor Express, configura middlewares globales
// (CORS, JSON parsing, archivos estaticos de /uploads) y monta
// todas las rutas de la API bajo /api/*.
// ============================================================
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('./middleware/rateLimit');

const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const accountRoutes = require('./routes/account.routes');
const itemsRoutes = require('./routes/items.routes');
const matchesRoutes = require('./routes/matches.routes');
const chatsRoutes = require('./routes/chats.routes');
const deliveriesRoutes = require('./routes/deliveries.routes');
const uploadRoutes = require('./routes/upload.routes');

const app = express();

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self)');
  next();
});

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));

// Sirve las imagenes subidas en /uploads/<archivo>
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
    },
  })
);

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'lostfound-backend' }));

app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 50 }), authRoutes);
app.use('/api/account', accountRoutes);
app.use('/api/items', itemsRoutes);
app.use('/api/matches', matchesRoutes);
app.use('/api/chats', chatsRoutes);
app.use('/api/deliveries', deliveriesRoutes);
app.use('/api/upload', rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }), uploadRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Lost & Found API escuchando en http://localhost:${PORT}`);
});

module.exports = app;
