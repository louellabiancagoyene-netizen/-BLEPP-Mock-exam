import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, FileText, Trash2 } from 'lucide-react';
import { PersonalNoteModal } from '../components/QuestionTools';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteUserNote,
  fetchActiveQuestions,
  fetchUserNotes,
} from '../services/firestoreService';
import { PersonalNote, Question } from '../types/blepp';

export function MyNotesPage() {
  const { firebaseUser } = useAuth();
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [questionsMap, setQuestionsMap] = useState<Record<string, Question>>({});
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingNote, setEditingNote] = useState<PersonalNote | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!firebaseUser) return;
      setLoading(true);
      try {
        const [noteList, qRes] = await Promise.all([
          fetchUserNotes(firebaseUser.uid),
          fetchActiveQuestions(),
        ]);
        if (!active) return;
        setNotes(noteList);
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

  const subjects = useMemo(() => Array.from(new Set(notes.map((n) => n.subject))), [notes]);

  const filtered = notes.filter((n) => {
    if (subjectFilter !== 'All' && n.subject !== subjectFilter) return false;
    if (searchQuery.trim()) {
      const q = questionsMap[n.questionId];
      const hay = `${n.content} ${n.subject} ${q?.questionText || ''}`.toLowerCase();
      if (!hay.includes(searchQuery.trim().toLowerCase())) return false;
    }
    return true;
  });

  const handleDelete = async (note: PersonalNote) => {
    if (!firebaseUser) return;
    await deleteUserNote(firebaseUser.uid, note.questionId);
    setNotes((prev) => prev.filter((n) => n.noteId !== note.noteId));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#182B49]">My Study Notes</h1>
          <p className="mt-1 text-sm text-slate-600">
            Private notes attached to specific BLEPP questions, synchronized across sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          />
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
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 h-32 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <FileText className="w-7 h-7 text-slate-400 mx-auto" />
          <h2 className="mt-3 text-base font-semibold text-[#182B49]">No Study Notes Yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Add notes while studying questions in Study Mode to build your personal reviewer.
          </p>
          <Link
            to="/study"
            className="mt-4 inline-block px-4 py-2 bg-[#182B49] text-white text-xs font-medium rounded-lg hover:bg-[#223B63]"
          >
            Open Study Mode
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((note) => {
            const q = questionsMap[note.questionId];
            return (
              <div key={note.noteId} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      {note.subject} · ID: <span className="font-mono">{note.questionId}</span>
                    </p>
                    {q && (
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">{q.questionText}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {q && (
                      <button
                        type="button"
                        onClick={() => setEditingNote(note)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Delete note"
                      onClick={() => void handleDelete(note)}
                      className="p-1.5 text-slate-400 hover:text-red-700 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 p-4 rounded-lg bg-[#F8F9FB] border border-slate-200 text-sm text-[#252A34] whitespace-pre-wrap leading-relaxed">
                  {note.content}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingNote && questionsMap[editingNote.questionId] && (
        <PersonalNoteModal
          question={questionsMap[editingNote.questionId]}
          existingNote={editingNote}
          onClose={() => setEditingNote(null)}
          onSaved={(saved) =>
            setNotes((prev) => prev.map((n) => (n.noteId === saved.noteId ? saved : n)))
          }
          onDeleted={(qid) => setNotes((prev) => prev.filter((n) => n.questionId !== qid))}
        />
      )}
    </div>
  );
}
