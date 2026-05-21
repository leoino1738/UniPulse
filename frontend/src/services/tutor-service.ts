import axios from 'axios';

export type TutorStyle = 'helpful' | 'direct' | 'genz' | 'socratic';

export interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface TutorAttachment {
  file_name: string;
  mime_type: string;
  data_base64: string;
}

export interface TutorChatRequest {
  course_id: number;
  message: string;
  style: TutorStyle;
  history: TutorMessage[];
  session_id?: number | null;
  attachment?: TutorAttachment | null;
}

export interface TutorSource {
  material_id: number;
  title: string;
  file_type: string;
  excerpt: string | null;
}

export interface TutorChatResponse {
  session_id: number;
  session_title: string;
  course_id: number;
  course_code: string;
  course_name: string;
  style: TutorStyle;
  answer: string;
  sources: TutorSource[];
  suggested_prompts: string[];
  used_course_context: boolean;
}

export interface TutorSessionSummary {
  id: number;
  course_id: number;
  course_code: string;
  course_name: string;
  title: string;
  style: TutorStyle;
  created_at: string;
  updated_at: string;
  last_message_at: string;
  message_count: number;
}

export interface TutorSessionMessage {
  role: 'user' | 'assistant';
  content: string;
  sources: TutorSource[];
  created_at: string;
}

export interface TutorSessionDetail extends TutorSessionSummary {
  messages: TutorSessionMessage[];
}

export interface TutorCreateSessionRequest {
  course_id: number;
  title?: string | null;
  style?: TutorStyle;
}

const api = axios.create({ withCredentials: true });

export async function chatWithTutor(data: TutorChatRequest): Promise<TutorChatResponse> {
  const res = await api.post('/api/tutor/chat', data);
  return res.data;
}

export async function listTutorSessions(courseId: number): Promise<TutorSessionSummary[]> {
  const res = await api.get('/api/tutor/sessions', { params: { course_id: courseId } });
  return res.data;
}

export async function getTutorSession(sessionId: number): Promise<TutorSessionDetail> {
  const res = await api.get(`/api/tutor/sessions/${sessionId}`);
  return res.data;
}

export async function createTutorSession(data: TutorCreateSessionRequest): Promise<TutorSessionDetail> {
  const res = await api.post('/api/tutor/sessions', data);
  return res.data;
}

export async function deleteTutorSession(sessionId: number): Promise<void> {
  await api.delete(`/api/tutor/sessions/${sessionId}`);
}
