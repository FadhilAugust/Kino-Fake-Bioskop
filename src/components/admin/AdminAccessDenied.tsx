import { ArrowLeft, LogIn, ShieldAlert } from 'lucide-react';
import { AuthUser } from '../../types';

interface AdminAccessDeniedProps {
  currentUser: AuthUser | null;
  onSignIn: () => void;
  onBackToStore: () => void;
}

export function AdminAccessDenied({
  currentUser,
  onSignIn,
  onBackToStore,
}: AdminAccessDeniedProps) {
  const isLoggedInCustomer = Boolean(currentUser && currentUser.role !== 'admin');

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F5F5F7] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          background:
            'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(255,255,255,0.14), transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 shadow-[0_32px_90px_rgba(0,0,0,0.65)] p-7 sm:p-8 text-center space-y-6 animate-scale-in">
        <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6 text-[#E5A93C]" strokeWidth={1.7} />
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#9CA3AF]">
            KINO Backoffice
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F5F5F7]">
            {isLoggedInCustomer ? 'Access Denied' : 'Admin Login Required'}
          </h1>
          <p className="text-sm text-[#9CA3AF] leading-relaxed">
            {isLoggedInCustomer
              ? `Signed in as ${currentUser?.email}. This account does not have administrator privileges to access cinema operations.`
              : 'Please sign in with an authorized administrator email address to manage showtimes, seating, and orders.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onSignIn}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-xs font-semibold hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{isLoggedInCustomer ? 'Switch Account' : 'Admin Sign In'}</span>
          </button>
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to KINO</span>
          </button>
        </div>
      </div>
    </div>
  );
}
