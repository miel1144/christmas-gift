const OPTS = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
const FMT = new Intl.DateTimeFormat('es-MX', OPTS);
const FMT_YEAR = new Intl.DateTimeFormat('es-MX', { ...OPTS, year: 'numeric' });

/** Fecha corta de un regalo: «8 dic, 14:30» (con año si no es el actual). */
export function shortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return (d.getFullYear() === new Date().getFullYear() ? FMT : FMT_YEAR).format(d).replace(/\./g, '');
}
