import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { getSubjectsByTrack } from '../../data/bleppCurriculum';
import {
  deleteMockExamAdmin,
  fetchAllMockExamsAdmin,
  fetchAllQuestionsAdmin,
  saveMockExamAdmin,
} from '../../services/firestoreService';
import { MockExam, Question } from '../../types/blepp';
import { AdminLayout } from './AdminLayout';

const EMPTY_EXAM: MockExam = {
  examId: '',
  title: '',
  description: '',
  track: 'RPm',
  subjects: ['Psychological Assessment'],
  questionIds: [],
  durationMinutes: 1,
  totalQuestions: 0,
  instructions: 'Select the best answer for each item (1 minute allocated per question). Exam auto-submits when the timer reaches 00:00.',
  isActive: true,
};

export function AdminMockExamsPage() {
  const [exams, setExams] = useState<MockExam[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [editing, setEditing] = useState<MockExam | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [eList, qList] = await Promise.all([
        fetchAllMockExamsAdmin(),
        fetchAllQuestionsAdmin(),
      ]);
      setExams(eList);
      setQuestions(qList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    if (!editing.examId.trim() || !editing.title.trim()) {
      setError('Exam ID and title are required.');
      return;
    }
    if (editing.questionIds.length === 0) {
      setError('Assign at least one question to the mock examination.');
      return;
    }
    if (editing.subjects.length === 0) {
      setError('Select at least one subject.');
      return;
    }

    try {
      await saveMockExamAdmin(
        {
          ...editing,
          track: 'RPm',
          durationMinutes: editing.questionIds.length,
          totalQuestions: editing.questionIds.length,
        },
        isNew
      );
      setEditing(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save mock exam.');
    }
  };

  const handleDelete = async (examId: string) => {
    await deleteMockExamAdmin(examId);
    setExams((prev) => prev.filter((x) => x.examId !== examId));
  };

  const toggleQuestionId = (q: Question) => {
    if (!editing) return;
    const exists = editing.questionIds.includes(q.questionId);
    const nextIds = exists
      ? editing.questionIds.filter((id) => id !== q.questionId)
      : [...editing.questionIds, q.questionId];

    const derivedSubjects = Array.from(
      new Set(
        questions
          .filter((item) => nextIds.includes(item.questionId))
          .map((item) => item.subject)
      )
    );

    setEditing({
      ...editing,
      track: 'RPm',
      questionIds: nextIds,
      durationMinutes: Math.max(1, nextIds.length),
      totalQuestions: nextIds.length,
      subjects:
        derivedSubjects.length > 0
          ? derivedSubjects
          : getSubjectsByTrack('RPm').map((s) => s.name),
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#182B49]">Mock Examination Sets</h2>
          <button
            type="button"
            onClick={() => {
              setIsNew(true);
              setError('');
              setEditing({ ...EMPTY_EXAM, examId: `mock_${Date.now()}` });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Mock Exam
          </button>
        </div>

        {editing && (
          <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-semibold text-[#182B49]">
                {isNew ? 'Create Mock Exam' : `Edit Mock Exam: ${editing.examId}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-xs text-slate-500 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Exam ID</label>
                <input
                  type="text"
                  disabled={!isNew}
                  value={editing.examId}
                  onChange={(e) => setEditing({ ...editing, examId: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Track</label>
                <input
                  type="text"
                  readOnly
                  value="RPm"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-[#F8F9FB] text-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Duration (1 min / question)
                </label>
                <input
                  type="text"
                  readOnly
                  value={`${editing.questionIds.length} min`}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-[#F8F9FB] text-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
              <textarea
                rows={2}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Instructions</label>
              <textarea
                rows={2}
                value={editing.instructions}
                onChange={(e) => setEditing({ ...editing, instructions: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600 mb-2">
                Assign Questions ({editing.questionIds.length} selected)
              </p>
              <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                {questions.map((q) => {
                  const checked = editing.questionIds.includes(q.questionId);
                  return (
                    <label
                      key={q.questionId}
                      className="flex items-start gap-2.5 p-2.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleQuestionId(q)}
                        className="mt-0.5"
                      />
                      <div>
                        <span className="font-mono font-semibold text-[#182B49] mr-1.5">
                          {q.questionId}
                        </span>
                        <span className="text-slate-500 mr-1.5">({q.subject})</span>
                        <span className="text-slate-700">{q.questionText}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#252A34] cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              Active for Examinees
            </label>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] cursor-pointer"
              >
                Save Mock Exam
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 h-40 animate-pulse" />
        ) : (
          <div className="space-y-3">
            {exams.map((exam) => (
              <div
                key={exam.examId}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-slate-500 font-mono">
                    {exam.examId} · {exam.track} · {exam.totalQuestions} Qs · {exam.durationMinutes} min ·{' '}
                    <span className={exam.isActive ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                      {exam.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-[#182B49]">{exam.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{exam.subjects.join(', ')}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNew(false);
                      setError('');
                      setEditing(exam);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(exam.examId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-red-200 text-red-700 rounded-lg hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
