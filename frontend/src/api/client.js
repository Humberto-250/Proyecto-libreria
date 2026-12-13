export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/**
 * Construye la URL absoluta de una imagen de portada a través del API Gateway.
 */
export function resolveCoverUrl(portadaUrl) {
  if (!portadaUrl) return null;
  if (/^https?:\/\//i.test(portadaUrl)) return portadaUrl;
  return `${API_BASE_URL}${portadaUrl.startsWith('/') ? '' : '/'}${portadaUrl}`;
}

/**
 * Devuelve la fecha local de hoy en formato YYYY-MM-DD.
 */
export function getLocalTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Wrapper centralizado de fetch con manejo uniforme de errores HTTP y de red.
 */
async function apiRequest(endpoint, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  } catch (err) {
    throw new Error(
      `No se pudo conectar con el API Gateway en ${API_BASE_URL}. Verifica que el servicio esté activo.`
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => '');
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const errorMessage =
      payload?.error || `Error en la solicitud (${response.status} ${response.statusText})`;
    const error = new Error(errorMessage);
    error.status = response.status;
    throw error;
  }

  return payload;
}

/** 3.1 Listar / Buscar libros */
export function getBooks(search = '') {
  const trimmed = search.trim();
  const query = trimmed ? `?search=${encodeURIComponent(trimmed)}` : '';
  return apiRequest(`/api/books${query}`);
}

/** 3.2 Obtener ficha completa de un libro */
export function getBookById(id) {
  return apiRequest(`/api/books/${encodeURIComponent(id)}`);
}

/** 3.3 Agregar un nuevo libro (multipart/form-data sin forzar Content-Type) */
export function createBook(formData) {
  return apiRequest('/api/books', {
    method: 'POST',
    body: formData,
  });
}

/** 3.5 Separar un libro (Crear préstamo) */
export function createLoan(loanData) {
  return apiRequest('/api/loans', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(loanData),
  });
}

/** 3.6 Listar libros separados (Préstamos activos) */
export function getLoans() {
  return apiRequest('/api/loans');
}

/** 3.7 Obtener detalle de un préstamo separado */
export function getLoanById(id) {
  return apiRequest(`/api/loans/${encodeURIComponent(id)}`);
}

/** 3.8 Listar préstamos próximos a vencer o vencidos (Vista GENERAL) */
export function getUpcomingLoans() {
  return apiRequest('/api/loans/upcoming');
}

/** 3.9 Marcar préstamo como devuelto */
export function returnLoan(id) {
  return apiRequest(`/api/loans/${encodeURIComponent(id)}/return`, {
    method: 'PATCH',
  });
}
