import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { VALIDATION_LIMITS } from '../types/blepp';

export function ProfileSettingsPage() {
  const {
    firebaseUser,
    profile,
    isEmailVerified,
    updateProfileSettings,
    requestPasswordReset,
    resendVerificationEmail,
  } = useAuth();

  const [username, setUsername] = useState(profile?.username || '');
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      setUsername(profile.username);
      setDisplayName(profile.displayName);
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (!VALIDATION_LIMITS.usernameRegex.test(username.trim())) {
      setError('Username must be 3–30 characters using letters, numbers, underscores, or hyphens.');
      return;
    }
    if (!displayName.trim()) {
      setError('Display name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateProfileSettings({
        username: username.trim(),
        displayName: displayName.trim(),
        targetTrack: 'RPm',
      });
      setMessage('Profile settings updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    if (!firebaseUser?.email) return;
    setMessage('');
    setError('');
    try {
      await requestPasswordReset(firebaseUser.email);
      setMessage(`Password reset email sent to ${firebaseUser.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#182B49]">Profile & Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your BLEPP examinee profile, preferred licensure track, and account security.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Email Address</label>
          <input
            type="text"
            readOnly
            value={firebaseUser?.email || ''}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-[#F8F9FB] text-slate-600"
          />
          <p className="mt-1 text-xs text-slate-500">
            Verification status:{' '}
            <strong className={isEmailVerified ? 'text-emerald-700' : 'text-amber-700'}>
              {isEmailVerified ? 'Verified' : 'Unverified'}
            </strong>
            {!isEmailVerified && (
              <button
                type="button"
                onClick={() => void resendVerificationEmail()}
                className="ml-2 text-[#182B49] underline cursor-pointer"
              >
                Resend verification link
              </button>
            )}
          </p>
        </div>

        <div>
          <label htmlFor="prof-username" className="block text-sm font-medium text-[#252A34] mb-1">
            Preferred Username
          </label>
          <input
            id="prof-username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#182B49]"
          />
        </div>

        <div>
          <label htmlFor="prof-display" className="block text-sm font-medium text-[#252A34] mb-1">
            Display Name
          </label>
          <input
            id="prof-display"
            type="text"
            required
            maxLength={VALIDATION_LIMITS.displayNameMax}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#182B49]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#252A34] mb-1">
            Target Licensure Examination
          </label>
          <div className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-[#F8F9FB] text-slate-700">
            Registered Psychometrician (RPm)
          </div>
        </div>

        {message && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
            {message}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          {profile?.authProvider === 'password' ? (
            <button
              type="button"
              onClick={handleResetPassword}
              className="text-xs font-medium text-[#557A95] hover:text-[#182B49] underline cursor-pointer"
            >
              Send Password Reset Email
            </button>
          ) : (
            <span className="text-xs text-slate-500">Signed in via Google Authentication</span>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-[#182B49] text-white text-sm font-medium rounded-lg hover:bg-[#223B63] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
