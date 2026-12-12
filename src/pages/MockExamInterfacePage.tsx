import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookmarkCheck, ChevronLeft, ChevronRight, Clock, Send } from 'lucide-react';
import { ConfirmDialog } from '../components/QuestionTools';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchActiveMockExams,
  fetchActiveQuestions,
  saveExamAttempt,
} from '../services/firestoreService';
import { ChoiceLetter, MockExam, Question, SubjectBreakdownItem } from '../types/blepp';
import {
  clearInProgressExamState,
  ExamResultSession,
  formatDurationMMSS,
  loadInProgressExamState,
  saveInProgressExamState,
  saveLastExamResult,
} from '../utils/examSession';

export function MockExamInterfacePage() {
  const { examId } = useParams();
  const { firebaseUser, isGuest, isEmailVerified, isSuspended } = useAuth();
  const navigate = useNavigate();

  const [exam, setExam] = useState<MockExam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, ChoiceLetter | ''>>({});
  const [markedForReview, setMarkedForReview] = useState<string[]>([]);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submittedRef = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!examId) return;
      setLoading(true);
      try {
        const [examsRes, questionsRes] = await Promise.all([
          fetchActiveMockExams(),
          fetchActiveQuestions(),
        ]);
        const foundExam = examsRes.exams.find((e) => e.examId === examId) || null;
        if (!active || !foundExam) {
          if (active) setExam(null);
          return;
        }
        const qMap = new Map(questionsRes.questions.map((q) => [q.questionId, q]));
        const orderedQuestions = foundExam.questionIds
          .map((id) => qMap.get(id))
          .filter((q): q is Question => Boolean(q));

        const enforcedMinutes = orderedQuestions.length || foundExam.totalQuestions || foundExam.durationMinutes;
        const normalizedExam: MockExam = {
          ...foundExam,
          totalQuestions: enforcedMinutes,
          durationMinutes: enforcedMinutes,
        };

        const saved = loadInProgressExamState(foundExam.examId);
        if (active) {
          setExam(normalizedExam);
          setQuestions(orderedQuestions);
          if (saved) {
            setAnswers(saved.answers || {});
            setMarkedForReview(saved.markedForReview || []);
            setRemainingSeconds(
              saved.remainingSeconds > 0 ? saved.remainingSeconds : enforcedMinutes * 60
            );
          } else {
            setRemainingSeconds(enforcedMinutes * 60);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [examId]);

  const finalizeSubmission = useCallback(async () => {
    if (!exam || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setShowConfirm(false);

    const totalSeconds = questions.length * 60;
    const durationConsumed = Math.max(1, totalSeconds - remainingSeconds);

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    const normalizedAnswers: Record<string, ChoiceLetter | ''> = {};
    const subjectBreakdown: Record<string, SubjectBreakdownItem> = {};

    questions.forEach((q) => {
      const chosen = answers[q.questionId] || '';
      normalizedAnswers[q.questionId] = chosen;

      if (!subjectBreakdown[q.subject]) {
        subjectBreakdown[q.subject] = {
          total: 0,
          correct: 0,
          incorrect: 0,
          unanswered: 0,
          percentage: 0,
        };
      }
      subjectBreakdown[q.subject].total += 1;

      if (!chosen) {
        unansweredCount += 1;
        subjectBreakdown[q.subject].unanswered += 1;
      } else if (chosen === q.correctAnswer) {
        correctCount += 1;
        subjectBreakdown[q.subject].correct += 1;
      } else {
        incorrectCount += 1;
        subjectBreakdown[q.subject].incorrect += 1;
      }
    });

    Object.keys(subjectBreakdown).forEach((subj) => {
      const b = subjectBreakdown[subj];
      b.percentage = b.total > 0 ? Math.round((b.correct / b.total) * 1000) / 10 : 0;
    });

    const totalQuestions = questions.length;
    const percentage =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0;

    let savedToCloud = false;
    let attemptId: string | undefined;
    let saveNotice: string | undefined;

    if (!isGuest && firebaseUser) {
      if (exam.isDemoFallback) {
        saveNotice =
          'Completed in preview mode. An administrator can publish the exam set to Firestore to enable persistent history.';
      } else if (!isEmailVerified) {
        saveNotice = 'Email not verified yet — results displayed for this session only.';
      } else if (isSuspended) {
        saveNotice = 'Account suspended — results were not saved to Firestore.';
      } else {
        try {
          const saved = await saveExamAttempt({
            userId: firebaseUser.uid,
            examId: exam.examId,
            examTitle: exam.title,
            track: exam.track,
            answers: normalizedAnswers,
            subjectBreakdown,
            score: correctCount,
            totalQuestions,
            correctCount,
            incorrectCount,
            unansweredCount,
            percentage,
            durationSeconds: durationConsumed,
          });
          savedToCloud = true;
          attemptId = saved.attemptId;
        } catch (err) {
          saveNotice =
            err instanceof Error ? err.message : 'Unable to save exam attempt to cloud.';
        }
      }
    }

    const sessionQuestions = isGuest
      ? questions.map((q) => ({
          ...q,
          rationale: '',
          choiceExplanations: { A: '', B: '', C: '', D: '' },
          references: '',
          referenceSection: '',
        }))
      : questions;

    const resultSession: ExamResultSession = {
      attemptId,
      examId: exam.examId,
      examTitle: exam.title,
      track: exam.track,
      questions: sessionQuestions,
      answers: normalizedAnswers,
      subjectBreakdown,
      score: correctCount,
      totalQuestions,
      correctCount,
      incorrectCount,
      unansweredCount,
      percentage,
      durationSeconds: durationConsumed,
      completedAtIso: new Date().toISOString(),
      savedToCloud,
      saveNotice,
    };

    saveLastExamResult(resultSession);
    clearInProgressExamState(exam.examId);
    navigate(`/mock-exams/${exam.examId}/results`, { replace: true });
  }, [
    exam,
    remainingSeconds,
    questions,
    answers,
    isGuest,
    firebaseUser,
    isEmailVerified,
    isSuspended,
    navigate,
  ]);

  // Persist exam progress while answering
  useEffect(() => {
    if (!exam || loading || submittedRef.current) return;
    saveInProgressExamState(exam.examId, {
      answers,
      markedForReview,
      remainingSeconds,
    });
  }, [exam, loading, answers, markedForReview, remainingSeconds]);

  // Countdown timer with automatic submission at zero
  useEffect(() => {
    if (!exam || loading || questions.length === 0) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          void finalizeSubmission();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [exam, loading, questions.length, finalizeSubmission]);

  const wrapperClass = isGuest ? 'max-w-7xl mx-auto px-4 sm:px-6 py-8' : '';

  if (loading) {
    return (
      <div className={wrapperClass}>
        <div className="bg-white border border-slate-200 rounded-xl p-8 h-72 animate-pulse" />
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <div className={wrapperClass}>
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <h1 className="text-xl font-semibold text-[#182B49]">Examination Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">
            This examination could not be loaded or has no active items assigned.
          </p>
          <Link to="/mock-exams" className="mt-4 inline-block text-sm text-[#557A95] hover:underline">
            Return to Mock Exams
          </Link>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIdx];
  const answeredCount = questions.filter((q) => Boolean(answers[q.questionId])).length;
  const unansweredCount = questions.length - answeredCount;
  const letters: ChoiceLetter[] = ['A', 'B', 'C', 'D'];
  const isMarked = markedForReview.includes(currentQuestion.questionId);
  const lowTime = remainingSeconds <= 120;

  const toggleMark = () => {
    setMarkedForReview((prev) =>
      prev.includes(currentQuestion.questionId)
        ? prev.filter((id) => id !== currentQuestion.questionId)
        : [...prev, currentQuestion.questionId]
    );
  };

  return (
    <div className={`${wrapperClass} space-y-6`}>
      {/* Exam Header Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            RPm Timed Mock Examination · 1 minute per question ({questions.length} min total)
          </p>
          <h1 className="text-base sm:text-lg font-bold text-[#182B49]">{exam.title}</h1>
        </div>

        <div className="flex items-center gap-4">
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border font-mono text-sm font-semibold tabular-nums ${
              lowTime
                ? 'bg-red-50 border-red-300 text-red-800'
                : 'bg-[#F8F9FB] border-slate-200 text-[#182B49]'
            }`}
            title="Total remaining examination time (1 minute allocated per question)"
          >
            <Clock className="w-4 h-4" />
            {formatDurationMMSS(remainingSeconds)}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => setShowConfirm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#182B49] text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-[#223B63] cursor-pointer whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            Submit Exam
          </button>
        </div>
      </div>

      {/* Main Split: Question Area + Question Navigator Panel */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div className="text-xs text-slate-500">
              <span className="font-mono font-semibold text-[#182B49] tabular-nums">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <span className="mx-1.5">·</span>
              <span>{currentQuestion.subject}</span>
            </div>

            <button
              type="button"
              onClick={toggleMark}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isMarked
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              {isMarked ? 'Marked for Review' : 'Mark for Review'}
            </button>
          </div>

          <p className="text-base sm:text-lg text-[#252A34] font-medium leading-relaxed">
            {currentQuestion.questionText}
          </p>

          <div className="space-y-3">
            {letters.map((letter, idx) => {
              const selected = answers[currentQuestion.questionId] === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [currentQuestion.questionId]: letter }))
                  }
                  className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start gap-3.5 cursor-pointer ${
                    selected
                      ? 'border-[#182B49] bg-[#F8F9FB] ring-1 ring-[#182B49] text-[#182B49]'
                      : 'border-slate-200 bg-white hover:border-[#557A95] text-[#252A34]'
                  }`}
                >
                  <span className="font-mono text-sm font-semibold shrink-0 w-6">{letter}.</span>
                  <span className="text-sm leading-relaxed">{currentQuestion.choices[idx]}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous Question
            </button>

            <button
              type="button"
              disabled={currentIdx >= questions.length - 1}
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#182B49] text-white rounded-lg hover:bg-[#223B63] disabled:opacity-40 cursor-pointer"
            >
              Next Question
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Question Navigation Panel */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#182B49]">Question Navigator</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {answeredCount}/{questions.length} answered
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2 max-h-96 overflow-y-auto pr-1">
            {questions.map((q, idx) => {
              const hasAnswer = Boolean(answers[q.questionId]);
              const marked = markedForReview.includes(q.questionId);
              const isCurrent = idx === currentIdx;

              let btnStyle = 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50';
              if (hasAnswer) {
                btnStyle = 'bg-[#182B49] border-[#182B49] text-white';
              }
              if (marked) {
                btnStyle = hasAnswer
                  ? 'bg-[#557A95] border-amber-400 ring-2 ring-amber-300 text-white'
                  : 'bg-amber-50 border-amber-400 text-amber-900';
              }

              return (
                <button
                  key={q.questionId}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-10 rounded-lg border text-xs font-mono font-medium tabular-nums transition-colors cursor-pointer ${btnStyle} ${
                    isCurrent ? 'ring-2 ring-offset-1 ring-[#182B49]' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-2 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-[#182B49] inline-block" />
              <span>Answered ({answeredCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs border border-slate-300 bg-white inline-block" />
              <span>Unanswered ({unansweredCount})</span>
            </div>
            <div className="flex items-center gap-2 col-span-2">
              <span className="w-3 h-3 rounded-xs bg-amber-100 border border-amber-400 inline-block" />
              <span>Marked for Review ({markedForReview.length})</span>
            </div>
          </div>
        </aside>
      </div>

      {showConfirm && (
        <ConfirmDialog
          title="Submit Mock Examination?"
          message={
            unansweredCount > 0
              ? `You still have ${unansweredCount} unanswered question(s). Once submitted, answers cannot be changed and your post-examination ${isGuest ? 'answer key' : 'review'} will unlock.`
              : `You have answered all ${questions.length} questions. Submit your examination now to view your ${isGuest ? 'results and correct answers' : 'results and detailed rationales'}?`
          }
          confirmLabel={submitting ? 'Submitting...' : 'Confirm Submission'}
          onConfirm={() => void finalizeSubmission()}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </div>
  );
}
