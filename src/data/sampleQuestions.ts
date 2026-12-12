import { MockExam, Question } from '../types/blepp';
import { ABN_QUESTIONS } from './questions/abnQuestions';
import { DEV_QUESTIONS } from './questions/devQuestions';
import { IO_QUESTIONS } from './questions/ioQuestions';
import { PA_QUESTIONS } from './questions/paQuestions';

/**
 * 280 original Psychometrician (RPm) practice questions (70 per official subject)
 * aligned with PRC Board of Psychology Resolution No. 02 (s. 2023), RA 10029, RA 11036,
 * DOLE DO 208-20, PAP Code of Ethics, and standard Philippine psychology textbooks.
 * Clearly labeled as Sample Content pending official 2027 PRC BLEPP announcements.
 */
export const SAMPLE_QUESTIONS: Question[] = [
  ...PA_QUESTIONS,
  ...DEV_QUESTIONS,
  ...ABN_QUESTIONS,
  ...IO_QUESTIONS,
];

const PA_IDS = PA_QUESTIONS.map((q) => q.questionId);
const DEV_IDS = DEV_QUESTIONS.map((q) => q.questionId);
const ABN_IDS = ABN_QUESTIONS.map((q) => q.questionId);
const IO_IDS = IO_QUESTIONS.map((q) => q.questionId);

const WEIGHTED_100_IDS = [
  ...PA_IDS.slice(0, 40),
  ...DEV_IDS.slice(0, 20),
  ...ABN_IDS.slice(0, 20),
  ...IO_IDS.slice(0, 20),
];

const ALL_280_IDS = [...PA_IDS, ...DEV_IDS, ...ABN_IDS, ...IO_IDS];

export const SAMPLE_MOCK_EXAMS: MockExam[] = [
  {
    examId: 'mock_rpm_weighted_100',
    title: 'RPm PRC-Weighted Board Simulation (100 Items)',
    description:
      'Full 4-subject Psychometrician simulation reflecting the Enhanced TOS subject weights: Psychological Assessment (40%), Developmental (20%), Abnormal (20%), and I-O Psychology (20%). Timed strictly at 1 minute per question.',
    track: 'RPm',
    subjects: [
      'Psychological Assessment',
      'Developmental Psychology',
      'Abnormal Psychology',
      'Industrial-Organizational Psychology',
    ],
    questionIds: WEIGHTED_100_IDS,
    durationMinutes: WEIGHTED_100_IDS.length,
    totalQuestions: WEIGHTED_100_IDS.length,
    instructions:
      'Provisional PRC-aligned RPm Mock Exam (Resolution No. 02, s. 2023). You have 1 minute per question (100 minutes total). Select the best answer (A, B, C, or D). You may mark items for review and navigate freely before submitting; the exam submits automatically at 00:00.',
    isActive: true,
  },
  {
    examId: 'mock_rpm_full_280',
    title: 'RPm Complete 280-Item Mastery Marathon',
    description:
      'Comprehensive assessment spanning all 70 questions from each of the 4 RPm board subjects (280 items total). Timed at 1 minute per question (280 minutes).',
    track: 'RPm',
    subjects: [
      'Psychological Assessment',
      'Developmental Psychology',
      'Abnormal Psychology',
      'Industrial-Organizational Psychology',
    ],
    questionIds: ALL_280_IDS,
    durationMinutes: ALL_280_IDS.length,
    totalQuestions: ALL_280_IDS.length,
    instructions:
      'Full 280-item endurance mock examination timed at 1 minute per question (280 minutes total). Rationales and choice-by-choice explanations unlock immediately upon submission.',
    isActive: true,
  },
  {
    examId: 'mock_rpm_pa_70',
    title: 'Psychological Assessment Subject Mock (70 Items)',
    description:
      'Complete 70-item subject exam covering reliability, validity, norms, item analysis, intelligence/personality testing, and RA 10029 & PAP Ethics (40% RPm board weight). Timed at 70 minutes.',
    track: 'RPm',
    subjects: ['Psychological Assessment'],
    questionIds: PA_IDS,
    durationMinutes: PA_IDS.length,
    totalQuestions: PA_IDS.length,
    instructions:
      'Timed 70-question Psychological Assessment mock exam (1 minute per question; 70 minutes total). Passing benchmark: 75.00% overall, minimum 60.00% subject floor.',
    isActive: true,
  },
  {
    examId: 'mock_rpm_dev_70',
    title: 'Developmental Psychology Subject Mock (70 Items)',
    description:
      'Complete 70-item subject exam covering developmental theories, infancy through late adulthood, and Filipino family/Sikolohiyang Filipino contexts (20% RPm board weight). Timed at 70 minutes.',
    track: 'RPm',
    subjects: ['Developmental Psychology'],
    questionIds: DEV_IDS,
    durationMinutes: DEV_IDS.length,
    totalQuestions: DEV_IDS.length,
    instructions:
      'Timed 70-question Developmental Psychology mock exam (1 minute per question; 70 minutes total). Review detailed rationales immediately after submission.',
    isActive: true,
  },
  {
    examId: 'mock_rpm_abn_70',
    title: 'Abnormal Psychology Subject Mock (70 Items)',
    description:
      'Complete 70-item subject exam covering DSM-5-TR classification, mood/anxiety/trauma disorders, psychotic/neurodevelopmental conditions, personality disorders, and RA 11036 (20% RPm board weight). Timed at 70 minutes.',
    track: 'RPm',
    subjects: ['Abnormal Psychology'],
    questionIds: ABN_IDS,
    durationMinutes: ABN_IDS.length,
    totalQuestions: ABN_IDS.length,
    instructions:
      'Timed 70-question Abnormal Psychology mock exam (1 minute per question; 70 minutes total). Includes Philippine Mental Health Act (RA 11036) compliance items.',
    isActive: true,
  },
  {
    examId: 'mock_rpm_io_70',
    title: 'Industrial-Organizational Psychology Subject Mock (70 Items)',
    description:
      'Complete 70-item subject exam covering job analysis, selection, BARS/training evaluation, work motivation, leadership, and DOLE DO 208-20 workplace wellness (20% RPm board weight). Timed at 70 minutes.',
    track: 'RPm',
    subjects: ['Industrial-Organizational Psychology'],
    questionIds: IO_IDS,
    durationMinutes: IO_IDS.length,
    totalQuestions: IO_IDS.length,
    instructions:
      'Timed 70-question Industrial-Organizational Psychology mock exam (1 minute per question; 70 minutes total).',
    isActive: true,
  },
];
