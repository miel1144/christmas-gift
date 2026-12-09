import { useEffect, useRef, useState } from 'react';
import { giftErrorMessage, openGift } from '../../services/supabase/gifts';
import PasswordInput from '../ui/PasswordInput';
import GiftDates from './GiftDates';
import { play } from '../../core/audio/sfx';

/**
 * Copia al portapapeles. La API moderna necesita https (o localhost); si falla
 * (p. ej. al probar en la red local por http), se usa un textarea oculto.
 */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length); // iOS
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

/**
 * Abre un regalo y muestra la carta.
 * - Destinatario de un regalo con contraseña: la pide primero (la comprueba el servidor).
 * - Sin contraseña, o si soy quien lo envió: se abre directamente.
 */
export default function LetterModal({ gift, me, nameOf, onOpened, onClose }) {
  const needsPassword = gift.is_locked && gift.receiver_id === me.id;
  const [message, setMessage] = useState(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(!needsPassword);
  const [error, setError] = useState(null);

  async function open(pw) {
    setBusy(true);
    setError(null);
    try {
      setMessage(await openGift(gift.id, pw));
      play('letter');
      if (gift.receiver_id === me.id && !gift.opened_at) onOpened?.();
    } catch (e) {
      setError(giftErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const [copied, setCopied] = useState(null); // null · true · false
  const copyTimer = useRef(null);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  async function copy() {
    const ok = await copyText(message);
    setCopied(ok);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(null), 1800);
  }

  useEffect(() => {
    if (!needsPassword) open();
    // Solo al montar: abrir el regalo una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const from = nameOf(gift.sender_id), to = nameOf(gift.receiver_id);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={`Carta de ${from}`} onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h2 className="panel-title">[ {gift.title || `carta de ${from} para ${to}`} ]</h2>
          <button className="link" onClick={onClose} aria-label="Cerrar">cerrar</button>
        </div>
        <GiftDates g={gift} who={gift.title ? `de ${from} para ${to}` : null} />

        {message !== null ? (
          <>
            <pre className="letter">{message}</pre>
            <div className="letter-actions">
              {copied !== null && (
                <span className={`small ${copied ? 'msg ok' : 'msg fail'}`} role="status">
                  {copied ? 'copiado' : 'no se pudo copiar'}
                </span>
              )}
              <button className="btn ghost" onClick={copy}>copiar</button>
            </div>
          </>
        ) : needsPassword ? (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              open(password);
            }}
          >
            <p className="muted">Este regalo tiene contraseña. {from} debería habértela dado.</p>
            <label className="field">
              <span>contraseña</span>
              <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoFocus required autoComplete="off" />
            </label>
            {error && <p className="msg fail" role="alert">{error}</p>}
            <button className="btn" type="submit" disabled={busy || !password}>{busy ? '...' : '> abrir'}</button>
          </form>
        ) : error ? (
          <p className="msg fail" role="alert">{error}</p>
        ) : (
          <p className="pending">abriendo...</p>
        )}
      </div>
    </div>
  );
}
