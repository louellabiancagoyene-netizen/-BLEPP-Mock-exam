import React, { useEffect, useState } from 'react';
import { getAllSubjectNames } from '../../data/bleppCurriculum';
import {
  fetchAllFlagsAdmin,
  fetchAllQuestionsAdmin,
  updateFlagAdmin,
} from '../../services/firestoreService';
import { FLAG_REASONS, FlagReport, FlagStatus, Question } from '../../types/blepp';
import { AdminLayout } from './AdminLayout';

export function AdminFlagsPage() {
  const [flags, setFlags] = useState<FlagReport[]>([]);
  const [questionsMap, setQuestionsMap] = useState<Record<string, Question>>({});
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [reasonFilter, setReasonFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadFlags = async () => {
    setLoading(true);
    try {
      const [flagList, qList] = await Promise.all([
        fetchAllFlagsAdmin(),
        fetchAllQuestionsAdmin(),
      ]);
      setFlags(flagList);
      const qMap: Record<string, Question> = {};
      qList.forEach((q) => {
        qMap[q.questionId] = q;
      });
      setQuestionsMap(qMap);

      const drafts: Record<string, string> = {};
      flagList.forEach((f) => {
        drafts[f.flagId] = f.adminNotes || '';
      });
      setNotesDraft(drafts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFlags();
  }, []);

  const handleUpdate = async (flag: FlagReport, nextStatus: FlagStatus) => {
    setSavingId(flag.flagId);
    try {
      const notes = notesDraft[flag.flagId] ?? flag.adminNotes ?? '';
      await updateFlagAdmin(flag.flagId, nextStatus, notes);
      setFlags((prev) =>
        prev.map((f) =>
          f.flagId === flag.flagId ? { ...f, status: nextStatus, adminNotes: notes } : f
        )
      );
    } finally {
      setSavingId(null);
    }
  };

  const filtered = flags.filter((f) => {
    if (subjectFilter !== 'All' && f.subject !== subjectFilter) return false;
    if (reasonFilter !== 'All' && f.reason !== reasonFilter) return false;
    if (statusFilter !== 'All' && f.status !== statusFilter) return false;
    return true;
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 grid sm:grid-cols-3 gap-3">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Subjects</option>
            {getAllSubjectNames().map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Flag Reasons</option>
            {FLAG_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Review Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Under Review">Under Review</option>
            <option value="Resolved">Resolved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 h-48 animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
            No flagged question reports match your current filters.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((flag) => {
              const q = questionsMap[flag.questionId];
              return (
                <div key={flag.flagId} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-slate-600">
                      <strong className="text-[#182B49]">{flag.reason}</strong> · {flag.subject} ·{' '}
                      <span className="font-mono">{flag.questionId}</span> · Reported by{' '}
                      <span className="font-medium">{flag.userEmail}</span>
                    </div>
                    <span className="font-semibold text-[#182B49]">{flag.status}</span>
                  </div>

                  {q && (
                    <div className="p-4 rounded-lg bg-[#F8F9FB] border border-slate-200 space-y-2 text-xs">
                      <p className="font-medium text-sm text-[#252A34]">{q.questionText}</p>
                      <div className="grid sm:grid-cols-2 gap-1.5 text-slate-700">
                        {(['A', 'B', 'C', 'D'] as const).map((l, idx) => (
                          <div key={l} className={l === q.correctAnswer ? 'font-semibold text-emerald-800' : ''}>
                            {l}. {q.choices[idx]}
                          </div>
                        ))}
                      </div>
                      <p className="text-slate-600 pt-1">
                        <strong>Rationale:</strong> {q.rationale}
                      </p>
                    </div>
                  )}

                  {flag.comment && (
                    <p className="text-xs text-slate-700">
                      <strong>User Comment:</strong> {flag.comment}
                    </p>
                  )}

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-600">
                      Internal Administrator Notes
                    </label>
                    <textarea
                      rows={2}
                      value={notesDraft[flag.flagId] ?? ''}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [flag.flagId]: e.target.value }))
                      }
                      placeholder="Add resolution notes for record-keeping and examinee transparency..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(['Under Review', 'Resolved', 'Rejected'] as FlagStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={savingId === flag.flagId}
                        onClick={() => void handleUpdate(flag, st)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                          flag.status === st
                            ? 'bg-[#182B49] text-white border-[#182B49]'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Mark {st}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
