import React, { useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { fetchActiveQuestions, fetchUserFlags } from '../services/firestoreService';
import { FlagReport, FlagStatus, Question } from '../types/blepp';

function formatTimestamp(val: unknown): string {
  if (!val) return 'Just now';
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate().toLocaleString();
  }
  if (val instanceof Date) return val.toLocaleString();
  return '—';
}

function statusStyle(status: FlagStatus): string {
  switch (status) {
    case 'Resolved':
      return 'text-emerald-800 bg-emerald-50 border-emerald-200';
    case 'Under Review':
      return 'text-amber-900 bg-amber-50 border-amber-200';
    case 'Rejected':
      return 'text-red-800 bg-red-50 border-red-200';
    default:
      return 'text-slate-700 bg-slate-100 border-slate-200';
  }
}

export function FlaggedQuestionsPage() {
  const { firebaseUser } = useAuth();
  const [flags, setFlags] = useState<FlagReport[]>([]);
  const [questionsMap, setQuestionsMap] = useState<Record<string, Question>>({});
  const [statusFilter, setStatusFilter] = useState<FlagStatus | 'All'>('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!firebaseUser) return;
      setLoading(true);
      try {
        const [flagList, qRes] = await Promise.all([
          fetchUserFlags(firebaseUser.uid),
          fetchActiveQuestions(),
        ]);
        if (!active) return;
        setFlags(flagList);
        const map: Record<string, Question> = {};
        qRes.questions.forEach((q) => {
          map[q.questionId] = q;
        });
        setQuestionsMap(map);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const filtered = flags.filter((f) => statusFilter === 'All' || f.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#182B49]">Flagged Questions</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track the review status of question issues you have reported.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as FlagStatus | 'All')}
          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white self-start"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Under Review">Under Review</option>
          <option value="Resolved">Resolved</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 h-28 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Flag className="w-7 h-7 text-slate-400 mx-auto" />
          <h2 className="mt-3 text-base font-semibold text-[#182B49]">No Flag Reports Found</h2>
          <p className="mt-1 text-sm text-slate-600">
            If you spot an error or ambiguity in Study Mode, click Flag to submit a report for administrator review.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((flag) => {
            const q = questionsMap[flag.questionId];
            return (
              <div key={flag.flagId} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-500">
                    <span className="font-semibold text-[#182B49]">{flag.reason}</span>
                    <span className="mx-1.5">·</span>
                    <span>{flag.subject}</span>
                    <span className="mx-1.5">·</span>
                    <span className="font-mono">{flag.questionId}</span>
                    <span className="mx-1.5">·</span>
                    <span>{formatTimestamp(flag.createdAt)}</span>
                  </div>
                  <span
                    className={`px-2.5 py-1 text-xs font-medium border rounded-md ${statusStyle(
                      flag.status
                    )}`}
                  >
                    {flag.status}
                  </span>
                </div>

                {q && <p className="text-sm text-[#252A34]">{q.questionText}</p>}

                {flag.comment && (
                  <p className="text-xs text-slate-600 bg-[#F8F9FB] p-3 rounded-lg border border-slate-200">
                    <strong className="text-[#252A34]">Your comment:</strong> {flag.comment}
                  </p>
                )}

                {flag.adminNotes && (
                  <p className="text-xs text-[#182B49] bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <strong>Administrator note:</strong> {flag.adminNotes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
