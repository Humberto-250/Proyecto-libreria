const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '..', 'catalog.db');

const INITIAL_BOOKS = [
  {
    titulo: 'Cien años de soledad',
    autor: 'Gabriel García Márquez',
    fecha_publicacion: '1967-05-30',
    sku: 'BIB-LIT-001',
    editorial: 'Editorial Sudamericana',
    numero_paginas: 471,
    seccion: 'Literatura',
    portada_url: null,
    ejemplares_totales: 4,
    ejemplares_disponibles: 4,
  },
  {
    titulo: 'Clean Code: Manual de desarrollo ágil de software',
    autor: 'Robert C. Martin',
    fecha_publicacion: '2008-08-01',
    sku: 'BIB-ING-001',
    editorial: 'Prentice Hall',
    numero_paginas: 464,
    seccion: 'Ingeniería',
    portada_url: null,
    ejemplares_totales: 3,
    ejemplares_disponibles: 3,
  },
  {
    titulo: 'Pedro Páramo',
    autor: 'Juan Rulfo',
    fecha_publicacion: '1955-03-19',
    sku: 'BIB-LIT-002',
    editorial: 'Fondo de Cultura Económica',
    numero_paginas: 124,
    seccion: 'Literatura',
    portada_url: null,
    ejemplares_totales: 2,
    ejemplares_disponibles: 2,
  },
  {
    titulo: 'Breve historia del tiempo',
    autor: 'Stephen Hawking',
    fecha_publicacion: '1988-04-01',
    sku: 'BIB-CIE-001',
    editorial: 'Editorial Crítica',
    numero_paginas: 256,
    seccion: 'Ciencias',
    portada_url: null,
    ejemplares_totales: 1,
    ejemplares_disponibles: 1,
  },
];

function normalizeText(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.function('norm', { deterministic: true }, normalizeText);

db.exec(`
  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    autor TEXT NOT NULL,
    fecha_publicacion TEXT NOT NULL,
    sku TEXT NOT NULL UNIQUE,
    editorial TEXT NOT NULL,
    numero_paginas INTEGER NOT NULL CHECK (numero_paginas > 0),
    seccion TEXT NOT NULL,
    portada_url TEXT,
    ejemplares_totales INTEGER NOT NULL CHECK (ejemplares_totales >= 1),
    ejemplares_disponibles INTEGER NOT NULL CHECK (
      ejemplares_disponibles >= 0 AND ejemplares_disponibles <= ejemplares_totales
    ),
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );
`);

function seedInitialBooks({ forceInsertMissing = false, reset = false } = {}) {
  const runSeed = db.transaction(() => {
    if (reset) {
      db.prepare('DELETE FROM books').run();
      db.prepare("DELETE FROM sqlite_sequence WHERE name = 'books'").run();
    }

    const { total } = db.prepare('SELECT COUNT(*) AS total FROM books').get();
    if (total > 0 && !forceInsertMissing && !reset) {
      return 0;
    }

    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO books (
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
    `);

    let inserted = 0;
    for (const book of INITIAL_BOOKS) {
      const info = insertStmt.run(book);
      inserted += info.changes;
    }
    return inserted;
  });

  return runSeed();
}

module.exports = {
  db,
  DB_PATH,
  INITIAL_BOOKS,
  normalizeText,
  seedInitialBooks,
};
