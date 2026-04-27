import { Subject, ExamEvent } from './types';

export const SUBJECT_MAP: Record<string, Subject> = {
  ECON_HL: { id: 'ECON_HL', name: 'Economics', level: 'HL', color: '#10b981' }, // Emerald
  MATH_AI_HL: { id: 'MATH_AI_HL', name: 'Maths AI', level: 'HL', color: '#6366f1' }, // Indigo
  CHEM_HL: { id: 'CHEM_HL', name: 'Chemistry', level: 'HL', color: '#f59e0b' }, // Amber
  ESS_SL: { id: 'ESS_SL', name: 'ESS', level: 'SL', color: '#0ea5e9' }, // Sky
  FRENCH_SL: { id: 'FRENCH_SL', name: 'French', level: 'SL', color: '#ec4899' }, // Pink
  ENGLISH_SL: { id: 'ENGLISH_SL', name: 'English', level: 'SL', color: '#8b5cf6' }, // Violet
};

export const EXAMS: ExamEvent[] = [
  { date: '2026-05-22', title: 'English A SL', session: 'Afternoon', duration: '1h 15' },
  { date: '2026-05-26', subjectId: 'ESS_SL', title: 'ESS SL', session: 'Morning', duration: '2h' },
  { date: '2026-05-26', subjectId: 'FRENCH_SL', title: 'French B SL Writing', session: 'Afternoon', duration: '1h 15' },
  { date: '2026-05-27', subjectId: 'CHEM_HL', title: 'Chemistry HL', session: 'Afternoon', duration: '2h 30' },
  { date: '2026-05-28', subjectId: 'FRENCH_SL', title: 'French B SL Reading', session: 'Morning', duration: '1h' },
  { date: '2026-05-29', subjectId: 'MATH_AI_HL', title: 'Maths A&I HL', session: 'Morning', duration: '2h 30' },
  { date: '2026-05-29', subjectId: 'ECON_HL', title: 'Economics HL', session: 'Afternoon', duration: '2h 30' },
];

export const SPECIAL_DATES = [
  { date: '2026-05-01', title: 'Public Holiday', type: 'holiday' },
  { date: '2026-05-08', title: 'Econ HL Assessment & English Mock', type: 'assessment' },
  { date: '2026-05-25', title: 'Public Holiday', type: 'holiday' },
];
