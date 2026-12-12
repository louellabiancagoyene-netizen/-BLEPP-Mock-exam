import { ChoiceLetter, DifficultyLevel, Question } from '../../types/blepp';

export interface QuestionTupleInput {
  id: string;
  topic: string;
  difficulty: DifficultyLevel;
  questionText: string;
  choices: [string, string, string, string];
  correctAnswer: ChoiceLetter;
  rationale: string;
  choiceExplanations: [string, string, string, string];
  references: string;
  referenceSection: string;
}

export function buildRpmQuestion(subject: string, item: QuestionTupleInput): Question {
  return {
    questionId: item.id,
    track: 'RPm',
    subject,
    topic: item.topic,
    difficulty: item.difficulty,
    questionText: item.questionText,
    choices: item.choices,
    correctAnswer: item.correctAnswer,
    rationale: item.rationale,
    choiceExplanations: {
      A: item.choiceExplanations[0],
      B: item.choiceExplanations[1],
      C: item.choiceExplanations[2],
      D: item.choiceExplanations[3],
    },
    references: item.references,
    referenceSection: item.referenceSection,
    verificationStatus: 'Sample Content',
    isActive: true,
  };
}
