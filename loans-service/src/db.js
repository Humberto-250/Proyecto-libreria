const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = process.env.LOANS_DB_PATH || path.join(__dirname, '..', 'loans.db');

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    libro_id INTEGER NOT NULL,
    libro_titulo TEXT NOT NULL,
    libro_sku TEXT NOT NULL,
    libro_portada_url TEXT,
    matricula TEXT NOT NULL,
    nombre_solicitante TEXT NOT NULL,
    telefono TEXT NOT NULL,
    fecha_entrega TEXT NOT NULL,
    fecha_devolucion TEXT NOT NULL,
    estado TEXT NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'DEVUELTO')),
    fecha_devolucion_real TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );

  CREATE INDEX IF NOT EXISTS idx_loans_estado_devolucion
    ON loans (estado, fecha_devolucion);
`);

module.exports = { db, DB_PATH };
