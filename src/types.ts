export type SubjectId = 'ECON_HL' | 'MATH_AI_HL' | 'CHEM_HL' | 'ESS_SL' | 'FRENCH_SL' | 'ENGLISH_SL';

export interface Subject {
  id: SubjectId;
  name: string;
  level: 'HL' | 'SL';
  color: string;
}

export interface Topic {
  id: string;
  subjectId: SubjectId;
  title: string;
  completed: boolean;
}

export interface StudyBlock {
  id: string;
  day: string; // ISO date string
  subjectId: SubjectId;
  topicId?: string;
  startTime: string; // "17:00"
  endTime: string; // "19:00"
}

export interface ExamEvent {
  date: string; // ISO date
  subjectId?: SubjectId;
  title: string;
  session: 'Morning' | 'Afternoon';
  duration: string;
}
