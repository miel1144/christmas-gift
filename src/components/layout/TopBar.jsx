import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { signOut } from '../../services/supabase/auth';
import { useAuthStore } from '../../store/authStore';
import ProfileModal from '../profile/ProfileModal';
import { navigate } from '../../hooks/useRoute';

/**
 * Barra superior: contenido propio a la izquierda; acciones, nombre y "salir" a la derecha.
 * Clic en el nombre abre el perfil.
 *
 * `collapsible`: en pantallas estrechas las acciones de la derecha se guardan tras un
 * botón "menú" (desplegable), para que la barra quepa en una sola línea.
 */
export default function TopBar({ left, children, collapsible = false }) {
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);
  const [profileOpen, setProfileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const barRef = useRef(null);

  // El menú se cierra al tocar fuera o con Esc.
  useEffect(() => {
    if (!menuOpen) return;
    const outside = (e) => !barRef.current?.contains(e.target) && setMenuOpen(false);
    const esc = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('keydown', esc);
    };
  }, [menuOpen]);

  return (
    <header ref={barRef} className={`topbar ${collapsible ? 'collapsible' : ''} ${menuOpen ? 'menu-open' : ''}`}>
      <div className="topbar-side topbar-left">{left}</div>
      {collapsible && (
        <button
          className="link topbar-menu-btn"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? 'cerrar' : 'menú'}
        </button>
      )}
      {/* Elegir una acción del menú lo cierra (el clic llega primero al botón). */}
      <div id={menuId} className="topbar-side topbar-actions" onClick={(e) => e.target.closest('button') && setMenuOpen(false)}>
        {children}
        <span className="who">
          <button className="link who-name" onClick={() => setProfileOpen(true)} title="Editar tu perfil">
            {profile?.display_name ?? session?.user.email}
          </button>
          {profile?.role === 'superadmin' && (
            <button className="badge badge-link" onClick={() => navigate('/admin')} title="Abrir el panel de superadmin">admin</button>
          )}
        </span>
        <button className="link" onClick={() => signOut()}>salir</button>
      </div>
      {/* Fuera de la barra: así queda por encima de los paneles abiertos de la sala. */}
      {profileOpen && createPortal(<ProfileModal onClose={() => setProfileOpen(false)} />, document.body)}
    </header>
  );
}
