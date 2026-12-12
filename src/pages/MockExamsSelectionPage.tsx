import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, FileCheck2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BLEPP_PROVISIONAL_NOTICE } from '../data/bleppCurriculum';
import { fetchActiveMockExams } from '../services/firestoreService';
import { MockExam } from '../types/blepp';

export function MockExamsSelectionPage() {
  const { isGuest } = useAuth();
  const [exams, setExams] = useState<MockExam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetchActiveMockExams();
        if (active) setExams(res.exams);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = exams;

  return (
    <div className={isGuest ? 'max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6' : 'space-y-6'}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#182B49]">BLEPP 2027 RPm Mock Examinations</h1>
          <p className="mt-1 text-sm text-slate-600">
            {isGuest
              ? 'Simulate timed Psychometrician (RPm) licensure examination conditions at 1 minute per question, with immediate scores, subject breakdowns, and correct answers.'
              : 'Simulate timed Psychometrician (RPm) licensure examination conditions at 1 minute per question, with post-submission rationales and subject breakdowns.'}
          </p>
        </div>
        <div className="text-xs font-mono font-medium text-[#182B49] bg-white border border-slate-200 rounded-lg px-3.5 py-2 self-start shrink-0">
          Timed: 1 Min / Question
        </div>
      </div>

      {isGuest && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-slate-700">
            <p className="font-semibold text-[#182B49]">Practicing in Guest Mode</p>
            <p className="text-xs text-slate-600 mt-0.5">
              You can take any mock examination below and view your score and correct answers immediately after submitting. Create a free account to unlock detailed answer rationales, untimed Study Mode, bookmarks, private notes, and saved exam history.
            </p>
          </div>
          <Link
            to="/register"
            className="px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] shrink-0 whitespace-nowrap self-start sm:self-center"
          >
            Register Free
          </Link>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-600">
        {BLEPP_PROVISIONAL_NOTICE.passingRule} · Independent practice examinations aligned provisionally with PRC Board Resolution No. 02 (s. 2023).
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 h-48 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm text-slate-600">No active mock examinations found for this filter.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((exam) => (
            <div
              key={exam.examId}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {exam.track} Mock Exam
                    {exam.isDemoFallback ? ' · Demonstration Sample Set' : ''}
                  </span>
                  <span className="font-mono tabular-nums">
                    {exam.totalQuestions} items · {exam.totalQuestions} min (1 min/Q)
                  </span>
                </div>

                <h2 className="mt-2 text-lg font-semibold text-[#182B49]">{exam.title}</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{exam.description}</p>

                <p className="mt-4 text-xs text-slate-500">
                  Subjects: <span className="text-[#252A34]">{exam.subjects.join(', ')}</span>
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-4 text-xs text-slate-500 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <FileCheck2 className="w-3.5 h-3.5" />
                    {exam.totalQuestions} Qs
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {exam.totalQuestions} mins (1 min/item)
                  </span>
                </div>

                <Link
                  to={`/mock-exams/${exam.examId}/setup`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] transition-colors whitespace-nowrap"
                >
                  Select Exam
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
