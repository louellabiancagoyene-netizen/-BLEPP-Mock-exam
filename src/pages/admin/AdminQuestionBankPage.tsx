import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2, Upload } from 'lucide-react';
import { getAllSubjectNames } from '../../data/bleppCurriculum';
import {
  deleteQuestionAdmin,
  fetchAllQuestionsAdmin,
  saveQuestionAdmin,
} from '../../services/firestoreService';
import {
  ChoiceLetter,
  DifficultyLevel,
  Question,
  QuestionTrack,
  VerificationStatus,
} from '../../types/blepp';
import { AdminLayout } from './AdminLayout';

const EMPTY_QUESTION: Question = {
  questionId: '',
  track: 'RPm',
  subject: 'Psychological Assessment',
  topic: '',
  difficulty: 'Moderate',
  questionText: '',
  choices: ['', '', '', ''],
  correctAnswer: 'A',
  rationale: '',
  choiceExplanations: { A: '', B: '', C: '', D: '' },
  references: '',
  referenceSection: '',
  verificationStatus: 'Verified',
  isActive: true,
};

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function AdminQuestionBankPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<Question | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Bulk import
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importResult, setImportResult] = useState('');

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const list = await fetchAllQuestionsAdmin();
      setQuestions(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQuestions();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError('');

    if (!editing.questionId.trim() || !editing.topic.trim() || !editing.questionText.trim()) {
      setFormError('Question ID, topic, and question text are required.');
      return;
    }
    if (editing.choices.some((c) => !c.trim())) {
      setFormError('All four answer choices (A–D) must be provided.');
      return;
    }
    if (
      !editing.rationale.trim() ||
      (['A', 'B', 'C', 'D'] as ChoiceLetter[]).some((l) => !editing.choiceExplanations[l]?.trim())
    ) {
      setFormError('Detailed rationale and all four choice explanations are required.');
      return;
    }

    setSaving(true);
    try {
      await saveQuestionAdmin(editing, isNew);
      setEditing(null);
      await loadQuestions();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save question.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (questionId: string) => {
    await deleteQuestionAdmin(questionId);
    setQuestions((prev) => prev.filter((q) => q.questionId !== questionId));
  };

  const handleBulkImport = async () => {
    setImportResult('');
    const raw = importText.trim();
    if (!raw) {
      setImportResult('Paste JSON array or CSV rows first.');
      return;
    }

    let parsedItems: Partial<Question>[] = [];
    try {
      if (raw.startsWith('[') || raw.startsWith('{')) {
        const json = JSON.parse(raw);
        parsedItems = Array.isArray(json) ? json : [json];
      } else {
        // CSV format: questionId,track,subject,topic,difficulty,questionText,choiceA,choiceB,choiceC,choiceD,correctAnswer,rationale,expA,expB,expC,expD,references,referenceSection
        const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
        const startIdx = lines[0]?.toLowerCase().startsWith('questionid') ? 1 : 0;
        for (let i = startIdx; i < lines.length; i += 1) {
          const cols = parseCsvLine(lines[i]);
          if (cols.length < 16) continue;
          parsedItems.push({
            questionId: cols[0],
            track: (cols[1] as QuestionTrack) || 'RPm',
            subject: cols[2],
            topic: cols[3],
            difficulty: (cols[4] as DifficultyLevel) || 'Moderate',
            questionText: cols[5],
            choices: [cols[6], cols[7], cols[8], cols[9]],
            correctAnswer: (cols[10] as ChoiceLetter) || 'A',
            rationale: cols[11],
            choiceExplanations: { A: cols[12], B: cols[13], C: cols[14], D: cols[15] },
            references: cols[16] || 'Requires Reference Verification',
            referenceSection: cols[17] || '',
            verificationStatus: cols[16] ? 'Verified' : 'Requires Reference Verification',
            isActive: true,
          });
        }
      }
    } catch (err) {
      setImportResult(
        `Parse error: ${err instanceof Error ? err.message : 'Invalid JSON/CSV format.'}`
      );
      return;
    }

    let imported = 0;
    const errors: string[] = [];
    for (let idx = 0; idx < parsedItems.length; idx += 1) {
      const item = parsedItems[idx];
      if (
        !item.questionId ||
        !item.subject ||
        !item.topic ||
        !item.questionText ||
        !Array.isArray(item.choices) ||
        item.choices.length !== 4 ||
        !item.correctAnswer ||
        !['A', 'B', 'C', 'D'].includes(item.correctAnswer) ||
        !item.rationale ||
        !item.choiceExplanations
      ) {
        errors.push(`Row ${idx + 1} (${item.questionId || 'missing ID'}): incomplete fields.`);
        continue;
      }

      const full: Question = {
        questionId: item.questionId,
        track: item.track || 'RPm',
        subject: item.subject,
        topic: item.topic,
        difficulty: item.difficulty || 'Moderate',
        questionText: item.questionText,
        choices: item.choices as [string, string, string, string],
        correctAnswer: item.correctAnswer,
        rationale: item.rationale,
        choiceExplanations: item.choiceExplanations,
        references: item.references || 'Pending reference verification',
        referenceSection: item.referenceSection || '',
        verificationStatus: item.verificationStatus || 'Requires Reference Verification',
        isActive: item.isActive ?? true,
      };
      try {
        await saveQuestionAdmin(full, true);
        imported += 1;
      } catch (err) {
        errors.push(
          `Row ${idx + 1} (${item.questionId}): ${err instanceof Error ? err.message : 'save failed'}`
        );
      }
    }

    setImportResult(
      `Imported ${imported} question(s).${errors.length > 0 ? ` Rejected ${errors.length}: ${errors.join(' | ')}` : ''}`
    );
    await loadQuestions();
  };

  const filtered = questions.filter(
    (q) => subjectFilter === 'All' || q.subject === subjectFilter
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Subjects ({questions.length})</option>
              {getAllSubjectNames().map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowImport((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white hover:bg-slate-50 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Bulk Import (JSON/CSV)
            </button>
            <button
              type="button"
              onClick={() => {
                setIsNew(true);
                setFormError('');
                setEditing({
                  ...EMPTY_QUESTION,
                  questionId: `q_custom_${Date.now()}`,
                });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#182B49] text-white rounded-lg hover:bg-[#223B63] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Question
            </button>
          </div>
        </div>

        {showImport && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#182B49]">
              Bulk Import Questions (JSON Array or CSV)
            </h3>
            <p className="text-xs text-slate-600">
              Paste a JSON array matching the Question schema or CSV columns:{' '}
              <span className="font-mono">
                questionId,track,subject,topic,difficulty,questionText,choiceA,choiceB,choiceC,choiceD,correctAnswer,rationale,expA,expB,expC,expD,references,referenceSection
              </span>
            </p>
            <textarea
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='[{"questionId":"q_01","track":"RPm",...}]'
              className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-700">{importResult}</span>
              <button
                type="button"
                onClick={() => void handleBulkImport()}
                className="px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] cursor-pointer"
              >
                Validate & Import
              </button>
            </div>
          </div>
        )}

        {editing && (
          <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-[#182B49]">
                {isNew ? 'Add New Question' : `Edit Question: ${editing.questionId}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-xs text-slate-500 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Question ID</label>
                <input
                  type="text"
                  disabled={!isNew}
                  value={editing.questionId}
                  onChange={(e) => setEditing({ ...editing, questionId: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono disabled:bg-slate-100"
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
                <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
                <select
                  value={editing.subject}
                  onChange={(e) => setEditing({ ...editing, subject: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {getAllSubjectNames().map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Difficulty</label>
                <select
                  value={editing.difficulty}
                  onChange={(e) =>
                    setEditing({ ...editing, difficulty: e.target.value as DifficultyLevel })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Easy">Easy</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Difficult">Difficult</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Topic</label>
              <input
                type="text"
                value={editing.topic}
                onChange={(e) => setEditing({ ...editing, topic: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Question Text</label>
              <textarea
                rows={3}
                value={editing.questionText}
                onChange={(e) => setEditing({ ...editing, questionText: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {(['A', 'B', 'C', 'D'] as ChoiceLetter[]).map((letter, idx) => (
                <div key={letter} className="space-y-1.5 p-3 rounded-lg bg-[#F8F9FB] border border-slate-200">
                  <label className="block text-xs font-semibold text-[#182B49]">
                    Choice {letter}
                  </label>
                  <input
                    type="text"
                    value={editing.choices[idx]}
                    onChange={(e) => {
                      const next = [...editing.choices] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setEditing({ ...editing, choices: next });
                    }}
                    placeholder={`Option ${letter} text`}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    value={editing.choiceExplanations[letter]}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        choiceExplanations: {
                          ...editing.choiceExplanations,
                          [letter]: e.target.value,
                        },
                      })
                    }
                    placeholder={`Why ${letter} is correct/incorrect`}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Correct Answer</label>
                <select
                  value={editing.correctAnswer}
                  onChange={(e) =>
                    setEditing({ ...editing, correctAnswer: e.target.value as ChoiceLetter })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Verification Status
                </label>
                <select
                  value={editing.verificationStatus}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      verificationStatus: e.target.value as VerificationStatus,
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Verified">Verified</option>
                  <option value="Sample Content">Sample Content</option>
                  <option value="Requires Reference Verification">
                    Requires Reference Verification
                  </option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#252A34] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.isActive}
                    onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                  />
                  Active in Question Bank
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Detailed Rationale
              </label>
              <textarea
                rows={3}
                value={editing.rationale}
                onChange={(e) => setEditing({ ...editing, rationale: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Reference Document / Source
                </label>
                <input
                  type="text"
                  value={editing.references}
                  onChange={(e) => setEditing({ ...editing, references: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Chapter / Section / Page
                </label>
                <input
                  type="text"
                  value={editing.referenceSection}
                  onChange={(e) => setEditing({ ...editing, referenceSection: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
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
                disabled={saving}
                className="px-5 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Question'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 h-48 animate-pulse" />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">ID & Subject</th>
                    <th className="py-3 px-4">Question</th>
                    <th className="py-3 px-4">Difficulty</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filtered.map((q) => (
                    <tr key={q.questionId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 align-top">
                        <p className="font-mono font-semibold text-[#182B49]">{q.questionId}</p>
                        <p className="text-slate-500">{q.subject}</p>
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <p className="text-[#252A34] line-clamp-2">{q.questionText}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Answer: {q.correctAnswer} · {q.verificationStatus}
                        </p>
                      </td>
                      <td className="py-3 px-4 align-top">{q.difficulty}</td>
                      <td className="py-3 px-4 align-top">
                        <span className={q.isActive ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                          {q.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right align-top space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNew(false);
                            setFormError('');
                            setEditing(q);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(q.questionId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-red-200 text-red-700 rounded hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
