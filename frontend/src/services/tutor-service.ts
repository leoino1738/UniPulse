import axios from 'axios';

export type TutorStyle = 'helpful' | 'direct' | 'genz' | 'socratic';

export interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface TutorChatRequest {
  course_id: number;
  message: string;
  style: TutorStyle;
  history: TutorMessage[];
}

export interface TutorSource {
  material_id: number;
  title: string;
  file_type: string;
  excerpt: string | null;
}

export interface TutorChatResponse {
  course_id: number;
  course_code: string;
  course_name: string;
  style: TutorStyle;
  answer: string;
  sources: TutorSource[];
  suggested_prompts: string[];
  used_course_context: boolean;
}

const api = axios.create({ withCredentials: true });

export async function chatWithTutor(data: TutorChatRequest): Promise<TutorChatResponse> {
  const res = await api.post('/api/tutor/chat', data);
  return res.data;
}
