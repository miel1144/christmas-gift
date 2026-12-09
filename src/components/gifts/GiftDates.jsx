import { shortDate } from '../../utils/dates';

/** Línea de un regalo: (de/para quién, si hay título) · enviado · abierto o sin abrir. */
export default function GiftDates({ g, who = null }) {
  return (
    <span className="gift-dates muted small">
      {who && <>{who} · </>}
      <time dateTime={g.created_at}>enviado {shortDate(g.created_at)}</time>
      {' · '}
      {g.opened_at ? <time dateTime={g.opened_at}>abierto {shortDate(g.opened_at)}</time> : 'sin abrir'}
    </span>
  );
}
