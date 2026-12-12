import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, ClipboardCheck, LineChart, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BLEPP_PROVISIONAL_NOTICE, getSubjectsByTrack } from '../data/bleppCurriculum';

export function LandingPage() {
  const { isGuest, authReady } = useAuth();

  if (authReady && !isGuest) {
    return <Navigate to="/dashboard" replace />;
  }

  const rpmSubjects = getSubjectsByTrack('RPm');

  return (
    <div className="bg-[#F8F9FB]">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#557A95] tracking-wide">
              Philippine Psychometrician (RPm) Licensure Preparation · Provisional 2027 Alignment
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold text-[#182B49] leading-tight text-balance">
              Structured Review & Timed Mock Exams for BLEPP 2027
            </h1>
            <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-2xl">
              A free, research-grounded review workspace built for aspiring Registered Psychometricians (RPm) in the Philippines. Master 280 original practice questions (70 per board subject) untimed with full rationales, or simulate timed board pacing at 1 minute per question.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#182B49] text-white text-sm font-medium rounded-lg hover:bg-[#223B63] transition-colors whitespace-nowrap"
              >
                Create Free Account
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/mock-exams"
                className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 text-[#182B49] text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Try Guest Mock Exam
              </Link>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600">
              <div>
                <p className="font-semibold text-[#182B49]">Guest Access</p>
                <p className="mt-0.5">Instant timed Mock Exam mode with post-submission scores and answer keys.</p>
              </div>
              <div>
                <p className="font-semibold text-[#182B49]">Registered Learners</p>
                <p className="mt-0.5">Untimed Study Mode, bookmarks, private notes, and analytics.</p>
              </div>
              <div>
                <p className="font-semibold text-[#182B49]">100% Free Access</p>
                <p className="mt-0.5">Zero paywalls or subscriptions for examinees.</p>
              </div>
            </div>
          </div>

          {/* Right Editorial Blueprint Summary Card */}
          <div className="lg:col-span-5 bg-[#F8F9FB] border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#557A95]">Provisional TOS Snapshot</p>
              <h2 className="mt-1 text-lg font-semibold text-[#182B49]">
                PRC Board Resolution No. 02 (s. 2023)
              </h2>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                {BLEPP_PROVISIONAL_NOTICE.passingRule}
              </p>

              <div className="mt-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#252A34] mb-3">
                    Registered Psychometrician (RPm) Official Subjects
                  </p>
                  <div className="space-y-2.5">
                    {rpmSubjects.map((s) => (
                      <div key={s.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-200/70 last:border-b-0">
                        <span className="text-slate-700 font-medium">{s.name}</span>
                        <span className="font-mono tabular-nums font-semibold text-[#182B49]">
                          {s.weightPercent}% · 70 items
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">Question Bank</p>
                    <p className="font-mono tabular-nums font-semibold text-[#182B49]">280 RPm Items</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Mock Exam Pacing</p>
                    <p className="font-mono tabular-nums font-semibold text-[#182B49]">1 Min / Question</p>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-6 pt-4 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
              {BLEPP_PROVISIONAL_NOTICE.body}
            </p>
          </div>
        </div>
      </section>

      {/* Core Platform Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold text-[#182B49]">
            Built Around Deliberate Board Preparation
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Separate active learning from timed examination simulation so you can build conceptual mastery first and test pacing under realistic conditions.
          </p>
        </div>

        <div className="mt-8 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <BookOpen className="w-5 h-5 text-[#182B49]" />
            <h3 className="mt-4 text-base font-semibold text-[#182B49]">Untimed Study Mode</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Filter by subject, topic, difficulty, or missed items. Read choice-by-choice rationales and textbook citations after submitting each item.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <ClipboardCheck className="w-5 h-5 text-[#182B49]" />
            <h3 className="mt-4 text-base font-semibold text-[#182B49]">Timed Mock Exams</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Countdown timer, question navigator, mark-for-review markers, automatic submission at zero, and post-exam subject breakdowns.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <LineChart className="w-5 h-5 text-[#182B49]" />
            <h3 className="mt-4 text-base font-semibold text-[#182B49]">Progress & Analytics</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Track subject accuracy, review previously missed items, and compare mock exam trends across study sessions.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <ShieldCheck className="w-5 h-5 text-[#182B49]" />
            <h3 className="mt-4 text-base font-semibold text-[#182B49]">Notes, Bookmarks & Flags</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Save private study notes per question, bookmark high-yield items, and flag ambiguous items for administrator review.
            </p>
          </div>
        </div>
      </section>

      {/* Guest vs Registered Comparison */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 grid md:grid-cols-2 gap-8 items-start">
          <div>
            <h2 className="text-xl font-bold text-[#182B49]">Guest Mock Exam Access</h2>
            <p className="mt-2 text-sm text-slate-600">
              Start a timed mock examination immediately without creating an account. Ideal for quick diagnostic practice.
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#557A95] shrink-0" />
                Select from RPm full, weighted, and 70-item subject mock exams (1 min/question)
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#557A95] shrink-0" />
                View immediate session scores and correct answers (rationales require a free account)
              </li>
            </ul>
            <Link
              to="/mock-exams"
              className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 border border-slate-300 rounded-lg text-sm font-medium text-[#182B49] hover:bg-slate-50"
            >
              Browse Mock Exams
            </Link>
          </div>

          <div className="pt-6 md:pt-0 md:border-l md:border-slate-200 md:pl-8">
            <h2 className="text-xl font-bold text-[#182B49]">Registered Examinee Account</h2>
            <p className="mt-2 text-sm text-slate-600">
              Sign up free with Google or email to unlock persistent cross-device study tools and performance tracking.
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                Untimed Study Mode, Full Answer Rationales, Subject Reviewers, Bookmarks & Personal Notes
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                Saved Examination History, Analytics & Question Flag Tracking
              </li>
            </ul>
            <Link
              to="/register"
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#182B49] text-white rounded-lg text-sm font-medium hover:bg-[#223B63]"
            >
              Register Free Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
