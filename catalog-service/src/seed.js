const { db, seedInitialBooks } = require('./db');

const shouldReset = process.argv.includes('--reset');
const inserted = seedInitialBooks({ forceInsertMissing: true, reset: shouldReset });
const books = db.prepare('SELECT id, sku, titulo, ejemplares_totales, ejemplares_disponibles FROM books ORDER BY id ASC').all();

console.log(
  `[catalog-service] Seed completado (${inserted} libros insertados${shouldReset ? ', base reiniciada' : ''}). Total en catálogo: ${books.length}`
);
console.table(books);
