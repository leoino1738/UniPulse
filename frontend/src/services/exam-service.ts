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
