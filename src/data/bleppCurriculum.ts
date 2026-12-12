import { BleppTrack } from '../types/blepp';

export interface SubjectSpec {
  id: string;
  name: string;
  track: BleppTrack;
  weightPercent: number;
  description: string;
  topics: {
    id: string;
    name: string;
    summary: string;
  }[];
}

export const BLEPP_PROVISIONAL_NOTICE = {
  title: 'Provisional 2027 Psychometrician (RPm) Syllabus Alignment',
  body: 'Subject weights and competencies follow PRC Board of Psychology Resolution No. 02, Series of 2023 (Enhanced Table of Specifications under R.A. 10029) as a provisional reference pending official 2027 PRC BLEPP announcements. This platform is an independent educational reviewer and is not officially affiliated with or endorsed by the Professional Regulation Commission (PRC).',
  passingRule: 'PRC Passing Standard: General Weighted Average of at least 75.00% with no subject rating below 60.00%.',
  difficultyDistribution: 'Official Enhanced TOS Difficulty Blueprint: 30% Easy · 40% Moderate · 30% Difficult',
};

export const BLEPP_SUBJECTS: SubjectSpec[] = [
  {
    id: 'rpm-psych-assessment',
    name: 'Psychological Assessment',
    track: 'RPm',
    weightPercent: 40,
    description:
      'Psychometric foundations, test construction and standardization, reliability and validity, administration, scoring, and ethical standards under RA 10029 and the PAP Code of Ethics.',
    topics: [
      {
        id: 'pa-norms-reliability-validity',
        name: 'Reliability, Validity & Norms',
        summary: 'Classical test theory, standard error of measurement, Cronbach alpha, construct/criterion validity, and norm referencing.',
      },
      {
        id: 'pa-test-construction',
        name: 'Test Construction & Item Analysis',
        summary: 'Item difficulty index, discrimination index, scaling methods, and standardization procedures.',
      },
      {
        id: 'pa-intelligence-personality',
        name: 'Intelligence & Objective Personality Testing',
        summary: 'Administration, scoring, and objective interpretation of standardized cognitive, aptitude, and personality instruments.',
      },
      {
        id: 'pa-ethics-ra10029',
        name: 'RA 10029 & PAP Code of Ethics in Assessment',
        summary: 'Scope of practice of Registered Psychometricians, informed consent, test security, and confidentiality.',
      },
    ],
  },
  {
    id: 'rpm-developmental-psych',
    name: 'Developmental Psychology',
    track: 'RPm',
    weightPercent: 20,
    description:
      'Lifespan human development from conception through late adulthood, integrating biological, cognitive, socio-emotional, and Filipino cultural perspectives.',
    topics: [
      {
        id: 'dev-theories',
        name: 'Classical & Contemporary Developmental Theories',
        summary: 'Piaget, Vygotsky, Erikson, Kohlberg, Bowlby, and Bronfenbrenner bioecological systems.',
      },
      {
        id: 'dev-infancy-childhood',
        name: 'Infancy, Early & Middle Childhood',
        summary: 'Attachment, executive functioning, language acquisition, and early socio-emotional regulation.',
      },
      {
        id: 'dev-adolescence-adulthood',
        name: 'Adolescence, Adulthood & Aging',
        summary: 'Identity formation, emerging adulthood, psychosocial transitions, and late-life cognitive trajectories.',
      },
      {
        id: 'dev-filipino-context',
        name: 'Filipino Family & Cultural Contexts',
        summary: 'Sikolohiyang Filipino concepts (kapwa, pakikipagkapwa, hiya, utang na loob) across lifespan development.',
      },
    ],
  },
  {
    id: 'rpm-abnormal-psych',
    name: 'Abnormal Psychology',
    track: 'RPm',
    weightPercent: 20,
    description:
      'Paradigms of psychopathology, DSM-5-TR diagnostic criteria, differential symptom recognition, etiology, and culturally sensitive case understanding.',
    topics: [
      {
        id: 'abn-foundations-dsm',
        name: 'Foundations & Classification (DSM-5-TR)',
        summary: 'Criteria of abnormality, biopsychosocial paradigms, and categorical vs. dimensional classification.',
      },
      {
        id: 'abn-anxiety-mood-trauma',
        name: 'Anxiety, Mood & Trauma-Related Disorders',
        summary: 'Major depressive, bipolar, panic, generalized anxiety, OCD, and PTSD diagnostic distinctions.',
      },
      {
        id: 'abn-psychotic-neurodev',
        name: 'Schizophrenia Spectrum & Neurodevelopmental Disorders',
        summary: 'Positive/negative symptoms, brief psychotic vs. schizophreniform timelines, ASD, and ADHD.',
      },
      {
        id: 'abn-personality-legal',
        name: 'Personality Disorders & Philippine Mental Health Act (RA 11036)',
        summary: 'Clusters A, B, and C personality patterns and rights-based mental health care in the Philippines.',
      },
    ],
  },
  {
    id: 'rpm-io-psych',
    name: 'Industrial-Organizational Psychology',
    track: 'RPm',
    weightPercent: 20,
    description:
      'Personnel selection, job analysis, performance appraisal, training, work motivation, leadership, organizational development, and occupational well-being.',
    topics: [
      {
        id: 'io-job-analysis-selection',
        name: 'Job Analysis & Personnel Selection',
        summary: 'KSAOs, structured interviews, work samples, adverse impact, and Philippine labor compliance.',
      },
      {
        id: 'io-performance-training',
        name: 'Performance Management & Training',
        summary: 'BARS, 360-degree feedback, rater errors, ADDIE model, and Kirkpatrick training evaluation.',
      },
      {
        id: 'io-motivation-leadership',
        name: 'Work Motivation, Attitudes & Leadership',
        summary: 'Expectancy, equity, goal-setting theories, organizational commitment, and transformational leadership.',
      },
      {
        id: 'io-wellbeing-culture',
        name: 'Organizational Culture & Occupational Health',
        summary: 'Job demands-resources model, burnout prevention, work-life balance, and DOLE Mental Health Guidelines.',
      },
    ],
  },
];

export function getSubjectsByTrack(_track?: BleppTrack): SubjectSpec[] {
  return BLEPP_SUBJECTS;
}

export function getAllSubjectNames(): string[] {
  return BLEPP_SUBJECTS.map((s) => s.name);
}
