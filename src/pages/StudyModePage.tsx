import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
  Flag,
  XCircle,
} from 'lucide-react';
import { FlagQuestionModal, PersonalNoteModal } from '../components/QuestionTools';
import { useAuth } from '../contexts/AuthContext';
import { getAllSubjectNames } from '../data/bleppCurriculum';
import {
  fetchActiveQuestions,
  fetchUserBookmarks,
  fetchUserNotes,
  fetchUserStudyProgress,
  recordStudyAnswer,
  seedSampleBankAdmin,
  toggleUserBookmark,
} from '../services/firestoreService';
import {
  ChoiceLetter,
  DifficultyLevel,
  PersonalNote,
  Question,
  StudyProgress,
} from '../types/blepp';

type StatusFilter = 'All' | 'Unanswered' | 'Answered' | 'Incorrect' | 'Bookmarked';

export function StudyModePage() {
  const { firebaseUser, isEmailVerified, isSuspended, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [fromFirestore, setFromFirestore] = useState(true);
  const [progressMap, setProgressMap] = useState<Record<string, StudyProgress>>({});
  const [bookmarkSet, setBookmarkSet] = useState<Set<string>>(new Set());
  const [notesMap, setNotesMap] = useState<Record<string, PersonalNote>>({});
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Filters
  const [subjectFilter, setSubjectFilter] = useState<string>(searchParams.get('subject') || 'All');
  const [topicFilter, setTopicFilter] = useState<string>(searchParams.get('topic') || 'All');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    (searchParams.get('status') as StatusFilter) || 'All'
  );

  // Active question & session state (no timer in Study Mode)
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<ChoiceLetter | null>(null);
  const [submittedChoice, setSubmittedChoice] = useState<ChoiceLetter | null>(null);
  const [actionError, setActionError] = useState('');
  const [savingAnswer, setSavingAnswer] = useState(false);
  const [showFlagModal, setShowFlagModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);

  const loadData = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [qRes, progList, bmList, noteList] = await Promise.all([
        fetchActiveQuestions(),
        fetchUserStudyProgress(firebaseUser.uid),
        fetchUserBookmarks(firebaseUser.uid),
        fetchUserNotes(firebaseUser.uid),
      ]);

      setQuestions(qRes.questions);
      setFromFirestore(qRes.fromFirestore);

      const pMap: Record<string, StudyProgress> = {};
      progList.forEach((p) => {
        pMap[p.questionId] = p;
      });
      setProgressMap(pMap);

      setBookmarkSet(new Set(bmList.map((b) => b.questionId)));

      const nMap: Record<string, PersonalNote> = {};
      noteList.forEach((n) => {
        nMap[n.questionId] = n;
      });
      setNotesMap(nMap);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser?.uid]);

  const availableSubjects = useMemo(() => {
    const names = new Set<string>(getAllSubjectNames());
    questions.forEach((q) => names.add(q.subject));
    return Array.from(names);
  }, [questions]);

  const availableTopics = useMemo(() => {
    const list = questions
      .filter((q) => subjectFilter === 'All' || q.subject === subjectFilter)
      .map((q) => q.topic);
    return Array.from(new Set(list));
  }, [questions, subjectFilter]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (subjectFilter !== 'All' && q.subject !== subjectFilter) return false;
      if (topicFilter !== 'All' && q.topic !== topicFilter) return false;
      if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;

      const prog = progressMap[q.questionId];
      if (statusFilter === 'Unanswered' && prog) return false;
      if (statusFilter === 'Answered' && !prog) return false;
      if (statusFilter === 'Incorrect' && (!prog || prog.isCorrect)) return false;
      if (statusFilter === 'Bookmarked' && !bookmarkSet.has(q.questionId)) return false;

      return true;
    });
  }, [questions, subjectFilter, topicFilter, difficultyFilter, statusFilter, progressMap, bookmarkSet]);

  const currentQuestion = filteredQuestions[currentIndex] || null;

  useEffect(() => {
    setCurrentIndex(0);
    setSelectedChoice(null);
    setSubmittedChoice(null);
    setActionError('');
  }, [subjectFilter, topicFilter, difficultyFilter, statusFilter]);

  useEffect(() => {
    setSelectedChoice(null);
    setSubmittedChoice(null);
    setActionError('');
  }, [currentQuestion?.questionId]);

  const handleSeedBank = async () => {
    setSeeding(true);
    setActionError('');
    try {
      await seedSampleBankAdmin();
      await loadData();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to seed sample question bank.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!currentQuestion || !selectedChoice || !firebaseUser) return;
    setActionError('');
    setSubmittedChoice(selectedChoice);

    if (!fromFirestore) {
      setActionError(
        'Showing local demonstration preview. Answers cannot be saved to Firestore until an administrator publishes the question bank.'
      );
      return;
    }

    if (!isEmailVerified) {
      setActionError('Answer checked locally. Verify your email address to save study progress.');
      return;
    }

    if (isSuspended) {
      setActionError('Account suspended: progress could not be saved.');
      return;
    }

    setSavingAnswer(true);
    try {
      const updated = await recordStudyAnswer(firebaseUser.uid, currentQuestion, selectedChoice);
      setProgressMap((prev) => ({ ...prev, [currentQuestion.questionId]: updated }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save study progress.');
    } finally {
      setSavingAnswer(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!currentQuestion || !firebaseUser) return;
    if (!fromFirestore) {
      setActionError('Publish the sample question bank first before saving bookmarks.');
      return;
    }
    if (!isEmailVerified || isSuspended) {
      setActionError('Verified active account required to save bookmarks.');
      return;
    }
    setActionError('');
    const isBookmarked = bookmarkSet.has(currentQuestion.questionId);
    try {
      const next = await toggleUserBookmark(firebaseUser.uid, currentQuestion, isBookmarked);
      setBookmarkSet((prev) => {
        const copy = new Set(prev);
        if (next) copy.add(currentQuestion.questionId);
        else copy.delete(currentQuestion.questionId);
        return copy;
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update bookmark.');
    }
  };

  const letters: ChoiceLetter[] = ['A', 'B', 'C', 'D'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#182B49]">Study Mode</h1>
          <p className="mt-1 text-sm text-slate-600">
            Untimed, self-paced practice with step-by-step rationales and textbook citations.
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          {filteredQuestions.length} matching items
        </div>
      </div>

      {!fromFirestore && (
        <div className="bg-white border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-amber-950">
            <p className="font-semibold">Cloud Question Bank Not Yet Initialized</p>
            <p className="mt-0.5 text-amber-800">
              Displaying built-in demonstration sample items. Once published to Cloud Firestore by the administrator, bookmarks, notes, flags, and study history persist across devices.
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={handleSeedBank}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] shrink-0 cursor-pointer"
            >
              <Database className="w-4 h-4" />
              {seeding ? 'Publishing...' : 'Publish Sample Bank to Firestore'}
            </button>
          )}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label htmlFor="study-subject" className="block text-xs font-medium text-slate-500 mb-1">
            Subject
          </label>
          <select
            id="study-subject"
            value={subjectFilter}
            onChange={(e) => {
              const val = e.target.value;
              setSubjectFilter(val);
              setTopicFilter('All');
              setSearchParams(val === 'All' ? {} : { subject: val });
            }}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#182B49]"
          >
            <option value="All">All Subjects</option>
            {availableSubjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="study-topic" className="block text-xs font-medium text-slate-500 mb-1">
            Topic
          </label>
          <select
            id="study-topic"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#182B49]"
          >
            <option value="All">All Topics</option>
            {availableTopics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="study-difficulty" className="block text-xs font-medium text-slate-500 mb-1">
            Difficulty Level
          </label>
          <select
            id="study-difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as DifficultyLevel | 'All')}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#182B49]"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Moderate">Moderate</option>
            <option value="Difficult">Difficult</option>
          </select>
        </div>

        <div>
          <label htmlFor="study-status" className="block text-xs font-medium text-slate-500 mb-1">
            Study Filter
          </label>
          <select
            id="study-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#182B49]"
          >
            <option value="All">All Questions</option>
            <option value="Unanswered">Unanswered Only</option>
            <option value="Answered">Previously Answered</option>
            <option value="Incorrect">Incorrectly Answered</option>
            <option value="Bookmarked">Bookmarked Only</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 h-64 animate-pulse" />
      ) : !currentQuestion ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h2 className="text-lg font-semibold text-[#182B49]">No Questions Match Your Filters</h2>
          <p className="mt-2 text-sm text-slate-600">
            Adjust your subject, topic, difficulty, or status filters to view available practice items.
          </p>
          <button
            type="button"
            onClick={() => {
              setSubjectFilter('All');
              setTopicFilter('All');
              setDifficultyFilter('All');
              setStatusFilter('All');
            }}
            className="mt-4 px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          {/* Question Header Metadata (Unboxed, Zero-Pill) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-mono font-semibold text-[#182B49] tabular-nums">
                Question {currentIndex + 1} of {filteredQuestions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#252A34]">{currentQuestion.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.topic}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.verificationStatus}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleBookmark}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  bookmarkSet.has(currentQuestion.questionId)
                    ? 'bg-[#182B49] text-white border-[#182B49]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                {bookmarkSet.has(currentQuestion.questionId) ? 'Bookmarked' : 'Bookmark'}
              </button>

              <button
                type="button"
                onClick={() => setShowNoteModal(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  notesMap[currentQuestion.questionId]
                    ? 'bg-[#F8F9FB] text-[#182B49] border-[#557A95]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                {notesMap[currentQuestion.questionId] ? 'Edit Note' : 'Add Note'}
              </button>

              <button
                type="button"
                onClick={() => setShowFlagModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Flag
              </button>
            </div>
          </div>

          {/* Question Stem */}
          <p className="text-base sm:text-lg text-[#252A34] leading-relaxed font-medium">
            {currentQuestion.questionText}
          </p>

          {/* 4 Choices */}
          <div className="space-y-3">
            {letters.map((letter, idx) => {
              const choiceText = currentQuestion.choices[idx];
              const isSelected = selectedChoice === letter;
              const isSubmitted = submittedChoice !== null;
              const isCorrectOption = currentQuestion.correctAnswer === letter;
              const isUserWrongChoice = isSubmitted && submittedChoice === letter && !isCorrectOption;

              let styleClass =
                'border-slate-200 bg-white hover:border-[#557A95] text-[#252A34]';
              if (!isSubmitted && isSelected) {
                styleClass = 'border-[#182B49] bg-[#F8F9FB] ring-1 ring-[#182B49] text-[#182B49]';
              } else if (isSubmitted && isCorrectOption) {
                styleClass = 'border-emerald-600 bg-emerald-50 text-emerald-950';
              } else if (isUserWrongChoice) {
                styleClass = 'border-red-500 bg-red-50 text-red-950';
              }

              return (
                <button
                  key={letter}
                  type="button"
                  disabled={isSubmitted}
                  onClick={() => setSelectedChoice(letter)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start gap-3.5 ${styleClass} ${
                    isSubmitted ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span className="font-mono text-sm font-semibold shrink-0 w-6">
                    {letter}.
                  </span>
                  <span className="text-sm leading-relaxed flex-1">{choiceText}</span>
                  {isSubmitted && isCorrectOption && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                  )}
                  {isUserWrongChoice && <XCircle className="w-5 h-5 text-red-600 shrink-0" />}
                </button>
              );
            })}
          </div>

          {actionError && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {actionError}
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <button
                type="button"
                disabled={currentIndex >= filteredQuestions.length - 1}
                onClick={() =>
                  setCurrentIndex((i) => Math.min(filteredQuestions.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {submittedChoice === null ? (
              <button
                type="button"
                disabled={!selectedChoice || savingAnswer}
                onClick={handleSubmitAnswer}
                className="px-5 py-2.5 bg-[#182B49] text-white text-sm font-medium rounded-lg hover:bg-[#223B63] disabled:opacity-40 cursor-pointer"
              >
                {savingAnswer ? 'Checking...' : 'Submit Answer'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSelectedChoice(null);
                  setSubmittedChoice(null);
                }}
                className="px-4 py-2 text-xs font-medium border border-slate-300 text-[#182B49] rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Practice Question Again
              </button>
            )}
          </div>

          {/* Detailed Rationale (Revealed ONLY after Submit Answer) */}
          {submittedChoice !== null && (
            <div className="mt-6 pt-6 border-t border-slate-200 space-y-5">
              <div className="flex items-center gap-2">
                {submittedChoice === currentQuestion.correctAnswer ? (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4" />
                    Correct — Answer {currentQuestion.correctAnswer}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-800">
                    <XCircle className="w-4 h-4" />
                    Incorrect (You selected {submittedChoice}) · Correct Answer:{' '}
                    {currentQuestion.correctAnswer}
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#182B49]">Detailed Rationale</h3>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  {currentQuestion.rationale}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#182B49]">
                  Choice-by-Choice Analysis
                </h3>
                <div className="mt-2 space-y-2">
                  {letters.map((letter) => (
                    <div
                      key={letter}
                      className={`p-3 rounded-lg border text-xs leading-relaxed ${
                        letter === currentQuestion.correctAnswer
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                          : 'bg-[#F8F9FB] border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className="font-mono font-semibold mr-2">{letter}:</span>
                      {currentQuestion.choiceExplanations[letter]}
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                <p>
                  <span className="font-semibold text-[#252A34]">Reference:</span>{' '}
                  {currentQuestion.references}
                  {currentQuestion.referenceSection ? ` — ${currentQuestion.referenceSection}` : ''}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {showFlagModal && currentQuestion && (
        <FlagQuestionModal
          question={currentQuestion}
          onClose={() => setShowFlagModal(false)}
        />
      )}

      {showNoteModal && currentQuestion && (
        <PersonalNoteModal
          question={currentQuestion}
          existingNote={notesMap[currentQuestion.questionId] || null}
          onClose={() => setShowNoteModal(false)}
          onSaved={(saved) =>
            setNotesMap((prev) => ({ ...prev, [saved.questionId]: saved }))
          }
          onDeleted={(qid) =>
            setNotesMap((prev) => {
              const copy = { ...prev };
              delete copy[qid];
              return copy;
            })
          }
        />
      )}
    </div>
  );
}
