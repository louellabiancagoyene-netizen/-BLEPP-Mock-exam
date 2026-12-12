import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchAllUsersAdmin,
  fetchUserAttemptsAdmin,
  updateUserStatusAdmin,
} from '../../services/firestoreService';
import { ExamAttempt, UserProfile } from '../../types/blepp';
import { AdminLayout } from './AdminLayout';

function formatDate(val: unknown): string {
  if (!val) return '—';
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate().toLocaleDateString();
  }
  return '—';
}

export function AdminUsersPage() {
  const { requestPasswordReset } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [userAttempts, setUserAttempts] = useState<ExamAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingAttempts, setLoadingAttempts] = useState(false);
  const [resetFeedback, setResetFeedback] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    try {
      const list = await fetchAllUsersAdmin();
      setUsers(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const handleToggleStatus = async (user: UserProfile) => {
    const nextStatus = user.accountStatus === 'active' ? 'suspended' : 'active';
    await updateUserStatusAdmin(user.uid, nextStatus, user.role);
    setUsers((prev) =>
      prev.map((u) => (u.uid === user.uid ? { ...u, accountStatus: nextStatus } : u))
    );
    if (selectedUser?.uid === user.uid) {
      setSelectedUser({ ...selectedUser, accountStatus: nextStatus });
    }
  };

  const handleInspectAttempts = async (user: UserProfile) => {
    setSelectedUser(user);
    setLoadingAttempts(true);
    try {
      const att = await fetchUserAttemptsAdmin(user.uid);
      setUserAttempts(att);
    } finally {
      setLoadingAttempts(false);
    }
  };

  const handleSendPasswordReset = async (user: UserProfile) => {
    setResetFeedback('');
    try {
      await requestPasswordReset(user.email);
      setResetFeedback(`Password reset link sent to ${user.email}.`);
    } catch (err) {
      setResetFeedback(err instanceof Error ? err.message : 'Unable to send password reset email.');
    }
  };

  const filtered = users.filter((u) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      u.email.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q) ||
      u.authProvider.toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#182B49]">Registered Users & Credentials Recovery</h2>
            <p className="text-xs text-slate-500">
              View registered usernames, email addresses, UIDs, and sign-in methods. Passwords are encrypted by Firebase Authentication and never stored in plain text—use Reset Password to email a recovery link.
            </p>
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username, email, or UID..."
            className="px-3.5 py-2 text-xs border border-slate-300 rounded-lg bg-white w-full sm:w-72"
          />
        </div>

        {resetFeedback && (
          <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs font-medium text-[#182B49]">
            {resetFeedback}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 h-48 animate-pulse" />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">Username / Email</th>
                    <th className="py-3 px-4">User ID</th>
                    <th className="py-3 px-4">Sign-In Method</th>
                    <th className="py-3 px-4">Registered</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filtered.map((u) => (
                    <tr key={u.uid} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#182B49]">{u.username}</p>
                        <p className="text-slate-600 font-mono text-[11px]">{u.email}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{u.uid}</td>
                      <td className="py-3 px-4 text-slate-700">
                        {u.authProvider === 'google' ? 'Google Sign-In' : 'Email / Password'}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(u.createdAt)}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-medium ${
                            u.accountStatus === 'active' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {u.accountStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        {u.authProvider === 'password' && (
                          <button
                            type="button"
                            onClick={() => void handleSendPasswordReset(u)}
                            className="px-2.5 py-1 border border-slate-300 rounded text-[#182B49] hover:bg-slate-50 cursor-pointer"
                          >
                            Reset Password
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleInspectAttempts(u)}
                          className="px-2.5 py-1 border border-slate-300 rounded text-[#182B49] hover:bg-slate-50 cursor-pointer"
                        >
                          Records
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(u)}
                          className={`px-2.5 py-1 rounded text-white cursor-pointer ${
                            u.accountStatus === 'active'
                              ? 'bg-red-700 hover:bg-red-800'
                              : 'bg-emerald-700 hover:bg-emerald-800'
                          }`}
                        >
                          {u.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedUser && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#182B49]">
                Examination Records: {selectedUser.username} ({selectedUser.email})
              </h3>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="text-xs text-slate-500 hover:text-[#182B49] cursor-pointer"
              >
                Close
              </button>
            </div>
            {loadingAttempts ? (
              <p className="text-xs text-slate-500">Loading records...</p>
            ) : userAttempts.length === 0 ? (
              <p className="text-xs text-slate-500">No mock examinations completed by this user.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {userAttempts.map((a) => (
                  <div key={a.attemptId} className="py-2.5 flex items-center justify-between">
                    <span>{a.examTitle}</span>
                    <span className="font-mono font-semibold text-[#182B49] tabular-nums">
                      {a.correctCount}/{a.totalQuestions} ({a.percentage.toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
