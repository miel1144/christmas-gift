/** Controles de paginación: ‹ anterior · página 2 de 5 · siguiente ›. Sin nada que paginar, no se muestra. */
export default function Pager({ page, pages, total, from, to, onPage, label = 'Paginación' }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label={label}>
      <button className="link" disabled={page <= 1} onClick={() => onPage(page - 1)}>‹ anterior</button>
      <span className="muted small" aria-live="polite">
        {from}–{to} de {total} · página {page} de {pages}
      </span>
      <button className="link" disabled={page >= pages} onClick={() => onPage(page + 1)}>siguiente ›</button>
    </nav>
  );
}

/** Corta `items` en páginas de `size`. La página se ajusta si la lista se acorta. */
export function paginate(items, page, size) {
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(1, page), pages);
  const start = (p - 1) * size;
  return { page: p, pages, total, from: start + 1, to: Math.min(start + size, total), items: items.slice(start, start + size) };
}
