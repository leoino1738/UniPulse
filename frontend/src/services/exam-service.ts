import axios from 'axios';

const api = axios.create({ withCredentials: true });

export type ExamSubmissionStatus = 'submitted' | 'marked' | 'failed';

export interface ExamSubmissionResponse {
  submission_id: number;
  paper_id: number;
  submitted_at: string;
  status: ExamSubmissionStatus;
  score: number | null;
  marking_result: Record<string, unknown> | null;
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

export interface PaperSummary {
  paper_id: number;
  exam_config_id: number;
  paper_number: number;
  created_at: string;
  total_questions: number;
  submission?: ExamSubmissionResponse | null;
}

export async function createExamConfig(data: {
  course_id: number;
  name: string;
  total_marks?: number;
  duration_minutes?: number;
  sections: { name: string; question_type: string; marks: number; question_count: number }[];
}): Promise<ExamConfigSummary> {
  const res = await api.post('/api/exams/config', data);
  return res.data;
}

export async function listExamConfigs(courseId?: number): Promise<ExamConfigSummary[]> {
  const url = courseId ? `/api/exams/config/${courseId}` : '/api/exams/config';
  const res = await api.get(url);
  return Array.isArray(res.data) ? res.data : [res.data];
}

export async function generatePaper(configId: number): Promise<Record<string, unknown>> {
  const res = await api.post(`/api/exams/${configId}/generate`);
  return res.data;
}

export async function listPapers(configId: number): Promise<PaperSummary[]> {
  const res = await api.get(`/api/exams/${configId}/papers`);
  return res.data;
}

export async function getPaperDetail(paperId: number): Promise<Record<string, unknown>> {
  const res = await api.get(`/api/exams/paper/${paperId}`);
  return res.data;
}
