import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ClipboardCheck, Database, Flag, LayoutDashboard, Lock, Users } from 'lucide-react';
import { ADMIN_PASSCODE_SESSION_KEY } from '../../components/ProtectedRoutes';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const tabs = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'User Management', icon: Users, end: false },
    { to: '/admin/questions', label: 'Question Bank', icon: Database, end: false },
    { to: '/admin/mock-exams', label: 'Mock Exams', icon: ClipboardCheck, end: false },
    { to: '/admin/flags', label: 'Flagged Reports', icon: Flag, end: false },
  ];

  const handleLock = () => {
    try {
      sessionStorage.removeItem(ADMIN_PASSCODE_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
    navigate('/dashboard');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#557A95]">Restricted Administration</p>
            <h1 className="text-xl font-bold text-[#182B49]">BLEPP 2027 Admin Console</h1>
          </div>
          <button
            type="button"
            onClick={handleLock}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            Lock Console
          </button>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#182B49] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#182B49]'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {children}
    </div>
  );
}
