import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types/auth';

export interface MenuItem {
  id: string;
  label: string;
  to?: string;
  action?: 'logout';
}

function getMenuItems(role: UserRole, actualRole: UserRole | null): MenuItem[] {
  if (role === 'teacher' || role === 'admin') {
    const items: MenuItem[] = [];
    if (actualRole === 'admin') {
      items.push({ id: 'admin', label: 'ADMIN PANEL', to: '/admin' });
    }
    items.push(
      { id: 'home', label: 'HOME', to: '/teacher' },
      { id: 'cert-generator', label: 'CERTIFICATE', to: '/certificate-generator' },
      { id: 'upload', label: 'UPLOAD', to: '/upload' },
      { id: 'report', label: 'REPORT', to: '/reports' },
      { id: 'logout', label: 'LOGOUT', action: 'logout' }
    );
    return items;
  }

  const isGuest = role === 'guest';
  const items: MenuItem[] = [
    { id: 'home', label: 'HOME', to: isGuest ? '/guest' : '/student' },
    { id: 'thajweed', label: 'THAJWEED', to: '/thajweed' },
    { id: 'qiraat', label: "QIRA'AT", to: '/qiraat' },
    { id: 'learn-arabic', label: 'LEARN ARABIC', to: '/learn-arabic' }
  ];

  if (!isGuest) {
    items.push({ id: 'certificates', label: 'CERTIFICATES', to: '/certificates' });
  }

  items.push({
    id: 'logout',
    label: isGuest ? 'EXIT GUEST MODE' : 'LOGOUT',
    action: 'logout'
  });

  return items;
}

export interface SideMenuProps {
  open: boolean;
  onClose: () => void;
  role: UserRole;
  activeKey?: string;
  title?: string;
}

export function SideMenu({
  open,
  onClose,
  role,
  activeKey = '',
  title = 'UK QURAN'
}: SideMenuProps) {
  const navigate = useNavigate();
  const { logout, role: actualRole } = useAuth();
  const items = getMenuItems(role, actualRole);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const handleItemClick = async (item: MenuItem) => {
    onClose();
    if (item.action === 'logout') {
      await logout();
      navigate('/', { replace: true });
      return;
    }
    if (activeKey && item.id === activeKey) return;
    if (item.to) {
      navigate(item.to);
    }
  };

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-[1050] bg-black/25 transition-opacity duration-300 ${
          open ? 'visible opacity-100' : 'invisible opacity-0 pointer-events-none'
        }`}
      />
      <aside
        aria-hidden={!open}
        aria-label="Navigation menu"
        className={`fixed right-0 top-0 z-[1100] flex h-screen w-[60vw] max-w-[340px] flex-col bg-white px-8 pb-7 pt-8 shadow-[-18px_0_45px_rgba(0,0,0,0.12)] transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="ml-auto cursor-pointer border-0 bg-transparent text-[28px] leading-none text-[#333] hover:text-black"
        >
          ×
        </button>

        <p className="m-0 text-[22px] font-bold uppercase tracking-[0.18em] text-[#888]">{title}</p>

        <nav className="mt-12 flex flex-col gap-7">
          {items.map((item, idx) => {
            const isActive = activeKey === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleItemClick(item)}
                className={`cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-semibold tracking-[0.08em] transition-colors ${
                  idx > 0 ? 'border-t border-black/10 pt-7' : ''
                } ${isActive ? 'text-[#0f4ad6]' : 'text-[#111] hover:text-[#0f4ad6]'}`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
