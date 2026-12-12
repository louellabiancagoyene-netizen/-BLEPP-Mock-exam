import React, { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const ADMIN_PASSCODE_SESSION_KEY = 'blepp_admin_passcode_uid';
const ADMIN_PASSCODE_SALT = 'blepp2027-admin-salt:';
const ADMIN_PASSCODE_SHA256 = '8e80f7170320bcecb7429c8392a8f49dfdee5587bb7b237ac7e1b66d3376fced';

async function verifyAdminPasscodeHash(input: string): Promise<boolean> {
  const data = new TextEncoder().encode(`${ADMIN_PASSCODE_SALT}${input}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return hex === ADMIN_PASSCODE_SHA256;
}

export function LoadingScreen() {
  return (
    <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-6">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-[#182B49] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="mt-3 text-sm text-slate-600">Loading BLEPP 2027 Platform...</p>
      </div>
    </div>
  );
}

export function RequireRegistered({ children }: { children: React.ReactNode }) {
  const { authReady, isGuest } = useAuth();
  const location = useLocation();

  if (!authReady) return <LoadingScreen />;
  if (isGuest) {
    return <Navigate to="/login" state={{ from: location.pathname, guestBlocked: true }} replace />;
  }
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { authReady, isGuest, isAdmin, firebaseUser } = useAuth();
  const location = useLocation();
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [checking, setChecking] = useState(false);
  const [unlockedUid, setUnlockedUid] = useState<string>(() => {
    try {
      return sessionStorage.getItem(ADMIN_PASSCODE_SESSION_KEY) || '';
    } catch {
      return '';
    }
  });

  if (!authReady) return <LoadingScreen />;
  if (isGuest) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  // Completely redirect any non-admin user away from /admin without showing the passcode prompt
  if (!isAdmin || !firebaseUser) {
    return <Navigate to="/dashboard" replace />;
  }

  const isUnlocked = unlockedUid === firebaseUser.uid;
  if (isUnlocked) {
    return <>{children}</>;
  }

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const now = Date.now();
    if (now < lockedUntil) {
      const waitSec = Math.ceil((lockedUntil - now) / 1000);
      setError(`Too many incorrect attempts. Please wait ${waitSec}s before trying again.`);
      return;
    }

    setChecking(true);
    try {
      const ok = await verifyAdminPasscodeHash(passcode);
      if (!ok) {
        const nextFailed = failedAttempts + 1;
        setFailedAttempts(nextFailed);
        if (nextFailed >= 5) {
          setLockedUntil(Date.now() + 30000);
          setFailedAttempts(0);
          setError('Too many incorrect attempts. Passcode entry paused for 30 seconds.');
        } else {
          setError('Incorrect admin console passcode.');
        }
        return;
      }

      try {
        sessionStorage.setItem(ADMIN_PASSCODE_SESSION_KEY, firebaseUser.uid);
      } catch {
        // ignore storage errors
      }
      setPasscode('');
      setFailedAttempts(0);
      setUnlockedUid(firebaseUser.uid);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#182B49] text-white flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs font-medium text-[#557A95]">Restricted Verification</p>
          <h1 className="text-lg font-bold text-[#182B49]">Admin Console Passcode</h1>
        </div>
      </div>

      <p className="text-xs text-slate-600 leading-relaxed">
        Authenticated as <span className="font-medium text-[#252A34]">{firebaseUser.email}</span>. Enter the administrator passcode to unlock the management console for this session.
      </p>

      <form onSubmit={handleUnlock} className="space-y-4">
        <div>
          <label htmlFor="admin-passcode" className="block text-xs font-medium text-[#252A34] mb-1">
            Administrator Passcode
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              id="admin-passcode"
              type={showPasscode ? 'text' : 'password'}
              required
              autoFocus
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter admin passcode"
              className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#182B49]"
            />
            <button
              type="button"
              aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
              onClick={() => setShowPasscode((v) => !v)}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <Link to="/dashboard" className="text-xs font-medium text-slate-500 hover:text-[#182B49]">
            Back to Dashboard
          </Link>
          <button
            type="submit"
            disabled={checking}
            className="px-5 py-2.5 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] disabled:opacity-50 cursor-pointer"
          >
            {checking ? 'Verifying...' : 'Unlock Console'}
          </button>
        </div>
      </form>
    </div>
  );
}
