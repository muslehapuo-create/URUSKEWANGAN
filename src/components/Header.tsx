import React from 'react';
import { LogOut, Plus } from 'lucide-react';
import type { AppSection } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onAddTransaction: () => void;
  onLogout: () => void;
  userEmail?: string | null;
  syncError?: string | null;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'laporan', label: 'Laporan' },
  { id: 'transaksi', label: 'Transaksi' },
  { id: 'bajet', label: 'Bajet' },
];

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  onNavigate,
  onAddTransaction,
  onLogout,
  userEmail,
  syncError,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#dce5e0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Wordmark */}
        <a
          href="#ringkasan"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('ringkasan');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-[#173b35] whitespace-nowrap shrink-0"
        >
          MyExpense
        </a>

        {/* Zone 2: Clean Typography Nav Links (Desktop) */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5b6b63]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'text-[#173b35] border-[#173b35] font-semibold'
                    : 'border-transparent hover:text-[#182420] hover:border-[#c3d1ca]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action & Session Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={onAddTransaction}
            className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 bg-[#173b35] hover:bg-[#1f4d45] text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Rekod</span>
          </button>

          <div className="flex items-center gap-2 pl-2 border-l border-[#e3eae6]">
            {userEmail && (
              <span
                title={syncError ? syncError : `Akaun: ${userEmail}`}
                className="hidden lg:inline-block max-w-[160px] truncate text-xs text-[#5b6b63]"
              >
                {userEmail}
              </span>
            )}
            <button
              type="button"
              onClick={onLogout}
              title="Log keluar"
              aria-label="Log keluar"
              className="min-h-[40px] min-w-[40px] sm:px-3 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#47564f] hover:text-[#b91c1c] hover:bg-red-50 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Log Keluar</span>
            </button>
          </div>
        </div>
      </div>

      {syncError && (
        <div className="bg-red-50 border-t border-red-200 px-4 py-1.5 text-center text-xs font-medium text-red-800">
          {syncError}
        </div>
      )}
    </header>
  );
};
