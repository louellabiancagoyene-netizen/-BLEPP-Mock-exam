import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Lock, MinusCircle, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ChoiceLetter } from '../types/blepp';
import { loadLastExamResult } from '../utils/examSession';

export function MockExamReviewPage() {
  const { examId } = useParams();
  const { isGuest } = useAuth();
  const result = loadLastExamResult(examId);
  const [filter, setFilter] = useState<'All' | 'Incorrect' | 'Correct' | 'Unanswered'>('All');

  const wrapperClass = isGuest ? 'max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6' : 'space-y-6';

  if (!result) {
    return (
      <div className={wrapperClass}>
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <h1 className="text-xl font-semibold text-[#182B49]">Review Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">
            Post-examination review becomes available only after completing and submitting an examination.
          </p>
          <Link
            to="/mock-exams"
            className="mt-4 inline-block px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg"
          >
            Browse Mock Examinations
          </Link>
        </div>
      </div>
    );
  }

  const letters: ChoiceLetter[] = ['A', 'B', 'C', 'D'];
  const filteredQuestions = result.questions.filter((q) => {
    const selected = result.answers[q.questionId] || '';
    if (filter === 'Correct') return selected === q.correctAnswer;
    if (filter === 'Incorrect') return Boolean(selected) && selected !== q.correctAnswer;
    if (filter === 'Unanswered') return !selected;
    return true;
  });

  return (
    <div className={wrapperClass}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to={`/mock-exams/${result.examId}/results`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#557A95] hover:text-[#182B49]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Results Summary
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#182B49]">
            {isGuest ? 'Post-Examination Answer Key' : 'Post-Examination Review'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{result.examTitle}</p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(['All', 'Incorrect', 'Correct', 'Unanswered'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === f
                  ? 'bg-white text-[#182B49] shadow-xs'
                  : 'text-slate-600 hover:text-[#182B49]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {isGuest && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-slate-600">
            <Lock className="w-4 h-4 text-[#557A95] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#182B49]">Guest Mode: Answer Key Only</p>
              <p className="mt-0.5">
                Correct answers are highlighted below. Detailed rationales, choice-by-choice explanations, and textbook references are available exclusively to registered accounts.
              </p>
            </div>
          </div>
          <Link
            to="/register"
            className="px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] shrink-0 whitespace-nowrap self-start sm:self-center"
          >
            Register Free to Unlock Rationales
          </Link>
        </div>
      )}

      {filteredQuestions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
          No questions match the selected filter ({filter}).
        </div>
      ) : (
        <div className="space-y-5">
          {filteredQuestions.map((q) => {
            const originalIndex = result.questions.findIndex((item) => item.questionId === q.questionId);
            const selected = result.answers[q.questionId] || '';
            const isCorrect = selected === q.correctAnswer;

            return (
              <div key={q.questionId} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 text-xs">
                  <div className="text-slate-500">
                    <span className="font-mono font-semibold text-[#182B49] tabular-nums">
                      Item {originalIndex + 1}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>{q.subject}</span>
                    <span className="mx-1.5">·</span>
                    <span>{q.topic}</span>
                  </div>

                  {!selected ? (
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                      <MinusCircle className="w-4 h-4" />
                      Unanswered · Correct: {q.correctAnswer}
                    </span>
                  ) : isCorrect ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
                      <CheckCircle2 className="w-4 h-4" />
                      Correct ({selected})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-red-800">
                      <XCircle className="w-4 h-4" />
                      Incorrect (Selected {selected} · Correct {q.correctAnswer})
                    </span>
                  )}
                </div>

                <p className="text-base font-medium text-[#252A34] leading-relaxed">
                  {q.questionText}
                </p>

                <div className="space-y-2">
                  {letters.map((letter, idx) => {
                    const isRight = letter === q.correctAnswer;
                    const isUserWrong = selected === letter && !isRight;
                    return (
                      <div
                        key={letter}
                        className={`p-3 rounded-lg border text-xs leading-relaxed flex items-start gap-2.5 ${
                          isRight
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium'
                            : isUserWrong
                            ? 'bg-red-50 border-red-300 text-red-950'
                            : 'bg-[#F8F9FB] border-slate-200 text-slate-700'
                        }`}
                      >
                        <span className="font-mono font-semibold">{letter}.</span>
                        <span className="flex-1">{q.choices[idx]}</span>
                      </div>
                    );
                  })}
                </div>

                {isGuest ? (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      No rationale available in Guest Mode — correct answer: <strong className="font-mono text-[#182B49]">{q.correctAnswer}</strong>
                    </span>
                    <Link to="/register" className="text-[#557A95] hover:text-[#182B49] font-medium whitespace-nowrap">
                      Unlock Rationales
                    </Link>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-700 leading-relaxed">
                    <p>
                      <strong className="text-[#182B49]">Rationale:</strong> {q.rationale}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2 pt-1">
                      {letters.map((letter) => (
                        <div key={letter} className="p-2.5 rounded-lg bg-[#F8F9FB] border border-slate-200">
                          <span className="font-mono font-semibold text-[#182B49] mr-1">{letter}:</span>
                          {q.choiceExplanations[letter]}
                        </div>
                      ))}
                    </div>
                    <p className="text-slate-500 pt-1">
                      Reference: {q.references}
                      {q.referenceSection ? ` — ${q.referenceSection}` : ''}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
