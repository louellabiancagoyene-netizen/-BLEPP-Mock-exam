export type BleppTrack = 'RPm';
export type QuestionTrack = 'RPm';
export type DifficultyLevel = 'Easy' | 'Moderate' | 'Difficult';
export type ChoiceLetter = 'A' | 'B' | 'C' | 'D';
export type VerificationStatus = 'Verified' | 'Sample Content' | 'Requires Reference Verification';
export type FlagReason =
  | 'Incorrect answer'
  | 'Incorrect rationale'
  | 'Ambiguous question'
  | 'Typographical error'
  | 'Outdated information'
  | 'Duplicate question'
  | 'Other concern';
export type FlagStatus = 'Pending' | 'Under Review' | 'Resolved' | 'Rejected';

export const VALIDATION_LIMITS = {
  idRegex: /^[a-zA-Z0-9_-]+$/,
  usernameRegex: /^[a-zA-Z0-9_-]{3,30}$/,
  emailRegex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  usernameMin: 3,
  usernameMax: 30,
  displayNameMax: 80,
  questionTextMax: 3000,
  choiceMax: 800,
  rationaleMax: 4000,
  choiceExplanationMax: 1500,
  referencesMax: 1000,
  referenceSectionMax: 300,
  commentMax: 1500,
  adminNotesMax: 2000,
  noteContentMax: 5000,
  examTitleMax: 200,
  examDescMax: 1000,
  examInstructionsMax: 2000,
} as const;

export const FLAG_REASONS: FlagReason[] = [
  'Incorrect answer',
  'Incorrect rationale',
  'Ambiguous question',
  'Typographical error',
  'Outdated information',
  'Duplicate question',
  'Other concern',
];

export interface UserProfile {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  authProvider: 'google' | 'password';
  targetTrack: BleppTrack;
  accountStatus: 'active' | 'suspended';
  role: 'user' | 'admin';
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Question {
  questionId: string;
  track: QuestionTrack;
  subject: string;
  topic: string;
  difficulty: DifficultyLevel;
  questionText: string;
  choices: [string, string, string, string];
  correctAnswer: ChoiceLetter;
  rationale: string;
  choiceExplanations: Record<ChoiceLetter, string>;
  references: string;
  referenceSection: string;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MockExam {
  examId: string;
  title: string;
  description: string;
  track: BleppTrack;
  subjects: string[];
  questionIds: string[];
  durationMinutes: number;
  totalQuestions: number;
  instructions: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemoFallback?: boolean;
}

export interface SubjectBreakdownItem {
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  percentage: number;
}

export interface ExamAttempt {
  attemptId: string;
  userId: string;
  examId: string;
  examTitle: string;
  track: BleppTrack;
  answers: Record<string, ChoiceLetter | ''>;
  subjectBreakdown: Record<string, SubjectBreakdownItem>;
  score: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  durationSeconds: number;
  completedAt: unknown;
}

export interface Bookmark {
  bookmarkId: string;
  userId: string;
  questionId: string;
  subject: string;
  createdAt: unknown;
}

export interface FlagReport {
  flagId: string;
  userId: string;
  userEmail: string;
  questionId: string;
  subject: string;
  reason: FlagReason;
  comment: string;
  status: FlagStatus;
  adminNotes: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PersonalNote {
  noteId: string;
  userId: string;
  questionId: string;
  subject: string;
  content: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface StudyProgress {
  progressId: string;
  userId: string;
  questionId: string;
  subject: string;
  topic: string;
  selectedAnswer: ChoiceLetter;
  isCorrect: boolean;
  attempts: number;
  lastStudiedAt: unknown;
}
