const express = require('express');
const cors = require('cors');

const { db } = require('./db');
const { formatLocalDate, addDaysLocal, isValidISODate, diffDays } = require('./dates');
const {
  CATALOG_SERVICE_URL,
  decrementAvailability,
  incrementAvailability,
} = require('./catalogClient');

const PORT = Number(process.env.PORT) || 8002;

const app = express();
app.use(cors());
app.use(express.json());

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parsePositiveInt(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const n = Number(value.trim());
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  }
  return null;
}

function cleanString(value) {
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' ? value.trim() : '';
}

/** Devuelve el primer valor definido entre los nombres de campo aceptados. */
function pick(body, ...keys) {
  for (const key of keys) {
    if (body[key] !== undefined && body[key] !== null) return body[key];
  }
  return undefined;
}

function withRemainingDays(loan, today = formatLocalDate()) {
  return { ...loan, dias_restantes: diffDays(today, loan.fecha_devolucion) };
}

const stmts = {
  getById: db.prepare('SELECT * FROM loans WHERE id = ?'),
  upcoming: db.prepare(`
    SELECT * FROM loans
    WHERE estado = 'ACTIVO'
      AND fecha_devolucion <= ?
    ORDER BY fecha_devolucion ASC, id ASC
  `),
  listByEstado: db.prepare(`
    SELECT * FROM loans
    WHERE estado = ?
    ORDER BY fecha_devolucion ASC, id DESC
  `),
  listAll: db.prepare(`
    SELECT * FROM loans
    ORDER BY fecha_devolucion ASC, id DESC
  `),
  insert: db.prepare(`
    INSERT INTO loans (
      libro_id, libro_titulo, libro_sku, libro_portada_url,
      matricula, nombre_solicitante, telefono,
      fecha_entrega, fecha_devolucion, estado
    ) VALUES (
      @libro_id, @libro_titulo, @libro_sku, @libro_portada_url,
      @matricula, @nombre_solicitante, @telefono,
      @fecha_entrega, @fecha_devolucion, 'ACTIVO'
    )
  `),
  markReturned: db.prepare(`
    UPDATE loans
    SET estado = 'DEVUELTO', fecha_devolucion_real = ?
    WHERE id = ? AND estado = 'ACTIVO'
  `),
};

// Evita que dos peticiones concurrentes devuelvan el mismo préstamo e inflen el inventario.
const returnsInProgress = new Set();

// ---------------------------------------------------------------------------
// 3.1 Salud
// ---------------------------------------------------------------------------
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'loans-service', port: PORT });
});

// ---------------------------------------------------------------------------
// 3.2 Vista GENERAL: activos que vencen en <= 2 días (incluye vencidos)
// IMPORTANTE: registrada ANTES de /api/loans/:id
// ---------------------------------------------------------------------------
app.get('/api/loans/upcoming', (_req, res) => {
  const today = formatLocalDate();
  const limit = addDaysLocal(2);
  const loans = stmts.upcoming.all(limit).map((loan) => withRemainingDays(loan, today));
  res.json(loans);
});

// ---------------------------------------------------------------------------
// 3.3 Vista SEPARADOS
// ---------------------------------------------------------------------------
app.get('/api/loans', (req, res) => {
  const estado = cleanString(req.query.estado || 'ACTIVO').toUpperCase();
  if (!['ACTIVO', 'DEVUELTO', 'TODOS'].includes(estado)) {
    return res
      .status(400)
      .json({ error: "Parámetro 'estado' inválido. Debe ser 'ACTIVO', 'DEVUELTO' o 'TODOS'" });
  }
  const today = formatLocalDate();
  const rows = estado === 'TODOS' ? stmts.listAll.all() : stmts.listByEstado.all(estado);
  return res.json(rows.map((loan) => withRemainingDays(loan, today)));
});

// ---------------------------------------------------------------------------
// 3.4 Detalle
// ---------------------------------------------------------------------------
app.get('/api/loans/:id', (req, res) => {
  const id = parsePositiveInt(req.params.id);
  const loan = id ? stmts.getById.get(id) : null;
  if (!loan) {
    return res.status(404).json({ error: 'Préstamo no encontrado' });
  }
  return res.json(withRemainingDays(loan));
});

