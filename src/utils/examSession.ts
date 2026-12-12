import { BleppTrack, ChoiceLetter, Question, SubjectBreakdownItem } from '../types/blepp';

export interface ExamResultSession {
  attemptId?: string;
  examId: string;
  examTitle: string;
  track: BleppTrack;
  questions: Question[];
  answers: Record<string, ChoiceLetter | ''>;
  subjectBreakdown: Record<string, SubjectBreakdownItem>;
  score: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  durationSeconds: number;
  completedAtIso: string;
  savedToCloud: boolean;
  saveNotice?: string;
}

const PROGRESS_KEY_PREFIX = 'blepp_exam_progress_';
const RESULT_KEY = 'blepp_last_exam_result';

export function saveInProgressExamState(
  examId: string,
  state: {
    answers: Record<string, ChoiceLetter | ''>;
    markedForReview: string[];
    remainingSeconds: number;
  }
) {
  try {
    sessionStorage.setItem(`${PROGRESS_KEY_PREFIX}${examId}`, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function loadInProgressExamState(examId: string): {
  answers: Record<string, ChoiceLetter | ''>;
  markedForReview: string[];
  remainingSeconds: number;
} | null {
  try {
    const raw = sessionStorage.getItem(`${PROGRESS_KEY_PREFIX}${examId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearInProgressExamState(examId: string) {
  try {
    sessionStorage.removeItem(`${PROGRESS_KEY_PREFIX}${examId}`);
  } catch {
    // ignore
  }
}

export function saveLastExamResult(result: ExamResultSession) {
  try {
    sessionStorage.setItem(RESULT_KEY, JSON.stringify(result));
  } catch {
    // ignore
  }
}

export function loadLastExamResult(examId?: string): ExamResultSession | null {
  try {
    const raw = sessionStorage.getItem(RESULT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExamResultSession;
    if (examId && parsed.examId !== examId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
