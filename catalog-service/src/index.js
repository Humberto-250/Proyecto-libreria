const fs = require('fs');
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { db, normalizeText, seedInitialBooks } = require('./db');
const {
  UPLOADS_DIR,
  uploadCover,
  removeFileIfExists,
  removeCoverByUrl,
} = require('./upload');

const PORT = Number(process.env.PORT) || 8001;

// Asegurar carpeta de portadas y datos semilla iniciales si la tabla está vacía
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
const seededCount = seedInitialBooks();
if (seededCount > 0) {
  console.log(`[catalog-service] Catálogo inicializado con ${seededCount} libros de prueba.`);
}

const app = express();

// CORS abierto para permitir tráfico desde API Gateway (:8000), Frontend (:5173) y Loans Service (:8002)
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Exposición estática de imágenes de portada sin restricciones Cross-Origin-Resource-Policy: same-origin
app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(UPLOADS_DIR)
);

// Utilidades de validación
function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [year, month, day] = trimmed.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseIntMin(value, min = 1) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= min ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) && parsed >= min ? parsed : null;
  }
  return null;
}

function validateBookPayload(body = {}) {
  const {
    titulo,
    autor,
    fecha_publicacion,
    sku,
    editorial,
    numero_paginas,
    seccion,
    ejemplares_totales,
  } = body;

  const parsedPaginas = parseIntMin(numero_paginas, 1);
  const parsedEjemplares = parseIntMin(ejemplares_totales, 1);

  if (
    !isNonEmptyString(titulo) ||
    !isNonEmptyString(autor) ||
    !isValidIsoDate(fecha_publicacion) ||
    !isNonEmptyString(sku) ||
    !isNonEmptyString(editorial) ||
    parsedPaginas === null ||
    !isNonEmptyString(seccion) ||
    parsedEjemplares === null
  ) {
    return null;
  }

  return {
    titulo: titulo.trim(),
    autor: autor.trim(),
    fecha_publicacion: fecha_publicacion.trim(),
    sku: sku.trim(),
    editorial: editorial.trim(),
    numero_paginas: parsedPaginas,
    seccion: seccion.trim(),
    ejemplares_totales: parsedEjemplares,
  };
}

// 3.1 Salud del servicio
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'catalog-service',
    port: PORT,
  });
});

// 3.3 Listar y buscar libros
app.get('/api/books', (req, res) => {
  const rawSearch = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  if (!rawSearch) {
    const books = db.prepare('SELECT * FROM books ORDER BY id ASC').all();
    return res.json(books);
  }

  const escapedTerm = normalizeText(rawSearch).replace(/[\\%_]/g, '\\$&');
  const pattern = `%${escapedTerm}%`;

  const books = db
    .prepare(
      `
      SELECT * FROM books
      WHERE norm(titulo) LIKE ? ESCAPE '\\'
         OR norm(autor) LIKE ? ESCAPE '\\'
         OR norm(sku) LIKE ? ESCAPE '\\'
         OR norm(editorial) LIKE ? ESCAPE '\\'
         OR norm(seccion) LIKE ? ESCAPE '\\'
      ORDER BY id ASC
    `
    )
    .all(pattern, pattern, pattern, pattern, pattern);

  return res.json(books);
});

// 3.4 Consultar ficha completa de un libro
app.get('/api/books/:id', (req, res) => {
  const bookId = parseIntMin(req.params.id, 1);
  if (bookId === null) {
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
  if (!book) {
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  return res.json(book);
});

// 3.5 Agregar un nuevo libro (multipart/form-data o application/json)
app.post('/api/books', uploadCover.single('portada'), (req, res) => {
  const validated = validateBookPayload(req.body);
  if (!validated) {
    if (req.file) removeFileIfExists(req.file.path);
    return res.status(400).json({
      error: 'Todos los campos obligatorios deben ser válidos',
    });
  }

  const portadaUrl = req.file ? `/uploads/${req.file.filename}` : null;

  try {
    const info = db
      .prepare(
        `
        INSERT INTO books (
          titulo,
          autor,
          fecha_publicacion,
          sku,
          editorial,
          numero_paginas,
          seccion,
          portada_url,
          ejemplares_totales,
          ejemplares_disponibles
        ) VALUES (
          @titulo,
          @autor,
          @fecha_publicacion,
          @sku,
          @editorial,
          @numero_paginas,
          @seccion,
          @portada_url,
          @ejemplares_totales,
          @ejemplares_disponibles
        )
      `
      )
      .run({
        ...validated,
        portada_url: portadaUrl,
        ejemplares_disponibles: validated.ejemplares_totales,
      });

    const createdBook = db.prepare('SELECT * FROM books WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json(createdBook);
  } catch (err) {
    if (req.file) removeFileIfExists(req.file.path);

    if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        error: 'Ya existe un libro registrado con ese SKU',
      });
    }

    throw err;
  }
});

