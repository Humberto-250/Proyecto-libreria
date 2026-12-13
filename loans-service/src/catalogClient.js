// Cliente HTTP interno hacia catalog-service.
// Ruta destino (definida en catalog-service/src/index.js):
//   PATCH /api/books/:id/availability   body: { "action": "increment" | "decrement" }

const CATALOG_SERVICE_URL = (process.env.CATALOG_SERVICE_URL || 'http://localhost:8001').replace(
  /\/+$/,
  ''
);
const CATALOG_TIMEOUT_MS = Number(process.env.CATALOG_TIMEOUT_MS) || 5000;

const CATALOG_UNAVAILABLE_MESSAGE =
  'No fue posible comunicarse con el servicio de catálogo para actualizar el inventario';

function buildAvailabilityUrl(bookId) {
  return `${CATALOG_SERVICE_URL}/api/books/${encodeURIComponent(bookId)}/availability`;
}

/**
 * Ajusta la disponibilidad de un libro en catalog-service.
 * @returns {Promise<{ ok: boolean, status: number, body: any }>}
 *   status 503 cuando hay error de red / timeout.
 */
async function adjustAvailability(bookId, action) {
  let response;
  try {
    response = await fetch(buildAvailabilityUrl(bookId), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ action }),
      signal: AbortSignal.timeout(CATALOG_TIMEOUT_MS),
    });
  } catch (err) {
    console.error(
      `[loans-service] Error de comunicación con catalog-service (${action} libro ${bookId}):`,
      err.cause?.code || err.name || err.message
    );
    return { ok: false, status: 503, body: { error: CATALOG_UNAVAILABLE_MESSAGE } };
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok && (!body || typeof body.error !== 'string')) {
    body = { error: `Error en catalog-service (${response.status})` };
  }

  return { ok: response.ok, status: response.status, body };
}

const decrementAvailability = (bookId) => adjustAvailability(bookId, 'decrement');
const incrementAvailability = (bookId) => adjustAvailability(bookId, 'increment');

module.exports = {
  CATALOG_SERVICE_URL,
  CATALOG_UNAVAILABLE_MESSAGE,
  buildAvailabilityUrl,
  decrementAvailability,
  incrementAvailability,
};
