import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { SAMPLE_MOCK_EXAMS, SAMPLE_QUESTIONS } from '../data/sampleQuestions';
import {
  BleppTrack,
  Bookmark,
  ChoiceLetter,
  ExamAttempt,
  FlagReason,
  FlagReport,
  FlagStatus,
  MockExam,
  PersonalNote,
  Question,
  StudyProgress,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/blepp';

function toMillis(val: unknown): number {
  if (!val) return 0;
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    return Number((val as { seconds: number }).seconds) * 1000;
  }
  if (val instanceof Date) return val.getTime();
  return 0;
}

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

export function makeDeterministicId(userId: string, itemId: string): string {
  const combined = `${userId}_${itemId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  return combined.slice(0, 128);
}

// --- Username & User Profile ---

export async function checkUsernameAvailable(username: string): Promise<boolean> {
  const normalized = username.trim().toLowerCase();
  if (!VALIDATION_LIMITS.usernameRegex.test(normalized)) return false;
  const path = `usernames/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', normalized));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfileWithUsername(params: {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  authProvider: 'google' | 'password';
  targetTrack: BleppTrack;
}): Promise<UserProfile> {
  const cleanUsername = sanitizeText(params.username, VALIDATION_LIMITS.usernameMax);
  const usernameLower = cleanUsername.toLowerCase();
  const cleanDisplayName = sanitizeText(
    params.displayName || cleanUsername,
    VALIDATION_LIMITS.displayNameMax
  );
  const cleanEmail = sanitizeText(params.email, 254);

  const batch = writeBatch(db);
  const usernameRef = doc(db, 'usernames', usernameLower);
  const userRef = doc(db, 'users', params.uid);

  batch.set(usernameRef, {
    uid: params.uid,
    username: cleanUsername,
    createdAt: serverTimestamp(),
  });

  const profilePayload = {
    uid: params.uid,
    email: cleanEmail,
    username: cleanUsername,
    displayName: cleanDisplayName,
    authProvider: params.authProvider,
    targetTrack: params.targetTrack,
    accountStatus: 'active' as const,
    role: 'user' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  batch.set(userRef, profilePayload);

  try {
    await batch.commit();
    const created = await getUserProfile(params.uid);
    return (
      created || {
        ...profilePayload,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function updateOwnUserProfile(
  uid: string,
  oldUsername: string,
  updates: {
    username: string;
    displayName: string;
    targetTrack: BleppTrack;
  }
): Promise<void> {
  const newUsername = sanitizeText(updates.username, VALIDATION_LIMITS.usernameMax);
  const newDisplayName = sanitizeText(updates.displayName, VALIDATION_LIMITS.displayNameMax);
  const oldLower = oldUsername.trim().toLowerCase();
  const newLower = newUsername.toLowerCase();

  try {
    if (oldLower !== newLower) {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'usernames', oldLower));
      batch.set(doc(db, 'usernames', newLower), {
        uid,
        username: newUsername,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid), {
        username: newUsername,
        displayName: newDisplayName,
        targetTrack: updates.targetTrack,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await updateDoc(doc(db, 'users', uid), {
        username: newUsername,
        displayName: newDisplayName,
        targetTrack: updates.targetTrack,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Questions & Mock Exams ---

export async function fetchActiveQuestions(): Promise<{
  questions: Question[];
  fromFirestore: boolean;
}> {
  const path = 'questions';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(500));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { questions: SAMPLE_QUESTIONS, fromFirestore: false };
    }
    const list = snap.docs
      .map((d) => d.data() as Question)
      .filter((item) => item.track === 'RPm');
    if (list.length === 0) {
      return { questions: SAMPLE_QUESTIONS, fromFirestore: false };
    }
    list.sort((a, b) => a.questionId.localeCompare(b.questionId));
    return { questions: list, fromFirestore: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchActiveMockExams(): Promise<{
  exams: MockExam[];
  fromFirestore: boolean;
}> {
  const path = 'mockExams';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return {
        exams: SAMPLE_MOCK_EXAMS.map((e) => ({ ...e, isDemoFallback: true })),
        fromFirestore: false,
      };
    }
    const list = snap.docs
      .map((d) => d.data() as MockExam)
      .filter((item) => item.track === 'RPm')
      .map((item) => ({
        ...item,
        durationMinutes: item.totalQuestions || item.questionIds.length,
      }));
    if (list.length === 0) {
      return {
        exams: SAMPLE_MOCK_EXAMS.map((e) => ({ ...e, isDemoFallback: true })),
        fromFirestore: false,
      };
    }
    list.sort((a, b) => a.title.localeCompare(b.title));
    return { exams: list, fromFirestore: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Study Progress ---

export async function fetchUserStudyProgress(userId: string): Promise<StudyProgress[]> {
  const path = 'studyProgress';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(500));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as StudyProgress);
    list.sort((a, b) => toMillis(b.lastStudiedAt) - toMillis(a.lastStudiedAt));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordStudyAnswer(
  userId: string,
  question: Question,
  selectedAnswer: ChoiceLetter
): Promise<StudyProgress> {
  const progressId = makeDeterministicId(userId, question.questionId);
  const path = `studyProgress/${progressId}`;
  const isCorrect = selectedAnswer === question.correctAnswer;

  try {
    const ref = doc(db, 'studyProgress', progressId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as StudyProgress;
      const nextAttempts = (existingData.attempts || 0) + 1;
      await updateDoc(ref, {
        subject: sanitizeText(question.subject, 120),
        topic: sanitizeText(question.topic, 160),
        selectedAnswer,
        isCorrect,
        attempts: nextAttempts,
        lastStudiedAt: serverTimestamp(),
      });
      return {
        ...existingData,
        selectedAnswer,
        isCorrect,
        attempts: nextAttempts,
        lastStudiedAt: new Date(),
      };
    } else {
      const payload = {
        progressId,
        userId,
        questionId: question.questionId,
        subject: sanitizeText(question.subject, 120),
        topic: sanitizeText(question.topic, 160),
        selectedAnswer,
        isCorrect,
        attempts: 1,
        lastStudiedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return { ...payload, lastStudiedAt: new Date() };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Bookmarks ---

export async function fetchUserBookmarks(userId: string): Promise<Bookmark[]> {
  const path = 'bookmarks';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(500));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as Bookmark);
    list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleUserBookmark(
  userId: string,
  question: Question,
  isCurrentlyBookmarked: boolean
): Promise<boolean> {
  const bookmarkId = makeDeterministicId(userId, question.questionId);
  const path = `bookmarks/${bookmarkId}`;
  try {
    const ref = doc(db, 'bookmarks', bookmarkId);
    if (isCurrentlyBookmarked) {
      await deleteDoc(ref);
      return false;
    } else {
      await setDoc(ref, {
        bookmarkId,
        userId,
        questionId: question.questionId,
        subject: sanitizeText(question.subject, 120),
        createdAt: serverTimestamp(),
      });
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Personal Notes ---

export async function fetchUserNotes(userId: string): Promise<PersonalNote[]> {
  const path = 'notes';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(500));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as PersonalNote);
    list.sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserNote(
  userId: string,
  question: Question,
  rawContent: string
): Promise<PersonalNote> {
  const noteId = makeDeterministicId(userId, question.questionId);
  const path = `notes/${noteId}`;
  const content = sanitizeText(rawContent, VALIDATION_LIMITS.noteContentMax);
  if (!content) {
    throw new Error('Note content cannot be empty.');
  }

  try {
    const ref = doc(db, 'notes', noteId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as PersonalNote;
      await updateDoc(ref, {
        content,
        subject: sanitizeText(question.subject, 120),
        updatedAt: serverTimestamp(),
      });
      return { ...existingData, content, updatedAt: new Date() };
    } else {
      const payload = {
        noteId,
        userId,
        questionId: question.questionId,
        subject: sanitizeText(question.subject, 120),
        content,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return { ...payload, createdAt: new Date(), updatedAt: new Date() };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserNote(userId: string, questionId: string): Promise<void> {
  const noteId = makeDeterministicId(userId, questionId);
  const path = `notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Flag Reports ---

export async function fetchUserFlags(userId: string): Promise<FlagReport[]> {
  const path = 'flags';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(100));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as FlagReport);
    list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitQuestionFlag(params: {
  userId: string;
  userEmail: string;
  question: Question;
  reason: FlagReason;
  comment: string;
}): Promise<FlagReport> {
  const flagId = sanitizeId(`flag_${params.userId.slice(0, 8)}_${Date.now()}`);
  const path = `flags/${flagId}`;
  const payload = {
    flagId,
    userId: params.userId,
    userEmail: sanitizeText(params.userEmail, 254),
    questionId: params.question.questionId,
    subject: sanitizeText(params.question.subject, 120),
    reason: params.reason,
    comment: sanitizeText(params.comment, VALIDATION_LIMITS.commentMax),
    status: 'Pending' as const,
    adminNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'flags', flagId), payload);
    return { ...payload, createdAt: new Date(), updatedAt: new Date() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Exam Attempts ---

export async function fetchUserExamAttempts(userId: string): Promise<ExamAttempt[]> {
  const path = 'examAttempts';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(100));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as ExamAttempt);
    list.sort((a, b) => toMillis(b.completedAt) - toMillis(a.completedAt));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveExamAttempt(
  attempt: Omit<ExamAttempt, 'attemptId' | 'completedAt'>
): Promise<ExamAttempt> {
  const attemptId = sanitizeId(`att_${attempt.userId.slice(0, 8)}_${Date.now()}`);
  const path = `examAttempts/${attemptId}`;
  const payload = {
    ...attempt,
    attemptId,
    examTitle: sanitizeText(attempt.examTitle, VALIDATION_LIMITS.examTitleMax),
    completedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'examAttempts', attemptId), payload);
    return { ...payload, completedAt: new Date() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Admin Operations ---

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    const list = snap.docs.map((d) => d.data() as UserProfile);
    list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserStatusAdmin(
  uid: string,
  accountStatus: 'active' | 'suspended',
  role: 'user' | 'admin'
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      accountStatus,
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserAttemptsAdmin(uid: string): Promise<ExamAttempt[]> {
  return fetchUserExamAttempts(uid);
}

export async function fetchAllQuestionsAdmin(): Promise<Question[]> {
  const path = 'questions';
  try {
    const snap = await getDocs(query(collection(db, path), limit(500)));
    const list = snap.docs.map((d) => d.data() as Question);
    list.sort((a, b) => a.questionId.localeCompare(b.questionId));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveQuestionAdmin(question: Question, isNew: boolean): Promise<void> {
  const cleanId = sanitizeId(question.questionId);
  const path = `questions/${cleanId}`;
  const payload = {
    questionId: cleanId,
    track: 'RPm' as const,
    subject: sanitizeText(question.subject, 120),
    topic: sanitizeText(question.topic, 160),
    difficulty: question.difficulty,
    questionText: sanitizeText(question.questionText, VALIDATION_LIMITS.questionTextMax),
    choices: question.choices.map((c) => sanitizeText(c, VALIDATION_LIMITS.choiceMax)) as [
      string,
      string,
      string,
      string,
    ],
    correctAnswer: question.correctAnswer,
    rationale: sanitizeText(question.rationale, VALIDATION_LIMITS.rationaleMax),
    choiceExplanations: {
      A: sanitizeText(question.choiceExplanations.A, VALIDATION_LIMITS.choiceExplanationMax),
      B: sanitizeText(question.choiceExplanations.B, VALIDATION_LIMITS.choiceExplanationMax),
      C: sanitizeText(question.choiceExplanations.C, VALIDATION_LIMITS.choiceExplanationMax),
      D: sanitizeText(question.choiceExplanations.D, VALIDATION_LIMITS.choiceExplanationMax),
    },
    references: sanitizeText(question.references || 'Pending reference', VALIDATION_LIMITS.referencesMax),
    referenceSection: sanitizeText(question.referenceSection || '', VALIDATION_LIMITS.referenceSectionMax),
    verificationStatus: question.verificationStatus,
    isActive: question.isActive,
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'questions', cleanId), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'questions', cleanId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteQuestionAdmin(questionId: string): Promise<void> {
  const path = `questions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'questions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllMockExamsAdmin(): Promise<MockExam[]> {
  const path = 'mockExams';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const list = snap.docs.map((d) => d.data() as MockExam);
    list.sort((a, b) => a.title.localeCompare(b.title));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMockExamAdmin(exam: MockExam, isNew: boolean): Promise<void> {
  const cleanId = sanitizeId(exam.examId);
  const path = `mockExams/${cleanId}`;
  const cleanQuestionIds = exam.questionIds.slice(0, 400).map(sanitizeId);
  const totalCount = cleanQuestionIds.length;
  const payload = {
    examId: cleanId,
    title: sanitizeText(exam.title, VALIDATION_LIMITS.examTitleMax),
    description: sanitizeText(exam.description, VALIDATION_LIMITS.examDescMax),
    track: 'RPm' as const,
    subjects: exam.subjects.slice(0, 10).map((s) => sanitizeText(s, 120)),
    questionIds: cleanQuestionIds,
    // Strictly enforce 1 minute per question
    durationMinutes: Math.max(1, totalCount),
    totalQuestions: totalCount,
    instructions: sanitizeText(exam.instructions, VALIDATION_LIMITS.examInstructionsMax),
    isActive: exam.isActive,
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'mockExams', cleanId), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'mockExams', cleanId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMockExamAdmin(examId: string): Promise<void> {
  const path = `mockExams/${examId}`;
  try {
    await deleteDoc(doc(db, 'mockExams', examId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllFlagsAdmin(): Promise<FlagReport[]> {
  const path = 'flags';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    const list = snap.docs.map((d) => d.data() as FlagReport);
    list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateFlagAdmin(
  flagId: string,
  status: FlagStatus,
  adminNotes: string
): Promise<void> {
  const path = `flags/${flagId}`;
  try {
    await updateDoc(doc(db, 'flags', flagId), {
      status,
      adminNotes: sanitizeText(adminNotes, VALIDATION_LIMITS.adminNotesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedSampleBankAdmin(): Promise<{ questionsSeeded: number; examsSeeded: number }> {
  try {
    const [existingQSnap, existingExamSnap] = await Promise.all([
      getDocs(query(collection(db, 'questions'), limit(500))),
      getDocs(query(collection(db, 'mockExams'), limit(100))),
    ]);

    const existingQIds = new Set(existingQSnap.docs.map((d) => d.id));
    const existingExamIds = new Set(existingExamSnap.docs.map((d) => d.id));
    const newQIdSet = new Set(SAMPLE_QUESTIONS.map((q) => q.questionId));
    const newExamIdSet = new Set(SAMPLE_MOCK_EXAMS.map((e) => e.examId));

    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

    // Clean obsolete RPsy or earlier 16-item demo records if present
    for (const qDoc of existingQSnap.docs) {
      const data = qDoc.data() as Partial<Question>;
      const isObsoleteDemo = !newQIdSet.has(qDoc.id) && data.verificationStatus === 'Sample Content';
      const isRpsy = String(data.track) === 'RPsy';
      if (isObsoleteDemo || isRpsy) {
        ops.push((b) => b.delete(doc(db, 'questions', qDoc.id)));
      }
    }

    const OBSOLETE_MOCK_IDS = new Set([
      'mock_rpm_comprehensive_demo',
      'mock_rpm_pa_focus_demo',
      'mock_rpm_core_triad_demo',
      'mock_rpsy_advanced_demo',
    ]);
    for (const eDoc of existingExamSnap.docs) {
      const data = eDoc.data() as Partial<MockExam>;
      if ((OBSOLETE_MOCK_IDS.has(eDoc.id) && !newExamIdSet.has(eDoc.id)) || String(data.track) === 'RPsy') {
        ops.push((b) => b.delete(doc(db, 'mockExams', eDoc.id)));
      }
    }

    let questionsSeeded = 0;
    for (const q of SAMPLE_QUESTIONS) {
      if (existingQIds.has(q.questionId)) {
        ops.push((b) =>
          b.update(doc(db, 'questions', q.questionId), {
            ...q,
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        ops.push((b) =>
          b.set(doc(db, 'questions', q.questionId), {
            ...q,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
      questionsSeeded += 1;
    }

    let examsSeeded = 0;
    for (const exam of SAMPLE_MOCK_EXAMS) {
      if (existingExamIds.has(exam.examId)) {
        ops.push((b) =>
          b.update(doc(db, 'mockExams', exam.examId), {
            ...exam,
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        ops.push((b) =>
          b.set(doc(db, 'mockExams', exam.examId), {
            ...exam,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
      examsSeeded += 1;
    }

    // Commit in chunks of 200 to stay safely within Firestore's 500-op batch limit
    const CHUNK_SIZE = 200;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const slice = ops.slice(i, i + CHUNK_SIZE);
      for (const applyOp of slice) {
        applyOp(batch);
      }
      await batch.commit();
    }

    return { questionsSeeded, examsSeeded };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'questions/seed');
  }
}
