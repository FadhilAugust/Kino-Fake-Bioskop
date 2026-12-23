import { useEffect } from 'react';
import { LogOut, X } from 'lucide-react';
import { AuthUser } from '../types';

interface LogoutConfirmModalProps {
  isOpen: boolean;
  user: AuthUser | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function LogoutConfirmModal({
  isOpen,
  user,
  onCancel,
  onConfirm,
}: LogoutConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen || !user) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0B0D12]/85 backdrop-blur-md animate-fade-in"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="logout-confirm-title"
      aria-describedby="logout-confirm-desc"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-[#11141B]/95 backdrop-blur-2xl border border-white/12 shadow-[0_32px_90px_rgba(0,0,0,0.75)] overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <LogOut className="w-4 h-4 text-[#E5A93C]" strokeWidth={1.8} />
            <h2
              id="logout-confirm-title"
              className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7]"
            >
              Konfirmasi Keluar
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup konfirmasi keluar"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.06] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <p id="logout-confirm-desc" className="text-sm text-[#D1D5DB] leading-relaxed">
            Apakah Anda yakin ingin keluar dari akun{' '}
            <span className="font-medium text-[#F5F5F7]">{user.name}</span>
            {user.role === 'admin' ? ' (Admin)' : ''}?
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 h-11 rounded-xl bg-white/[0.06] border border-white/12 text-sm font-medium text-[#F5F5F7] hover:bg-white/[0.12] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="flex-1 h-11 rounded-xl bg-red-500/90 text-white text-sm font-semibold hover:bg-red-500 transition-colors active:scale-[0.98] cursor-pointer"
            >
              Ya, Keluar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
