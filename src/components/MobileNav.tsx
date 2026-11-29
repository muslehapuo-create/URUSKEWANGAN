import React from 'react';
import { BarChart3, LayoutDashboard, ListOrdered, Plus, Target } from 'lucide-react';
import type { AppSection } from '../types';

interface MobileNavProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onAddTransaction: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeSection,
  onNavigate,
  onAddTransaction,
}) => {
  const itemClass = (active: boolean) =>
    `flex flex-col items-center justify-center min-h-[48px] text-[11px] font-medium transition-colors ${
      active ? 'text-[#173b35] font-semibold' : 'text-[#64756d]'
    }`;

  return (
    <nav
      aria-label="Navigasi mudah alih"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#dce5e0] pb-safe"
    >
      <div className="grid grid-cols-5 items-center h-16 px-1">
        <button
          type="button"
          onClick={() => onNavigate('ringkasan')}
          className={itemClass(activeSection === 'ringkasan')}
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span>Ringkasan</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('laporan')}
          className={itemClass(activeSection === 'laporan')}
        >
          <BarChart3 className="w-5 h-5 mb-0.5" />
          <span>Laporan</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onAddTransaction}
            aria-label="Tambah transaksi baharu"
            className="w-12 h-12 rounded-2xl bg-[#173b35] text-white flex items-center justify-center shadow-md active:scale-95 transition-transform"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('transaksi')}
          className={itemClass(activeSection === 'transaksi')}
        >
          <ListOrdered className="w-5 h-5 mb-0.5" />
          <span>Transaksi</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('bajet')}
          className={itemClass(activeSection === 'bajet')}
        >
          <Target className="w-5 h-5 mb-0.5" />
          <span>Bajet</span>
        </button>
      </div>
    </nav>
  );
};
