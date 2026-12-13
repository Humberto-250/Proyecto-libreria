'use strict';

const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');

// ---------------------------------------------------------------------------
// Configuración (valores por defecto para ejecución 100% local)
// ---------------------------------------------------------------------------
const PORT = Number(process.env.PORT) || 8000;
const CATALOG_SERVICE_URL = process.env.CATALOG_SERVICE_URL || 'http://localhost:8001';
const LOANS_SERVICE_URL = process.env.LOANS_SERVICE_URL || 'http://localhost:8002';
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

const app = express();
app.disable('x-powered-by');

// ---------------------------------------------------------------------------
// CORS (al inicio del pipeline; maneja también los preflight OPTIONS)
// ---------------------------------------------------------------------------
app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// IMPORTANTE: NO registrar express.json() / express.urlencoded() antes de los
// proxies. El body (JSON o multipart/form-data) debe llegar como stream intacto
// a los microservicios destino.

// ---------------------------------------------------------------------------
// Health check del Gateway
// ---------------------------------------------------------------------------
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'api-gateway', port: PORT });
});

// ---------------------------------------------------------------------------
// Bloqueo de endpoint interno (uso exclusivo loans-service -> catalog-service)
// ---------------------------------------------------------------------------
const INTERNAL_AVAILABILITY_REGEX = /^\/api\/books\/[^/]+\/availability\/?$/i;

app.use((req, res, next) => {
  let path = req.path;
  try {
    path = decodeURIComponent(req.path);
  } catch (_) {
    // Path mal codificado: se evalúa tal cual
  }
  if (INTERNAL_AVAILABILITY_REGEX.test(path)) {
    return res.status(403).json({
      error: 'Acceso denegado: este endpoint es de uso interno exclusivo entre microservicios',
    });
  }
  return next();
});

// ---------------------------------------------------------------------------
// Proxies (montados en la raíz con pathFilter para preservar el path completo)
// ---------------------------------------------------------------------------
const onProxyError = (serviceName) => (err, req, res) => {
  console.error(`[api-gateway] Error al contactar ${serviceName} (${req.method} ${req.originalUrl}): ${err.code || err.message}`);
  // En errores de WebSocket `res` es un socket; sólo respondemos a respuestas HTTP
  if (res && typeof res.writeHead === 'function' && !res.headersSent) {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        error: 'El microservicio destino no se encuentra disponible en este momento',
      })
    );
  } else if (res && typeof res.destroy === 'function') {
    res.destroy();
  }
};

const isPathUnder = (prefixes) => (pathname) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`) || pathname.startsWith(`${p}?`));

// Catalog Service: /api/books y /uploads
app.use(
  createProxyMiddleware({
    target: CATALOG_SERVICE_URL,
    changeOrigin: true,
    pathFilter: isPathUnder(['/api/books', '/uploads']),
    proxyTimeout: 30000,
    on: { error: onProxyError('catalog-service') },
  })
);

// Loans Service: /api/loans
app.use(
  createProxyMiddleware({
    target: LOANS_SERVICE_URL,
    changeOrigin: true,
    pathFilter: isPathUnder(['/api/loans']),
    proxyTimeout: 30000,
    on: { error: onProxyError('loans-service') },
  })
);

// ---------------------------------------------------------------------------
// 404 para cualquier otra ruta
// ---------------------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada en API Gateway' });
});

// Manejador de errores genérico (sin filtrar detalles internos)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[api-gateway] Error inesperado:', err);
  if (!res.headersSent) {
    res.status(500).json({ error: 'Error interno del API Gateway' });
  }
});

app.listen(PORT, () => {
  console.log(`[api-gateway] Escuchando en http://localhost:${PORT}`);
  console.log(`[api-gateway] /api/books, /uploads -> ${CATALOG_SERVICE_URL}`);
  console.log(`[api-gateway] /api/loans           -> ${LOANS_SERVICE_URL}`);
  console.log(`[api-gateway] CORS origin permitido: ${FRONTEND_ORIGIN}`);
});
