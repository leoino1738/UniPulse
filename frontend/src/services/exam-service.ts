import axios from 'axios';

const api = axios.create({ withCredentials: true });

export type ExamSubmissionStatus = 'submitted' | 'marked' | 'failed';

export interface ExamSubmissionResponse {
  submission_id: number;
  paper_id: number;
  submitted_at: string;
  status: ExamSubmissionStatus;
  score: number | null;
  marking_result: MarkingResult | null;
  marked_at: string | null;
}

export async function submitExamPaper(
  paperId: number,
  answers: Record<string, Record<string, string>>,
): Promise<ExamSubmissionResponse> {
  const res = await api.post(`/api/exams/paper/${paperId}/submit`, { answers });
  return res.data;
}

export async function getExamSubmission(
  paperId: number,
): Promise<ExamSubmissionResponse | null> {
  try {
    const res = await api.get(`/api/exams/paper/${paperId}/submission`);
    return res.data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      return null;
    }
    throw err;
  }
}

export interface QuestionResult {
  question_id: number | null;
  question_text: string;
  question_type: string;
  marks_available: number;
  marks_awarded: number;
  score_percentage: number;
  student_answer: string;
  model_answer_shown: string;
  feedback: string;
  detail: Record<string, unknown> | null;
}

export interface MarkingResult {
  submission_id: number;
  total_marks_awarded: number;
  total_marks_available: number;
  score_percentage: number;
  grade: string;
  question_results: QuestionResult[];
  marked_at: string;
}

export async function markExamSubmission(submissionId: number): Promise<MarkingResult> {
  const res = await api.post(`/api/exams/submission/${submissionId}/mark`);
  return res.data;
}

export async function getMarkingResult(submissionId: number): Promise<MarkingResult> {
  const res = await api.get(`/api/exams/submission/${submissionId}`);
  return res.data;
}

// ── Exam config & paper management ──────────────────────────────────────────

export interface ExamConfigSummary {
  id: number;
  course_id: number;
  name: string;
  total_marks: number;
  duration_minutes: number;
  status: string;
  created_at: string;
}

export interface ExamConfigSectionInput {
  name: string;
  instructions?: string;
  question_type: 'MC' | 'SHORT_ANSWER' | 'ESSAY' | 'multiple_choice' | 'short_answer' | 'essay';
  marks: number;
  question_count: number;
  weight?: number;
  topic_ids?: number[];
}

export interface CreateExamConfigInput {
  course_id: number;
  name: string;
  total_marks?: number;
  duration_minutes?: number;
  difficulty_mix?: { easy: number; medium: number; hard: number };
  sections: ExamConfigSectionInput[];
}

export interface PaperSummary {
  paper_id: number;
  exam_config_id: number;
  paper_number: number;
  created_at: string;
  duration_minutes: number;
  total_questions: number;
  submission?: ExamSubmissionResponse | null;
}

export interface ExamPaperQuestion {
  id: number | null;
  question_text: string;
  question_type: 'multiple_choice' | 'short_answer' | 'essay' | string;
  difficulty: 'easy' | 'medium' | 'hard' | string;
  options?: string[] | null;
  correct_answer?: string | null;
  explanation?: string | null;
  marks: number;
}

export interface ExamPaperSection {
  section_id: number;
  name: string;
  instructions: string;
  question_type: 'MC' | 'SHORT_ANSWER' | 'ESSAY' | string;
  marks: number;
  questions: ExamPaperQuestion[];
}

export interface ExamPaperCoverage {
  total_questions: number;
  topics_available: number;
  sections: number;
}

export interface ExamPaperDetail {
  paper_id: number;
  exam_config_id: number;
  paper_number: number;
  created_at: string;
  exam_id: number;
  name: string;
  total_marks: number;
  duration_minutes: number;
  sections: ExamPaperSection[];
  coverage: ExamPaperCoverage;
}

export async function createExamConfig(data: CreateExamConfigInput): Promise<ExamConfigSummary> {
  const res = await api.post('/api/exams/config', data);
  return res.data;
}

export async function listExamConfigs(courseId?: number): Promise<ExamConfigSummary[]> {
  const url = courseId ? `/api/exams/config/${courseId}` : '/api/exams/config';
  const res = await api.get(url);
  return Array.isArray(res.data) ? res.data : [res.data];
}

export async function generatePaper(configId: number): Promise<ExamPaperDetail> {
  const res = await api.post(`/api/exams/${configId}/generate`);
  return res.data;
}

export async function listPapers(configId: number): Promise<PaperSummary[]> {
  const res = await api.get(`/api/exams/${configId}/papers`);
  return res.data;
}

export async function getPaperDetail(paperId: number): Promise<ExamPaperDetail> {
  const res = await api.get(`/api/exams/paper/${paperId}`);
  return res.data;
}