// Actualizar datos de un libro existente (CRUD Update)
app.put('/api/books/:id', uploadCover.single('portada'), (req, res) => {
  const bookId = parseIntMin(req.params.id, 1);
  if (bookId === null) {
    if (req.file) removeFileIfExists(req.file.path);
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  const existing = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
  if (!existing) {
    if (req.file) removeFileIfExists(req.file.path);
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  const validated = validateBookPayload(req.body);
  if (!validated) {
    if (req.file) removeFileIfExists(req.file.path);
    return res.status(400).json({
      error: 'Todos los campos obligatorios deben ser válidos',
    });
  }

  const borrowedCopies = existing.ejemplares_totales - existing.ejemplares_disponibles;
  if (validated.ejemplares_totales < borrowedCopies) {
    if (req.file) removeFileIfExists(req.file.path);
    return res.status(409).json({
      error:
        'El nuevo total de ejemplares no puede ser menor que la cantidad de ejemplares actualmente prestados',
    });
  }

  const newDisponibles = validated.ejemplares_totales - borrowedCopies;
  const newPortadaUrl = req.file ? `/uploads/${req.file.filename}` : existing.portada_url;

  try {
    db.prepare(
      `
      UPDATE books
      SET titulo = @titulo,
          autor = @autor,
          fecha_publicacion = @fecha_publicacion,
          sku = @sku,
          editorial = @editorial,
          numero_paginas = @numero_paginas,
          seccion = @seccion,
          portada_url = @portada_url,
          ejemplares_totales = @ejemplares_totales,
          ejemplares_disponibles = @ejemplares_disponibles
      WHERE id = @id
    `
    ).run({
      ...validated,
      id: bookId,
      portada_url: newPortadaUrl,
      ejemplares_disponibles: newDisponibles,
    });

    if (req.file && existing.portada_url && existing.portada_url !== newPortadaUrl) {
      removeCoverByUrl(existing.portada_url);
    }

    const updatedBook = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
    return res.json(updatedBook);
  } catch (err) {
    if (req.file) removeFileIfExists(req.file.path);

    if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        error: 'Ya existe un libro registrado con ese SKU',
      });
    }

    throw err;
  }
});

// Eliminar un libro del catálogo (CRUD Delete)
app.delete('/api/books/:id', (req, res) => {
  const bookId = parseIntMin(req.params.id, 1);
  if (bookId === null) {
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  const existing = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
  if (!existing) {
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  if (existing.ejemplares_disponibles < existing.ejemplares_totales) {
    return res.status(409).json({
      error: 'No se puede eliminar un libro con ejemplares actualmente separados',
    });
  }

  db.prepare('DELETE FROM books WHERE id = ?').run(bookId);
  if (existing.portada_url) {
    removeCoverByUrl(existing.portada_url);
  }

  return res.json({
    message: 'Libro eliminado correctamente',
    book: existing,
  });
});

// 3.6 Ajustar disponibilidad de ejemplares (Comunicación interna con loans-service)
const adjustAvailabilityTx = db.transaction((bookId, action) => {
  const updateSql =
    action === 'decrement'
      ? 'UPDATE books SET ejemplares_disponibles = ejemplares_disponibles - 1 WHERE id = ? AND ejemplares_disponibles > 0'
      : 'UPDATE books SET ejemplares_disponibles = ejemplares_disponibles + 1 WHERE id = ? AND ejemplares_disponibles < ejemplares_totales';

  const result = db.prepare(updateSql).run(bookId);

  if (result.changes === 0) {
    const existing = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
    if (!existing) {
      return { status: 404, body: { error: 'Libro no encontrado' } };
    }
    if (action === 'decrement') {
      return {
        status: 409,
        body: { error: 'No hay ejemplares disponibles para separar este libro' },
      };
    }
    return {
      status: 409,
      body: {
        error: 'Los ejemplares disponibles ya coinciden con el total de ejemplares del libro',
      },
    };
  }

  const updated = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
  return { status: 200, body: updated };
});

app.patch('/api/books/:id/availability', (req, res) => {
  const action = req.body && req.body.action;
  if (action !== 'increment' && action !== 'decrement') {
    return res.status(400).json({
      error: "Acción inválida. Debe ser 'increment' o 'decrement'",
    });
  }

  const bookId = parseIntMin(req.params.id, 1);
  if (bookId === null) {
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  const outcome = adjustAvailabilityTx(bookId, action);
  return res.status(outcome.status).json(outcome.body);
});

// Rutas inexistentes
app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada en catalog-service' });
});

// Manejador uniforme de errores (Multer, JSON malformado y errores inesperados)
app.use((err, req, res, _next) => {
  if (req.file) {
    removeFileIfExists(req.file.path);
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'La imagen de portada supera el tamaño máximo permitido de 5 MB',
      });
    }
    return res.status(400).json({
      error: `Error al procesar archivo de portada: ${err.message}`,
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'El cuerpo JSON enviado no es válido',
    });
  }

  if (err && err.statusCode) {
    return res.status(err.statusCode).json({
      error: err.message,
    });
  }

  console.error('[catalog-service] Error no controlado:', err);
  return res.status(500).json({
    error: 'Error interno del servidor en catalog-service',
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[catalog-service] Escuchando en http://localhost:${PORT}`);
  });
}

module.exports = { app };
