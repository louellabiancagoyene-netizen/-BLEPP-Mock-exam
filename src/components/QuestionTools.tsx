import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteUserNote,
  saveUserNote,
  submitQuestionFlag,
} from '../services/firestoreService';
import {
  FLAG_REASONS,
  FlagReason,
  PersonalNote,
  Question,
  VALIDATION_LIMITS,
} from '../types/blepp';

export function FlagQuestionModal({
  question,
  onClose,
  onSubmitted,
}: {
  question: Question;
  onClose: () => void;
  onSubmitted?: () => void;
}) {
  const { firebaseUser, isEmailVerified, isSuspended } = useAuth();
  const [reason, setReason] = useState<FlagReason>('Incorrect answer');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!isEmailVerified) {
      setError('Please verify your email address before flagging questions.');
      return;
    }
    if (isSuspended) {
      setError('Your account is currently suspended.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await submitQuestionFlag({
        userId: firebaseUser.uid,
        userEmail: firebaseUser.email || '',
        question,
        reason,
        comment,
      });
      setSuccess(true);
      onSubmitted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit flag report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#182B49]/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-[#182B49]">Flag Question for Review</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="mt-4 space-y-4">
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
              Your report for <span className="font-mono font-semibold">{question.questionId}</span> has been submitted with status <span className="font-semibold">Pending</span>. You can track administrator updates on your Flagged Questions page.
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-[#182B49] text-white text-sm font-medium rounded-lg hover:bg-[#223B63] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <p className="text-xs text-slate-500">
              {question.subject} · Question ID: <span className="font-mono">{question.questionId}</span>
            </p>

            <div>
              <label htmlFor="flag-reason" className="block text-sm font-medium text-[#252A34] mb-1">
                Flag Reason
              </label>
              <select
                id="flag-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as FlagReason)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#182B49]"
              >
                {FLAG_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="flag-comment" className="block text-sm font-medium text-[#252A34] mb-1">
                Additional Comments (Optional)
              </label>
              <textarea
                id="flag-comment"
                rows={4}
                maxLength={VALIDATION_LIMITS.commentMax}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Describe the error, citation discrepancy, or ambiguity..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#182B49]"
              />
              <p className="mt-1 text-xs text-slate-400 text-right tabular-nums">
                {comment.length} / {VALIDATION_LIMITS.commentMax}
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#252A34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-[#182B49] text-white text-sm font-medium rounded-lg hover:bg-[#223B63] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Flag'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function PersonalNoteModal({
  question,
  existingNote,
  onClose,
  onSaved,
  onDeleted,
}: {
  question: Question;
  existingNote: PersonalNote | null;
  onClose: () => void;
  onSaved: (note: PersonalNote) => void;
  onDeleted: (questionId: string) => void;
}) {
  const { firebaseUser, isEmailVerified, isSuspended } = useAuth();
  const [content, setContent] = useState(existingNote?.content || '');
  const [saving, setSaving] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setContent(existingNote?.content || '');
  }, [existingNote]);

  const handleSave = async (silent = false) => {
    if (!firebaseUser) return;
    if (!content.trim()) {
      if (!silent) setError('Enter note text before saving.');
      return;
    }
    if (!isEmailVerified) {
      setError('Verify your email address to save private notes.');
      return;
    }
    if (isSuspended) {
      setError('Your account is suspended.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const saved = await saveUserNote(firebaseUser.uid, question, content);
      onSaved(saved);
      setStatusText('Saved');
      if (!silent) onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setSaving(false);
    }
  };

  // Debounced auto-save after 1.5s of inactivity when editing an existing note or typing
  useEffect(() => {
    const trimmed = content.trim();
    if (!trimmed || trimmed === (existingNote?.content || '').trim()) return;
    const timer = window.setTimeout(() => {
      void handleSave(true);
    }, 1500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content]);

  const handleDelete = async () => {
    if (!firebaseUser || !existingNote) return;
    setSaving(true);
    setError('');
    try {
      await deleteUserNote(firebaseUser.uid, question.questionId);
      onDeleted(question.questionId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete note.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#182B49]/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-semibold text-[#182B49]">Personal Study Note</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Private to your account · {question.subject}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <p className="text-xs text-slate-600 line-clamp-2 bg-[#F8F9FB] p-3 rounded-lg border border-slate-200">
            {question.questionText}
          </p>

          <textarea
            rows={6}
            maxLength={VALIDATION_LIMITS.noteContentMax}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setStatusText('');
            }}
            placeholder="Write mnemonics, law citations, or clinical distinctions to remember..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#182B49]"
          />

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{saving ? 'Saving changes...' : statusText || 'Changes auto-save automatically'}</span>
            <span className="tabular-nums">
              {content.length} / {VALIDATION_LIMITS.noteContentMax}
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {existingNote ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Delete Note
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#252A34] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void handleSave(false)}
                disabled={saving || !content.trim()}
                className="px-5 py-2 bg-[#182B49] text-white text-sm font-medium rounded-lg hover:bg-[#223B63] disabled:opacity-50 cursor-pointer"
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  danger = false,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-[#182B49]/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
        <h3 className="text-lg font-semibold text-[#182B49]">{title}</h3>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#252A34] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg cursor-pointer ${
              danger ? 'bg-red-700 hover:bg-red-800' : 'bg-[#182B49] hover:bg-[#223B63]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
