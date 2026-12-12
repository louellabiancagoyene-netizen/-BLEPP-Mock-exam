import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, FileCheck2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BLEPP_PROVISIONAL_NOTICE } from '../data/bleppCurriculum';
import { fetchActiveMockExams } from '../services/firestoreService';
import { MockExam } from '../types/blepp';
import { clearInProgressExamState } from '../utils/examSession';

export function MockExamSetupPage() {
  const { examId } = useParams();
  const { isGuest } = useAuth();
  const navigate = useNavigate();
  const [exam, setExam] = useState<MockExam | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetchActiveMockExams();
        const found = res.exams.find((e) => e.examId === examId) || null;
        if (active) setExam(found);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [examId]);

  const handleStart = () => {
    if (!exam) return;
    clearInProgressExamState(exam.examId);
    navigate(`/mock-exams/${exam.examId}/take`);
  };

  const wrapperClass = isGuest ? 'max-w-4xl mx-auto px-4 sm:px-6 py-10' : 'max-w-4xl mx-auto';

  if (loading) {
    return (
      <div className={wrapperClass}>
        <div className="bg-white border border-slate-200 rounded-xl p-8 h-64 animate-pulse" />
      </div>
    );
  }

  if (!exam) {
    return (
      <div className={wrapperClass}>
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <h1 className="text-xl font-semibold text-[#182B49]">Mock Examination Not Found</h1>
          <Link to="/mock-exams" className="mt-4 inline-block text-sm text-[#557A95] hover:underline">
            Back to Mock Examinations
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`${wrapperClass} space-y-6`}>
      <Link
        to="/mock-exams"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#557A95] hover:text-[#182B49]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Mock Exams
      </Link>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs text-slate-500">
            {exam.track} Licensure Examination Simulation
            {exam.isDemoFallback ? ' · Demonstration Sample Set' : ''}
          </p>
          <h1 className="mt-1.5 text-2xl font-bold text-[#182B49]">{exam.title}</h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">{exam.description}</p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
          <div className="p-4 rounded-lg bg-[#F8F9FB] border border-slate-200">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5" />
              Total Questions
            </p>
            <p className="mt-1 text-xl font-bold text-[#182B49] font-mono tabular-nums">
              {exam.totalQuestions}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#F8F9FB] border border-slate-200">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Time Limit (1 min / question)
            </p>
            <p className="mt-1 text-xl font-bold text-[#182B49] font-mono tabular-nums">
              {exam.totalQuestions} min
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#F8F9FB] border border-slate-200">
            <p className="text-xs text-slate-500">Subjects Covered</p>
            <p className="mt-1 text-xl font-bold text-[#182B49] font-mono tabular-nums">
              {exam.subjects.length}
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <h2 className="text-sm font-semibold text-[#182B49]">Subjects Included</h2>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
            {exam.subjects.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 pt-2">
          <h2 className="text-sm font-semibold text-[#182B49]">Examination Instructions</h2>
          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
            {exam.instructions}
          </p>
          <p className="text-xs text-slate-500 pt-2">
            {BLEPP_PROVISIONAL_NOTICE.body}
          </p>
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500">
            {isGuest
              ? 'Guest session: scores and correct answers only (rationales require a free registered account).'
              : 'Registered account: results will be saved to your Examination History.'}
          </span>
          <button
            type="button"
            onClick={handleStart}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#182B49] text-white text-sm font-medium rounded-lg hover:bg-[#223B63] transition-colors cursor-pointer whitespace-nowrap"
          >
            Start Examination
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
