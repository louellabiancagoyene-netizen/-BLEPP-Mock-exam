import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ClipboardCheck,
  Database,
  Flag,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getSubjectsByTrack } from '../data/bleppCurriculum';
import {
  fetchActiveQuestions,
  fetchUserBookmarks,
  fetchUserExamAttempts,
  fetchUserFlags,
  fetchUserStudyProgress,
  seedSampleBankAdmin,
} from '../services/firestoreService';
import {
  Bookmark as BookmarkType,
  ExamAttempt,
  FlagReport,
  Question,
  StudyProgress,
} from '../types/blepp';

function formatDate(val: unknown): string {
  if (!val) return 'Recent';
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate().toLocaleDateString();
  }
  if (val instanceof Date) return val.toLocaleDateString();
  return 'Recent';
}

export function DashboardPage() {
  const { firebaseUser, profile, isAdmin } = useAuth();
  const [progress, setProgress] = useState<StudyProgress[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkType[]>([]);
  const [flags, setFlags] = useState<FlagReport[]>([]);
  const [questionsMap, setQuestionsMap] = useState<Record<string, Question>>({});
  const [fromFirestore, setFromFirestore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const loadDashboard = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [prog, att, bms, flgs, qRes] = await Promise.all([
        fetchUserStudyProgress(firebaseUser.uid),
        fetchUserExamAttempts(firebaseUser.uid),
        fetchUserBookmarks(firebaseUser.uid),
        fetchUserFlags(firebaseUser.uid),
        fetchActiveQuestions(),
      ]);
      setProgress(prog);
      setAttempts(att);
      setBookmarks(bms);
      setFlags(flgs);
      setFromFirestore(qRes.fromFirestore);
      const qMap: Record<string, Question> = {};
      qRes.questions.forEach((q) => {
        qMap[q.questionId] = q;
      });
      setQuestionsMap(qMap);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser?.uid]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedSampleBankAdmin();
      await loadDashboard();
    } finally {
      setSeeding(false);
    }
  };

  const track = 'RPm' as const;
  const trackSubjects = getSubjectsByTrack(track);

  const totalStudyAnswered = progress.length;
  const totalStudyCorrect = progress.filter((p) => p.isCorrect).length;
  const totalStudyIncorrect = totalStudyAnswered - totalStudyCorrect;

  const totalMockAnswered = attempts.reduce((acc, a) => acc + a.correctCount + a.incorrectCount, 0);
  const totalMockCorrect = attempts.reduce((acc, a) => acc + a.correctCount, 0);
  const totalMockIncorrect = attempts.reduce((acc, a) => acc + a.incorrectCount, 0);

  const totalAnswered = totalStudyAnswered + totalMockAnswered;
  const totalCorrect = totalStudyCorrect + totalMockCorrect;
  const totalIncorrect = totalStudyIncorrect + totalMockIncorrect;
  const overallAccuracy =
    totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 1000) / 10 : 0;

  const subjectStats = trackSubjects.map((s) => {
    const studyItems = progress.filter((p) => p.subject === s.name);
    const sCorrect = studyItems.filter((p) => p.isCorrect).length;
    const sIncorrect = studyItems.length - sCorrect;

    let mTotal = 0;
    let mCorrect = 0;
    let mIncorrect = 0;
    attempts.forEach((a) => {
      const b = a.subjectBreakdown?.[s.name];
      if (b) {
        mTotal += b.correct + b.incorrect;
        mCorrect += b.correct;
        mIncorrect += b.incorrect;
      }
    });

    const answered = studyItems.length + mTotal;
    const correct = sCorrect + mCorrect;
    const incorrect = sIncorrect + mIncorrect;
    const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;

    return {
      ...s,
      answered,
      correct,
      incorrect,
      accuracy,
      needsFocus: answered > 0 && accuracy < 75,
    };
  });

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#557A95]">
            BLEPP 2027 Preparation · Registered Psychometrician (RPm)
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#182B49]">
            Welcome back, {profile?.username || firebaseUser?.displayName || 'Examinee'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {totalAnswered === 0
              ? 'Start with untimed Study Mode or take a diagnostic Mock Exam to establish your baseline.'
              : `You have answered ${totalAnswered} items across Study Mode and Mock Exams with ${overallAccuracy.toFixed(1)}% overall accuracy.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/study"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] whitespace-nowrap"
          >
            <GraduationCap className="w-4 h-4" />
            Study Mode
          </Link>
          <Link
            to="/mock-exams"
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-300 text-[#182B49] text-xs font-medium rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <ClipboardCheck className="w-4 h-4" />
            Take Mock Exam
          </Link>
        </div>
      </div>

      {isAdmin && !fromFirestore && !loading && (
        <div className="bg-white border border-amber-300 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-amber-950">
            <p className="font-semibold">Administrator Setup: Cloud Question Bank is Empty</p>
            <p className="mt-0.5 text-amber-800">
              Publish the 280 RPm sample BLEPP questions (70 per subject) and 6 timed mock examinations (1 min per question) to Firestore so learners can save study progress, bookmarks, notes, and attempts.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] shrink-0 cursor-pointer"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Publishing...' : 'Publish Sample Bank'}
          </button>
        </div>
      )}

      {/* Progress Overview KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Questions Answered</p>
          <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
            {totalAnswered}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {totalCorrect} correct · {totalIncorrect} incorrect
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Overall Accuracy</p>
          <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
            {overallAccuracy.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Target PRC benchmark: 75.0%</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Completed Mock Exams</p>
          <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
            {attempts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {progress.length} unique study items
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Saved Bookmarks & Flags</p>
          <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
            {bookmarks.length} / {flags.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Bookmarks / Submitted flags</p>
        </div>
      </div>

      {/* Subject Performance + Continue Studying */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#182B49]">
              Subject Performance ({track})
            </h2>
            <Link to="/progress" className="text-xs font-medium text-[#557A95] hover:text-[#182B49]">
              Full Analytics
            </Link>
          </div>

          <div className="space-y-4">
            {subjectStats.map((s) => (
              <div key={s.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#252A34]">
                    {s.name}{' '}
                    <span className="text-slate-400 font-mono tabular-nums">
                      ({s.weightPercent}%)
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {s.correct}✓ / {s.incorrect}✗ ({s.accuracy}%)
                    {s.needsFocus ? ' · Needs review' : ''}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      s.answered === 0
                        ? 'bg-slate-300'
                        : s.accuracy >= 75
                        ? 'bg-emerald-600'
                        : s.accuracy >= 60
                        ? 'bg-[#557A95]'
                        : 'bg-red-600'
                    }`}
                    style={{ width: `${s.answered === 0 ? 0 : s.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Continue Studying Shortcuts */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#182B49]">Continue Studying</h2>

          <div className="space-y-2.5">
            <Link
              to={`/study?subject=${encodeURIComponent(trackSubjects[0]?.name || 'All')}`}
              className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:bg-[#F8F9FB] transition-colors"
            >
              <div className="flex items-center gap-3">
                <BookOpen className="w-4 h-4 text-[#182B49]" />
                <div>
                  <p className="text-sm font-medium text-[#252A34]">
                    Review {trackSubjects[0]?.name}
                  </p>
                  <p className="text-xs text-slate-500">Highest-weighted TOS subject</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>

            <Link
              to="/study?status=Incorrect"
              className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:bg-[#F8F9FB] transition-colors"
            >
              <div className="flex items-center gap-3">
                <Flag className="w-4 h-4 text-red-700" />
                <div>
                  <p className="text-sm font-medium text-[#252A34]">
                    Retry Missed Questions
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {totalStudyIncorrect} study items need reinforcement
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>

            <Link
              to="/bookmarks"
              className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:bg-[#F8F9FB] transition-colors"
            >
              <div className="flex items-center gap-3">
                <Bookmark className="w-4 h-4 text-[#557A95]" />
                <div>
                  <p className="text-sm font-medium text-[#252A34]">
                    Review Bookmarked Items
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {bookmarks.length} saved questions
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#182B49]">Recent Mock Exams</h2>
            <Link to="/history" className="text-xs font-medium text-[#557A95] hover:text-[#182B49]">
              View All
            </Link>
          </div>
          {attempts.length === 0 ? (
            <p className="text-xs text-slate-500">No mock examinations completed yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {attempts.slice(0, 4).map((a) => (
                <Link
                  key={a.attemptId}
                  to={`/mock-exams/${a.examId}/results?attemptId=${a.attemptId}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 rounded px-1"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#252A34] truncate">{a.examTitle}</p>
                    <p className="text-xs text-slate-500">{formatDate(a.completedAt)}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#182B49] tabular-nums shrink-0">
                    {a.percentage.toFixed(1)}%
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#182B49]">Recently Studied & Bookmarked</h2>
            <Link to="/study" className="text-xs font-medium text-[#557A95] hover:text-[#182B49]">
              Study Now
            </Link>
          </div>
          {progress.length === 0 && bookmarks.length === 0 ? (
            <p className="text-xs text-slate-500">No recent study sessions recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {progress.slice(0, 4).map((p) => (
                <div key={p.progressId} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#252A34] truncate">
                      {questionsMap[p.questionId]?.questionText || p.topic}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {p.subject} · {formatDate(p.lastStudiedAt)}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      p.isCorrect ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {p.isCorrect ? 'Correct' : 'Incorrect'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
