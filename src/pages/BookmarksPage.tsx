import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchActiveQuestions,
  fetchUserBookmarks,
  toggleUserBookmark,
} from '../services/firestoreService';
import { Bookmark as BookmarkType, Question } from '../types/blepp';

export function BookmarksPage() {
  const { firebaseUser } = useAuth();
  const [bookmarks, setBookmarks] = useState<BookmarkType[]>([]);
  const [questionsMap, setQuestionsMap] = useState<Record<string, Question>>({});
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!firebaseUser) return;
      setLoading(true);
      try {
        const [bmList, qRes] = await Promise.all([
          fetchUserBookmarks(firebaseUser.uid),
          fetchActiveQuestions(),
        ]);
        if (!active) return;
        setBookmarks(bmList);
        const map: Record<string, Question> = {};
        qRes.questions.forEach((q) => {
          map[q.questionId] = q;
        });
        setQuestionsMap(map);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const subjects = useMemo(
    () => Array.from(new Set(bookmarks.map((b) => b.subject))),
    [bookmarks]
  );

  const filtered = bookmarks.filter(
    (b) => subjectFilter === 'All' || b.subject === subjectFilter
  );

  const handleRemove = async (q: Question) => {
    if (!firebaseUser) return;
    await toggleUserBookmark(firebaseUser.uid, q, true);
    setBookmarks((prev) => prev.filter((b) => b.questionId !== q.questionId));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#182B49]">Bookmarked Questions</h1>
          <p className="mt-1 text-sm text-slate-600">
            Revisit saved high-yield items and review their rationales across devices.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <Link
            to="/study?status=Bookmarked"
            className="px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63] whitespace-nowrap"
          >
            Drill Bookmarks
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 h-24 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Bookmark className="w-7 h-7 text-slate-400 mx-auto" />
          <h2 className="mt-3 text-base font-semibold text-[#182B49]">No Bookmarked Questions</h2>
          <p className="mt-1 text-sm text-slate-600">
            Bookmark questions in Study Mode to save them here for quick review.
          </p>
          <Link
            to="/study"
            className="mt-4 inline-block px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63]"
          >
            Go to Study Mode
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((bm) => {
            const q = questionsMap[bm.questionId];
            if (!q) return null;
            const isOpen = expandedId === bm.questionId;

            return (
              <div key={bm.bookmarkId} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      {q.subject} · {q.topic} · {q.difficulty}
                    </p>
                    <p className="mt-1.5 text-sm font-medium text-[#252A34] leading-relaxed">
                      {q.questionText}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : bm.questionId)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      {isOpen ? 'Hide Answer' : 'View Answer'}
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      aria-label="Remove Bookmark"
                      onClick={() => void handleRemove(q)}
                      className="p-1.5 text-slate-400 hover:text-red-700 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-3 text-sm">
                    <div className="grid sm:grid-cols-2 gap-2">
                      {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => (
                        <div
                          key={letter}
                          className={`p-2.5 rounded-lg border text-xs ${
                            letter === q.correctAnswer
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium'
                              : 'bg-[#F8F9FB] border-slate-200 text-slate-700'
                          }`}
                        >
                          <span className="font-mono font-semibold mr-1.5">{letter}.</span>
                          {q.choices[idx]}
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      <strong className="text-[#182B49]">Rationale:</strong> {q.rationale}
                    </p>
                    <p className="text-xs text-slate-500">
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
