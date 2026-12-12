import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BLEPP_SUBJECTS } from '../data/bleppCurriculum';
import { fetchActiveQuestions, fetchUserStudyProgress } from '../services/firestoreService';
import { Question, StudyProgress } from '../types/blepp';

export function SubjectTopicsPage() {
  const { subjectId } = useParams();
  const { firebaseUser } = useAuth();
  const subject = BLEPP_SUBJECTS.find((s) => s.id === subjectId);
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

  if (!subject) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <h1 className="text-xl font-semibold text-[#182B49]">Subject Not Found</h1>
        <Link to="/reviewer" className="mt-4 inline-block text-sm text-[#557A95] hover:underline">
          Return to Subject Reviewer
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/reviewer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#557A95] hover:text-[#182B49]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Subject Reviewer
        </Link>
        <div className="mt-3 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              {subject.track} Licensure · Official Provisional Weight {subject.weightPercent}%
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#182B49]">{subject.name}</h1>
            <p className="mt-2 text-sm text-slate-600 max-w-3xl">{subject.description}</p>
          </div>
          <Link
            to={`/study?subject=${encodeURIComponent(subject.name)}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#182B49] text-white text-sm font-medium rounded-lg hover:bg-[#223B63] shrink-0 whitespace-nowrap"
          >
            Study All Topics
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 h-28 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {subject.topics.map((topic, idx) => {
            const topicQuestions = questions.filter(
              (q) => q.subject === subject.name && q.topic === topic.name
            );
            const topicProgress = progress.filter(
              (p) => p.subject === subject.name && p.topic === topic.name
            );
            const correct = topicProgress.filter((p) => p.isCorrect).length;

            return (
              <div
                key={topic.id}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="max-w-2xl">
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    Topic {String(idx + 1).padStart(2, '0')} · {topicQuestions.length} questions ·{' '}
                    {topicProgress.length} studied ({correct} correct)
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-[#182B49]">{topic.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">{topic.summary}</p>
                </div>

                <Link
                  to={`/study?subject=${encodeURIComponent(subject.name)}&topic=${encodeURIComponent(topic.name)}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-slate-300 text-[#182B49] rounded-lg hover:bg-slate-50 shrink-0 whitespace-nowrap self-start sm:self-center"
                >
                  Practice Topic
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
