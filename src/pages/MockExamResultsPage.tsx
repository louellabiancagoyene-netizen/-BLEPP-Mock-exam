import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, FileSearch, MinusCircle, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { fetchActiveQuestions, fetchUserExamAttempts } from '../services/firestoreService';
import { ExamResultSession, formatDurationMMSS, loadLastExamResult, saveLastExamResult } from '../utils/examSession';

export function MockExamResultsPage() {
  const { examId } = useParams();
  const [searchParams] = useSearchParams();
  const attemptId = searchParams.get('attemptId');
  const { isGuest, firebaseUser } = useAuth();
  const [result, setResult] = useState<ExamResultSession | null>(() => loadLastExamResult(examId));
  const [loading, setLoading] = useState(Boolean(attemptId));

  useEffect(() => {
    let active = true;
    async function loadFromHistory() {
      if (!attemptId || !firebaseUser) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [attempts, qRes] = await Promise.all([
          fetchUserExamAttempts(firebaseUser.uid),
          fetchActiveQuestions(),
        ]);
        const found = attempts.find((a) => a.attemptId === attemptId);
        if (!found || !active) return;

        const qMap = new Map(qRes.questions.map((q) => [q.questionId, q]));
        const ordered = Object.keys(found.answers)
          .map((id) => qMap.get(id))
          .filter((q): q is NonNullable<typeof q> => Boolean(q));

        const reconstructed: ExamResultSession = {
          attemptId: found.attemptId,
          examId: found.examId,
          examTitle: found.examTitle,
          track: found.track,
          questions: ordered,
          answers: found.answers,
          subjectBreakdown: found.subjectBreakdown,
          score: found.score,
          totalQuestions: found.totalQuestions,
          correctCount: found.correctCount,
          incorrectCount: found.incorrectCount,
          unansweredCount: found.unansweredCount,
          percentage: found.percentage,
          durationSeconds: found.durationSeconds,
          completedAtIso: new Date().toISOString(),
          savedToCloud: true,
        };
        saveLastExamResult(reconstructed);
        setResult(reconstructed);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadFromHistory();
    return () => {
      active = false;
    };
  }, [attemptId, firebaseUser]);

  const wrapperClass = isGuest ? 'max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6' : 'space-y-6';

  if (loading) {
    return (
      <div className={wrapperClass}>
        <div className="bg-white border border-slate-200 rounded-xl p-8 h-64 animate-pulse" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className={wrapperClass}>
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <h1 className="text-xl font-semibold text-[#182B49]">No Submitted Results Found</h1>
          <p className="mt-2 text-sm text-slate-600">
            Post-examination results and answer reviews are unlocked only after submitting an examination.
          </p>
          <Link
            to="/mock-exams"
            className="mt-4 inline-block px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg"
          >
            Go to Mock Examinations
          </Link>
        </div>
      </div>
    );
  }

  const passedSimulated =
    result.percentage >= 75 &&
    Object.values(result.subjectBreakdown).every((b) => b.percentage >= 60);

  return (
    <div className={wrapperClass}>
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500">
              {result.track} Examination Results · Completed
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#182B49]">{result.examTitle}</h1>
          </div>

          <Link
            to={`/mock-exams/${result.examId}/review`}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#182B49] text-white text-sm font-medium rounded-lg hover:bg-[#223B63] whitespace-nowrap self-start sm:self-center"
          >
            <FileSearch className="w-4 h-4" />
            {isGuest ? 'Review Answer Key' : 'Review Answers & Rationales'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="p-4 rounded-xl bg-[#F8F9FB] border border-slate-200">
            <p className="text-xs text-slate-500">Percentage Score</p>
            <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
              {result.percentage.toFixed(1)}%
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F8F9FB] border border-slate-200">
            <p className="text-xs text-slate-500">Total Score</p>
            <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
              {result.score} / {result.totalQuestions}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-xs text-emerald-800 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Correct
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-900 font-mono tabular-nums">
              {result.correctCount}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-red-50/70 border border-red-200">
            <p className="text-xs text-red-800 flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5" />
              Incorrect
            </p>
            <p className="mt-1 text-2xl font-bold text-red-900 font-mono tabular-nums">
              {result.incorrectCount}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F8F9FB] border border-slate-200 col-span-2 lg:col-span-1">
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Time Consumed
            </p>
            <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
              {formatDurationMMSS(result.durationSeconds)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 bg-[#F8F9FB] p-4 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2">
            <MinusCircle className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              Unanswered items: <strong className="font-mono tabular-nums">{result.unansweredCount}</strong>
              {' · '}
              Simulated PRC benchmark (75% avg, no subject &lt; 60%):{' '}
              <strong className={passedSimulated ? 'text-emerald-800' : 'text-amber-800'}>
                {passedSimulated ? 'Met on this set' : 'Needs further review'}
              </strong>
            </span>
          </div>
          <span>
            {result.savedToCloud ? 'Saved to Examination History' : result.saveNotice || 'Guest session only'}
          </span>
        </div>

        {/* Subject Breakdown */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-[#182B49]">Subject-Specific Performance</h2>
          <div className="space-y-3">
            {Object.entries(result.subjectBreakdown).map(([subject, stats]) => (
              <div key={subject} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#252A34]">{subject}</span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {stats.correct}/{stats.total} correct ({stats.percentage.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      stats.percentage >= 75
                        ? 'bg-emerald-600'
                        : stats.percentage >= 60
                        ? 'bg-[#557A95]'
                        : 'bg-red-600'
                    }`}
                    style={{ width: `${Math.min(100, stats.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-500 pt-4 border-t border-slate-200">
          Note: Mock examination scores are self-assessment tools for practice only and are not official PRC passing results or guaranteed indicators of actual board examination performance.
        </p>

        {isGuest && (
          <div className="p-4 rounded-xl bg-[#F8F9FB] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-700">
              Detailed question rationales, choice explanations, score trends, bookmarks, and personal notes are reserved for registered accounts.
            </p>
            <Link
              to="/register"
              className="px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] whitespace-nowrap self-start sm:self-center"
            >
              Create Free Account
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
