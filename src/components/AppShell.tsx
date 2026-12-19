import { useState, type ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types/auth';
import { DonateModal } from './DonateModal';
import { SideMenu } from './SideMenu';

export interface AppShellProps {
  title: string;
  subtitle?: string;
  activeMenuKey?: string;
  menuTitle?: string;
  roleOverride?: UserRole;
  showAvatar?: boolean;
  avatarBg?: string;
  showBackButton?: boolean;
  onBack?: () => void;
  showDonateButton?: boolean;
  children: ReactNode;
}

export function AppShell({
  title,
  subtitle,
  activeMenuKey = '',
  menuTitle = 'UK QURAN',
  roleOverride,
  showAvatar = false,
  avatarBg = '#4A90E2',
  showBackButton = false,
  onBack,
  showDonateButton = false,
  children
}: AppShellProps) {
  const { role } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const effectiveRole: UserRole = roleOverride ?? role ?? 'guest';

  return (
    <div className="min-h-dvh w-full bg-[#F4F5F7] pb-24">
      <header className="flex items-center justify-between gap-3 border-b border-[#eaeaea] bg-white px-5 py-[18px] sm:px-8 sm:py-6">
        <div className="flex min-w-0 items-center gap-3.5">
          {showBackButton && (
            <button
              type="button"
              onClick={onBack}
              title="Go Back"
              aria-label="Go Back"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[#8E785C] transition-colors hover:bg-[#8E785C]/10"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#8E785C"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
          )}

          {showAvatar && (
            <div
              className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: avatarBg }}
            >
              <img
                src="/images/Logo/logo-black-icon.webp"
                alt="UK Quran logo"
                width={50}
                height={50}
                className="h-[50px] w-[50px] rounded-full border-2 border-black object-cover"
              />
            </div>
          )}

          <div className="min-w-0">
            <h2 className="m-0 truncate text-lg font-semibold text-[#5C4B37]">{title}</h2>
            {subtitle && <p className="m-0 mt-0.5 truncate text-xs text-[#8E785C]">{subtitle}</p>}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2.5">
          {showDonateButton && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setDonateOpen(true);
              }}
              aria-label="Donate"
              className="cursor-pointer rounded-full border-0 bg-[#99aceb] px-3.5 py-2.5 text-[13px] font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[#dbeafe] hover:text-[#1e3a8a]"
            >
              Donate
            </button>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[22px] leading-none text-[#111] transition-colors hover:bg-black/5"
          >
            ☰
          </button>
        </div>
      </header>

      <main>{children}</main>

      <SideMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        role={effectiveRole}
        activeKey={activeMenuKey}
        title={menuTitle}
      />

      {showDonateButton && (
        <DonateModal open={donateOpen} onClose={() => setDonateOpen(false)} />
      )}
    </div>
  );
}