// ---------------------------------------------------------------------------
// 3.5 Crear préstamo (SEPARAR)
// Acepta los nombres del contrato (libro_id, nombre_solicitante, libro_titulo)
// y alias (book_id, nombre, book_title).
// ---------------------------------------------------------------------------
app.post('/api/loans', async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};

  const libroId = parsePositiveInt(pick(body, 'libro_id', 'book_id'));
  const tituloCliente = cleanString(pick(body, 'libro_titulo', 'book_title'));
  const matricula = cleanString(body.matricula);
  const nombreSolicitante = cleanString(pick(body, 'nombre_solicitante', 'nombre'));
  const telefono = cleanString(body.telefono);
  const fechaEntrega = cleanString(body.fecha_entrega);
  const fechaDevolucion = cleanString(body.fecha_devolucion);

  // 1. Validación: todos los campos obligatorios
  const missing = [];
  if (!libroId) missing.push('libro_id');
  if (!matricula) missing.push('matricula');
  if (!nombreSolicitante) missing.push('nombre_solicitante');
  if (!telefono) missing.push('telefono');
  if (!fechaEntrega) missing.push('fecha_entrega');
  if (!fechaDevolucion) missing.push('fecha_devolucion');
  if (missing.length > 0) {
    return res.status(400).json({
      error: `Todos los campos son obligatorios. Faltan o son inválidos: ${missing.join(', ')}`,
    });
  }
  if (!isValidISODate(fechaEntrega) || !isValidISODate(fechaDevolucion)) {
    return res
      .status(400)
      .json({ error: 'Las fechas de entrega y devolución deben tener el formato YYYY-MM-DD' });
  }
  if (fechaDevolucion < fechaEntrega) {
    return res.status(400).json({
      error: 'La fecha de devolución debe ser igual o posterior a la fecha de entrega',
    });
  }

  // 2. Restar 1 ejemplar en catalog-service
  const catalog = await decrementAvailability(libroId);
  if (!catalog.ok) {
    if (catalog.status === 409) {
      // Sin ejemplares disponibles → se aborta con 400
      return res.status(400).json({ error: catalog.body.error });
    }
    // 404 (libro inexistente), 503 (catálogo caído) u otros: se propagan
    return res.status(catalog.status).json({ error: catalog.body.error });
  }

  // 4. Snapshot del libro (caché del título desde catalog-service)
  const book = catalog.body || {};
  const record = {
    libro_id: libroId,
    libro_titulo: cleanString(book.titulo) || tituloCliente,
    libro_sku: cleanString(book.sku),
    libro_portada_url: book.portada_url || null,
    matricula,
    nombre_solicitante: nombreSolicitante,
    telefono,
    fecha_entrega: fechaEntrega,
    fecha_devolucion: fechaDevolucion,
  };

  try {
    if (!record.libro_titulo || !record.libro_sku) {
      throw new Error('catalog-service no devolvió título/SKU del libro');
    }
    const info = stmts.insert.run(record);
    const created = stmts.getById.get(info.lastInsertRowid);
    return res.status(201).json(withRemainingDays(created));
  } catch (err) {
    // 5. Compensación: devolver el ejemplar al catálogo
    console.error('[loans-service] Falló el INSERT del préstamo, compensando inventario:', err.message);
    const compensation = await incrementAvailability(libroId);
    if (!compensation.ok) {
      console.error(
        `[loans-service] ¡ATENCIÓN! No se pudo compensar el inventario del libro ${libroId}:`,
        compensation.body?.error
      );
    }
    return res.status(500).json({ error: 'No fue posible registrar el préstamo. Intenta de nuevo.' });
  }
});

// ---------------------------------------------------------------------------
// 3.6 Marcar como devuelto
// ---------------------------------------------------------------------------
app.patch('/api/loans/:id/return', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  const loan = id ? stmts.getById.get(id) : null;
  if (!loan) {
    return res.status(404).json({ error: 'Préstamo no encontrado' });
  }
  if (loan.estado === 'DEVUELTO' || returnsInProgress.has(id)) {
    return res.status(409).json({ error: 'Este préstamo ya fue marcado como devuelto' });
  }

  returnsInProgress.add(id);
  try {
    // Sumar 1 ejemplar en catalog-service
    const catalog = await incrementAvailability(loan.libro_id);
    if (!catalog.ok) {
      return res.status(catalog.status).json({ error: catalog.body.error });
    }

    const result = stmts.markReturned.run(formatLocalDate(), id);
    if (result.changes === 0) {
      return res.status(409).json({ error: 'Este préstamo ya fue marcado como devuelto' });
    }
    return res.json(withRemainingDays(stmts.getById.get(id)));
  } finally {
    returnsInProgress.delete(id);
  }
});

// ---------------------------------------------------------------------------
// 404 y manejador de errores (siempre JSON)
// ---------------------------------------------------------------------------
app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }
  console.error('[loans-service] Error inesperado:', err);
  return res.status(err.status || 500).json({ error: 'Error interno del servicio de préstamos' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[loans-service] Escuchando en http://localhost:${PORT}`);
    console.log(`[loans-service] Catalog Service: ${CATALOG_SERVICE_URL}`);
  });
}

module.exports = { app };
