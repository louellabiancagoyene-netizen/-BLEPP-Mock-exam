import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserExamAttempts } from '../services/firestoreService';
import { ExamAttempt } from '../types/blepp';
import { formatDurationMMSS } from '../utils/examSession';

function formatDateTime(val: unknown): string {
  if (!val) return '—';
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate().toLocaleString();
  }
  if (val instanceof Date) return val.toLocaleString();
  return '—';
}

export function ExamHistoryPage() {
  const { firebaseUser } = useAuth();
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!firebaseUser) return;
      setLoading(true);
      try {
        const list = await fetchUserExamAttempts(firebaseUser.uid);
        if (active) setAttempts(list);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#182B49]">Examination History</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review past mock examination scores, subject breakdowns, and detailed answer rationales.
          </p>
        </div>
        <Link
          to="/mock-exams"
          className="px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] self-start whitespace-nowrap"
        >
          New Mock Exam
        </Link>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 h-48 animate-pulse" />
      ) : attempts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Clock className="w-7 h-7 text-slate-400 mx-auto" />
          <h2 className="mt-3 text-base font-semibold text-[#182B49]">No Examination Records Yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Completed mock examinations will automatically appear here once submitted.
          </p>
          <Link
            to="/mock-exams"
            className="mt-4 inline-block px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg"
          >
            Start a Mock Exam
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8F9FB] text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Examination</th>
                  <th className="py-3.5 px-4">Date Completed</th>
                  <th className="py-3.5 px-4 text-right">Duration</th>
                  <th className="py-3.5 px-4 text-right">Correct / Total</th>
                  <th className="py-3.5 px-4 text-right">Score</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attempts.map((a) => (
                  <tr key={a.attemptId} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#182B49]">{a.examTitle}</p>
                      <p className="text-xs text-slate-500">
                        {a.track} · {a.incorrectCount} incorrect · {a.unansweredCount} unanswered
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {formatDateTime(a.completedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-600">
                      {formatDurationMMSS(a.durationSeconds)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-[#252A34]">
                      {a.correctCount} / {a.totalQuestions}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#182B49]">
                      {a.percentage.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/mock-exams/${a.examId}/results?attemptId=${a.attemptId}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#557A95] hover:text-[#182B49] whitespace-nowrap"
                      >
                        Open
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
