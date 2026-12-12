import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getSubjectsByTrack } from '../data/bleppCurriculum';
import { fetchUserExamAttempts, fetchUserStudyProgress } from '../services/firestoreService';
import { ExamAttempt, StudyProgress } from '../types/blepp';

export function PerformanceAnalyticsPage() {
  const { firebaseUser } = useAuth();
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [progress, setProgress] = useState<StudyProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!firebaseUser) return;
      setLoading(true);
      try {
        const [att, prog] = await Promise.all([
          fetchUserExamAttempts(firebaseUser.uid),
          fetchUserStudyProgress(firebaseUser.uid),
        ]);
        if (active) {
          setAttempts(att);
          setProgress(prog);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const track = 'RPm' as const;
  const subjects = getSubjectsByTrack(track);

  const chronological = [...attempts].reverse();

  const subjectAnalytics = subjects.map((s) => {
    const studyItems = progress.filter((p) => p.subject === s.name);
    const studyCorrect = studyItems.filter((p) => p.isCorrect).length;
    let mockTotal = 0;
    let mockCorrect = 0;
    attempts.forEach((a) => {
      const b = a.subjectBreakdown?.[s.name];
      if (b) {
        mockTotal += b.total;
        mockCorrect += b.correct;
      }
    });
    const combinedTotal = studyItems.length + mockTotal;
    const combinedCorrect = studyCorrect + mockCorrect;
    const combinedPct = combinedTotal > 0 ? Math.round((combinedCorrect / combinedTotal) * 100) : 0;

    return {
      name: s.name,
      weightPercent: s.weightPercent,
      studyCount: studyItems.length,
      studyPct: studyItems.length > 0 ? Math.round((studyCorrect / studyItems.length) * 100) : 0,
      mockCount: mockTotal,
      mockPct: mockTotal > 0 ? Math.round((mockCorrect / mockTotal) * 100) : 0,
      combinedTotal,
      combinedPct,
    };
  });

  const strengths = subjectAnalytics.filter((s) => s.combinedTotal > 0 && s.combinedPct >= 75);
  const weaknesses = subjectAnalytics.filter((s) => s.combinedTotal > 0 && s.combinedPct < 75);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#182B49]">Performance Analytics</h1>
        <p className="mt-1 text-sm text-slate-600">
          Identify subject strengths, areas requiring targeted study, and mock examination trends.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 h-64 animate-pulse" />
      ) : (
        <>
          {/* Improvement Trend Across Mock Exams */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#182B49]">
                Mock Examination Score Trend
              </h2>
              <span className="text-xs text-slate-500">
                75% provisional benchmark line shown for self-assessment
              </span>
            </div>

            {chronological.length === 0 ? (
              <p className="text-sm text-slate-500 py-6">
                Complete at least one mock examination to plot your score trajectory.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="relative h-48 border border-slate-200 rounded-lg bg-[#F8F9FB] p-4 flex items-end gap-3 overflow-x-auto">
                  {/* 75% Reference Line */}
                  <div
                    className="absolute left-0 right-0 border-t border-dashed border-[#557A95] pointer-events-none"
                    style={{ bottom: '75%' }}
                  >
                    <span className="text-[10px] font-mono text-[#557A95] bg-[#F8F9FB] px-1 ml-2">
                      75%
                    </span>
                  </div>

                  {chronological.map((a, idx) => (
                    <div
                      key={a.attemptId}
                      className="flex-1 min-w-[56px] max-w-[96px] flex flex-col items-center justify-end h-full gap-1.5"
                    >
                      <span className="text-[11px] font-mono font-semibold text-[#182B49] tabular-nums">
                        {a.percentage.toFixed(0)}%
                      </span>
                      <div className="w-full bg-slate-200/70 rounded-t-md h-32 flex items-end overflow-hidden">
                        <div
                          className={`w-full rounded-t-md transition-all ${
                            a.percentage >= 75 ? 'bg-emerald-600' : 'bg-[#182B49]'
                          }`}
                          style={{ height: `${Math.max(4, a.percentage)}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                        #{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Subject Mastery Breakdown */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#182B49]">
              Subject Mastery ({track} Curriculum)
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-4">Subject</th>
                    <th className="py-2.5 px-3 text-right">TOS Weight</th>
                    <th className="py-2.5 px-3 text-right">Study Accuracy</th>
                    <th className="py-2.5 px-3 text-right">Mock Accuracy</th>
                    <th className="py-2.5 pl-3 text-right">Combined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {subjectAnalytics.map((s) => (
                    <tr key={s.name}>
                      <td className="py-3 pr-4 font-medium text-[#252A34]">{s.name}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                        {s.weightPercent}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                        {s.studyCount > 0 ? `${s.studyPct}% (${s.studyCount})` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                        {s.mockCount > 0 ? `${s.mockPct}% (${s.mockCount})` : '—'}
                      </td>
                      <td className="py-3 pl-3 text-right font-mono font-semibold tabular-nums text-[#182B49]">
                        {s.combinedTotal > 0 ? `${s.combinedPct}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-emerald-900">Strongest Subjects (≥ 75%)</h3>
              {strengths.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  Keep practicing to build subjects above the 75% benchmark.
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm">
                  {strengths.map((s) => (
                    <li key={s.name} className="flex items-center justify-between">
                      <span className="text-[#252A34]">{s.name}</span>
                      <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                        {s.combinedPct}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-amber-900">Subjects Requiring Improvement (&lt; 75%)</h3>
              {weaknesses.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  No subjects currently below 75% among your answered items.
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm">
                  {weaknesses.map((s) => (
                    <li key={s.name} className="flex items-center justify-between">
                      <span className="text-[#252A34]">{s.name}</span>
                      <span className="font-mono font-semibold text-red-700 tabular-nums">
                        {s.combinedPct}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Disclaimer: Mock exam and study analytics are independent self-assessment indicators and do not represent official PRC passing predictions or guarantees of actual BLEPP board performance.
          </p>
        </>
      )}
    </div>
  );
}
