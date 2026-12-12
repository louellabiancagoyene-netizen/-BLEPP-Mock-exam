import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Database } from 'lucide-react';
import {
  fetchAllFlagsAdmin,
  fetchAllMockExamsAdmin,
  fetchAllQuestionsAdmin,
  fetchAllUsersAdmin,
  seedSampleBankAdmin,
} from '../../services/firestoreService';
import { AdminLayout } from './AdminLayout';

export function AdminOverviewPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalQuestions: 0,
    activeQuestions: 0,
    totalExams: 0,
    totalFlags: 0,
    pendingFlags: 0,
    resolvedFlags: 0,
  });
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [users, questions, exams, flags] = await Promise.all([
        fetchAllUsersAdmin(),
        fetchAllQuestionsAdmin(),
        fetchAllMockExamsAdmin(),
        fetchAllFlagsAdmin(),
      ]);
      setStats({
        totalUsers: users.length,
        activeUsers: users.filter((u) => u.accountStatus === 'active').length,
        totalQuestions: questions.length,
        activeQuestions: questions.filter((q) => q.isActive).length,
        totalExams: exams.length,
        totalFlags: flags.length,
        pendingFlags: flags.filter((f) => f.status === 'Pending' || f.status === 'Under Review').length,
        resolvedFlags: flags.filter((f) => f.status === 'Resolved').length,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMessage('');
    try {
      const res = await seedSampleBankAdmin();
      setSeedMessage(
        `Seeded ${res.questionsSeeded} sample BLEPP questions and ${res.examsSeeded} mock examinations into Firestore.`
      );
      await loadAll();
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Unable to seed sample data.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#182B49]">
              Sample Question Bank & Mock Exam Seeder
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Initialize or restore the 280 RPm sample BLEPP questions (70 per subject) and 6 timed mock examinations (1 min per question) in Cloud Firestore.
            </p>
            {seedMessage && (
              <p className="mt-2 text-xs font-medium text-emerald-800">{seedMessage}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] shrink-0 cursor-pointer"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Seeding Firestore...' : 'Publish Sample Question Bank'}
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 h-28 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Link to="/admin/users" className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#557A95]">
              <p className="text-xs text-slate-500">Registered Users</p>
              <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
                {stats.totalUsers}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.activeUsers} active accounts
              </p>
            </Link>

            <Link to="/admin/questions" className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#557A95]">
              <p className="text-xs text-slate-500">Question Bank</p>
              <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
                {stats.totalQuestions}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.activeQuestions} active items
              </p>
            </Link>

            <Link to="/admin/mock-exams" className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#557A95]">
              <p className="text-xs text-slate-500">Mock Examinations</p>
              <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
                {stats.totalExams}
              </p>
              <p className="mt-1 text-xs text-slate-500">Configured exam sets</p>
            </Link>

            <Link to="/admin/flags" className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#557A95]">
              <p className="text-xs text-slate-500">Flagged Questions</p>
              <p className="mt-1 text-2xl font-bold text-[#182B49] font-mono tabular-nums">
                {stats.totalFlags}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.pendingFlags} open · {stats.resolvedFlags} resolved
              </p>
            </Link>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
