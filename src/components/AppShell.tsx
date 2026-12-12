import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bookmark,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileText,
  Flag,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MailCheck,
  Menu,
  RefreshCw,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { VALIDATION_LIMITS } from '../types/blepp';

function GoogleUsernameOnboardingModal() {
  const { firebaseUser, completeGoogleOnboarding, logout } = useAuth();
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const clean = username.trim();
    if (!VALIDATION_LIMITS.usernameRegex.test(clean)) {
      setError('Username must be 3–30 characters using letters, numbers, underscores, or hyphens.');
      return;
    }
    setSubmitting(true);
    try {
      await completeGoogleOnboarding(clean, 'RPm');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save username.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#182B49]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 sm:p-8 shadow-lg">
        <h2 className="text-xl font-semibold text-[#182B49]">Complete Your BLEPP Profile</h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Signed in as <span className="font-medium text-[#252A34]">{firebaseUser?.email}</span>. Choose a unique username and your target licensure track to continue.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="onboard-username" className="block text-sm font-medium text-[#252A34] mb-1">
              Preferred Username
            </label>
            <input
              id="onboard-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g., future_rpm_2027"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#182B49]"
            />
            <p className="mt-1 text-xs text-slate-500">3–30 characters: letters, numbers, _ or -.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#252A34] mb-1">
              Target Licensure Examination
            </label>
            <div className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-[#F8F9FB] text-slate-700">
              Registered Psychometrician (RPm)
            </div>
          </div>
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#252A34] cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-[#182B49] text-white text-sm font-medium rounded-lg hover:bg-[#223B63] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save & Continue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    isGuest,
    profile,
    isEmailVerified,
    isSuspended,
    isAdmin,
    needsUsernameSetup,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
  } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const handleResendVerify = async () => {
    setVerifyMsg('');
    try {
      await resendVerificationEmail();
      setVerifyMsg('Verification email sent. Please check your inbox and spam folder.');
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : 'Unable to send verification email.');
    }
  };

  const handleRefreshVerify = async () => {
    const ok = await refreshVerificationStatus();
    setVerifyMsg(
      ok
        ? 'Email verified! All learning and progress features are now unlocked.'
        : 'Email is still unverified. Click the link sent to your email address, then check again.'
    );
  };

  const registeredNav = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/reviewer', label: 'Reviewer', icon: BookOpen },
    { to: '/study', label: 'Study Mode', icon: GraduationCap },
    { to: '/mock-exams', label: 'Mock Exams', icon: ClipboardCheck },
    { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
    { to: '/notes', label: 'My Notes', icon: FileText },
    { to: '/flagged', label: 'Flagged Questions', icon: Flag },
    { to: '/history', label: 'Examination History', icon: Clock },
    { to: '/progress', label: 'My Progress', icon: BarChart3 },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  // Guest Navigation Layout (3-zone Top Bar Contract)
  if (isGuest) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8F9FB]">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <Link
              to="/"
              className="text-base sm:text-lg font-bold tracking-tight text-[#182B49] whitespace-nowrap shrink-0"
            >
              BLEPP 2027 Reviewer
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <Link
                to="/"
                className={`hover:text-[#182B49] transition-colors whitespace-nowrap shrink-0 ${
                  location.pathname === '/' ? 'text-[#182B49] font-semibold' : ''
                }`}
              >
                Home
              </Link>
              <Link
                to="/mock-exams"
                className={`hover:text-[#182B49] transition-colors whitespace-nowrap shrink-0 ${
                  location.pathname.startsWith('/mock-exams') ? 'text-[#182B49] font-semibold' : ''
                }`}
              >
                Mock Exams
              </Link>
              <Link
                to="/login"
                className={`hover:text-[#182B49] transition-colors whitespace-nowrap shrink-0 ${
                  location.pathname === '/login' ? 'text-[#182B49] font-semibold' : ''
                }`}
              >
                Login
              </Link>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/register"
                className="hidden md:inline-flex px-4 py-2 text-xs font-medium text-white bg-[#182B49] rounded-lg hover:bg-[#223B63] transition-colors whitespace-nowrap shrink-0"
              >
                Register Free
              </Link>
              <button
                type="button"
                aria-label="Toggle Menu"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 text-sm font-medium text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Home
              </Link>
              <Link
                to="/mock-exams"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 text-sm font-medium text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Mock Exams
              </Link>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 text-sm font-medium text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 text-sm font-medium text-white bg-[#182B49] rounded-lg text-center"
              >
                Register Free
              </Link>
            </div>
          )}
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-white border-t border-slate-200 py-8 px-4 sm:px-6 mt-12">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              <p className="font-semibold text-[#182B49]">BLEPP 2027 Reviewer & Mock Exam</p>
              <p className="mt-1 max-w-2xl">
                Independent educational platform. Not officially affiliated with or endorsed by the Professional Regulation Commission (PRC) or the Professional Regulatory Board of Psychology.
              </p>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <Link to="/mock-exams" className="hover:text-[#182B49]">
                Guest Mock Exams
              </Link>
              <Link to="/register" className="hover:text-[#182B49]">
                Create Account
              </Link>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // Registered User Layout with Responsive Sidebar
  return (
    <div className="min-h-screen flex bg-[#F8F9FB]">
      {needsUsernameSetup && <GoogleUsernameOnboardingModal />}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <Link to="/dashboard" className="text-base font-bold tracking-tight text-[#182B49] whitespace-nowrap">
            BLEPP 2027 Reviewer
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {registeredNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#182B49] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#182B49]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          {profile && (
            <div className="text-xs text-slate-500">
              <p className="font-semibold text-[#252A34] truncate">{profile.username}</p>
              <p className="mt-0.5 truncate">
                {profile.targetTrack} Track · {profile.email}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
          <Link to="/dashboard" className="text-base font-bold text-[#182B49] whitespace-nowrap">
            BLEPP 2027 Reviewer
          </Link>
          <button
            type="button"
            aria-label="Open Navigation"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-[#182B49]/40" onClick={() => setMobileMenuOpen(false)}>
            <div
              className="w-72 max-w-[85vw] h-full bg-white border-r border-slate-200 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
                <span className="text-base font-bold text-[#182B49]">Menu</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {registeredNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                          isActive ? 'bg-[#182B49] text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Account Status / Verification Banners */}
        {isSuspended && (
          <div className="bg-red-50 border-b border-red-200 px-4 sm:px-8 py-4">
            <div className="max-w-6xl mx-auto flex items-start gap-3 text-sm text-red-900">
              <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Account Suspended</p>
                <p className="mt-0.5 text-red-800">
                  Your account has been temporarily suspended by an administrator. Saving progress, bookmarks, notes, and exam attempts is disabled.
                </p>
              </div>
            </div>
          </div>
        )}

        {!isEmailVerified && !isSuspended && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-3.5">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-sm text-amber-950">
                <MailCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Email Verification Required for Saving Progress</p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Please verify your email address via the link sent to your inbox to save Study Mode answers, Bookmarks, Notes, Flags, and Mock Exam History.
                  </p>
                  {verifyMsg && <p className="text-xs font-medium text-[#182B49] mt-1">{verifyMsg}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResendVerify}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-amber-300 text-amber-900 rounded-lg hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  onClick={handleRefreshVerify}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#182B49] text-white rounded-lg hover:bg-[#223B63] cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  I Verified
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-8 py-4 mt-8">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 text-[11px] text-slate-500">
            <p>
              BLEPP 2027 Reviewer & Mock Exam · Independent educational platform (not affiliated with PRC).
            </p>
            {isAdmin && (
              <Link
                to="/admin"
                aria-label="Administrative Portal"
                title="Administrative Portal"
                className="group inline-flex items-center gap-1 p-1.5 rounded hover:bg-slate-100 transition-colors shrink-0"
              >
                <span className="w-1 h-1 rounded-full bg-slate-300 group-hover:bg-[#182B49] transition-colors" />
                <span className="w-1 h-1 rounded-full bg-slate-300 group-hover:bg-[#182B49] transition-colors" />
                <span className="w-1 h-1 rounded-full bg-slate-300 group-hover:bg-[#182B49] transition-colors" />
              </Link>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
