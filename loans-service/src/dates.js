// Utilidades de fecha en HORA LOCAL (nunca toISOString, que usa UTC).

function formatLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysLocal(days) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Valida formato YYYY-MM-DD y que sea una fecha de calendario real. */
function isValidISODate(value) {
  if (typeof value !== 'string') return false;
  const match = DATE_RE.exec(value.trim());
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** Diferencia en días enteros entre dos fechas YYYY-MM-DD (to - from). */
function diffDays(fromISO, toISO) {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = toISO.split('-').map(Number);
  // Date.UTC evita desfases por horario de verano.
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}

module.exports = { formatLocalDate, addDaysLocal, isValidISODate, diffDays };
