import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BLEPP_PROVISIONAL_NOTICE, getSubjectsByTrack } from '../data/bleppCurriculum';
import { fetchActiveQuestions, fetchUserStudyProgress } from '../services/firestoreService';
import { Question, StudyProgress } from '../types/blepp';

export function ReviewerPage() {
  const { firebaseUser } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [progress, setProgress] = useState<StudyProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [qRes, pRes] = await Promise.all([
          fetchActiveQuestions(),
          firebaseUser ? fetchUserStudyProgress(firebaseUser.uid) : Promise.resolve([]),
        ]);
        if (active) {
          setQuestions(qRes.questions);
          setProgress(pRes);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const subjects = getSubjectsByTrack('RPm');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#182B49]">BLEPP 2027 RPm Subject Reviewer</h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse the 4 official Registered Psychometrician (RPm) subjects, topic breakdowns, and 70-item question banks.
        </p>
      </div>

      {/* Provisional Syllabus Notice */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <p className="text-xs font-semibold text-[#557A95]">{BLEPP_PROVISIONAL_NOTICE.title}</p>
        <p className="mt-1 text-xs text-slate-600 leading-relaxed">{BLEPP_PROVISIONAL_NOTICE.body}</p>
        <p className="mt-2 text-xs font-medium text-[#182B49]">
          {BLEPP_PROVISIONAL_NOTICE.passingRule} · {BLEPP_PROVISIONAL_NOTICE.difficultyDistribution}
        </p>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 h-48 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {subjects.map((subj) => {
            const subjQuestions = questions.filter((q) => q.subject === subj.name);
            const subjProgress = progress.filter((p) => p.subject === subj.name);
            const correctCount = subjProgress.filter((p) => p.isCorrect).length;
            const accuracy =
              subjProgress.length > 0 ? Math.round((correctCount / subjProgress.length) * 100) : 0;

            return (
              <div
                key={subj.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {subj.track} Subject · Weight{' '}
                      <strong className="text-[#182B49] font-mono tabular-nums">
                        {subj.weightPercent}%
                      </strong>
                    </span>
                    <span className="font-mono tabular-nums">
                      {subjQuestions.length} items · {subj.topics.length} topics
                    </span>
                  </div>

                  <h2 className="mt-2 text-lg font-semibold text-[#182B49]">{subj.name}</h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{subj.description}</p>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span>
                      Studied:{' '}
                      <strong className="tabular-nums text-[#252A34]">
                        {subjProgress.length} / {subjQuestions.length}
                      </strong>
                    </span>
                    <span>
                      Accuracy:{' '}
                      <strong className="tabular-nums text-[#182B49]">{accuracy}%</strong>
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    to={`/reviewer/${subj.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-slate-300 text-[#182B49] rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    View Topics
                  </Link>
                  <Link
                    to={`/study?subject=${encodeURIComponent(subj.name)}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#182B49] text-white rounded-lg hover:bg-[#223B63] transition-colors whitespace-nowrap"
                  >
                    Study Subject
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
