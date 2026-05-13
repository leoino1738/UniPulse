import axios from 'axios';
import type { ProcessingStatus } from './content-service';

const api = axios.create({ withCredentials: true });

export interface Course {
  id: number;
  name: string;
  code: string;
  university: string;
  semester: string;
  owner_id: number;
}

export interface CourseMaterial {
  id: number;
  title: string;
  file_type: string;
  processing_status: ProcessingStatus;
  created_at: string;
  error_message?: string | null;
}

export interface CreateCourseRequest {
  name: string;
  code: string;
  university: string;
  semester: string;
}

export interface CourseMaterialSummary {
  id: number;
  title: string;
  file_type: string;
  processing_status: ProcessingStatus;
  created_at: string;
}

export interface CourseUnit {
  id: number;
  course_id: number;
  name: string;
  order: number;
  description: string | null;
}

export interface CourseUnitDetail {
  id: number;
  name: string;
  order: number;
  description: string | null;
  materials: CourseMaterialSummary[];
}

export interface CourseDetail extends Course {
  units: CourseUnitDetail[];
  materials: CourseMaterialSummary[];
}

export interface CreateCourseUnitRequest {
  name: string;
  order: number;
  description?: string | null;
}

export interface CalendarEvent {
  id: number;
  user_id: number;
  course_id: number | null;
  title: string;
  event_type: string;
  date: string;
  end_date: string | null;
  all_day: boolean;
  notes: string | null;
  created_at: string;
}

export interface CreateCalendarEventRequest {
  title: string;
  event_type: string;
  date: string;
  end_date?: string;
  all_day?: boolean;
  course_id?: number;
  notes?: string;
}

export interface GeneratedQuestion {
  id: number;
  question_text: string;
  question_type: string;
  difficulty: string;
  options: string[] | null;
  correct_answer: string;
  explanation: string | null;
  source_material_title: string;
  unit: string | null;
}

export interface GenerateQuestionsRequest {
  course_id: number;
  source_material_id: number;
  count: number;
  difficulty: 'easy' | 'medium' | 'hard';
  question_types: string[];
}

export interface GenerateQuestionsResponse {
  questions: GeneratedQuestion[];
  count: number;
  discarded: number;
}

export interface AttemptRequest {
  question_id: number;
  answer_text: string;
}

export interface AttemptResponse {
  id: number;
  score: number | null;
  feedback: string | null;
  correct_answer: string;
  explanation: string | null;
}

export async function listCourses(): Promise<Course[]> {
  const res = await api.get('/api/courses/');
  return res.data;
}

export async function createCourse(data: CreateCourseRequest): Promise<Course> {
  const res = await api.post('/api/courses/', data);
  return res.data;
}

export async function getCourseDetail(courseId: number): Promise<CourseDetail> {
  const res = await api.get(`/api/courses/${courseId}`);
  return res.data;
}

export async function createCourseUnit(courseId: number, data: CreateCourseUnitRequest): Promise<CourseUnit> {
  const res = await api.post(`/api/courses/${courseId}/units`, data);
  return res.data;
}

export async function getCourseMaterials(courseId: number): Promise<CourseMaterial[]> {
  const res = await api.get(`/api/content/course/${courseId}`);
  return res.data;
}

export async function listCalendarEvents(): Promise<CalendarEvent[]> {
  const res = await api.get('/api/calendar/');
  return res.data;
}

export async function createCalendarEvent(data: CreateCalendarEventRequest): Promise<CalendarEvent> {
  const res = await api.post('/api/calendar/', data);
  return res.data;
}

export async function deleteCalendarEvent(eventId: number): Promise<void> {
  await api.delete(`/api/calendar/${eventId}`);
}

export async function generateQuestions(data: GenerateQuestionsRequest): Promise<GenerateQuestionsResponse> {
  const res = await api.post('/api/study/questions/generate', data);
  return res.data;
}

export async function listQuestions(courseId: number): Promise<GenerateQuestionsResponse> {
  const res = await api.get(`/api/study/questions/${courseId}`);
  return res.data;
}

export async function submitAttempt(data: AttemptRequest): Promise<AttemptResponse> {
  const res = await api.post('/api/study/questions/attempt', data);
  return res.data;
}

export interface FeedbackCriterion {
<<<<<<< Updated upstream
  criterion: string;
  score: number;
  comments: string;
  suggestions: string | null;
}

export interface FeedbackResponse {
  submission_id: number;
  overall_score: number;
  overall_comments: string;
  criteria: FeedbackCriterion[];
}

export interface SubmissionWithFeedback {
  submission_id: number;
  course_id: number;
  title: string;
  text_content: string;
  overall_score: number | null;
  overall_comments: string | null;
  criteria: FeedbackCriterion[];
}

export async function submitForMarking(data: {
  course_id: number;
  title: string;
  text_content: string;
}): Promise<FeedbackResponse> {
  const form = new FormData();
  form.append('course_id', String(data.course_id));
  form.append('title', data.title);
  form.append('text_content', data.text_content);
  const res = await api.post('/api/feedback/submit', form);
  return res.data;
}

export async function getFeedback(submissionId: number): Promise<FeedbackResponse> {
  const res = await api.get(`/api/feedback/${submissionId}`);
  return res.data;
}

export async function listAllSubmissions(): Promise<SubmissionWithFeedback[]> {
  const res = await api.get('/api/feedback/all');
  return res.data;
}
=======
    criterion: string;
    score: number;
    comments: string;
    suggestions: string | null;
  }
  
  export interface FeedbackResponse {
    submission_id: number;
    overall_score: number;
    overall_comments: string;
    criteria: FeedbackCriterion[];
  }
  
  export async function submitForMarking(data: {
    course_id: number;
    title: string;
    text_content: string;
  }): Promise<FeedbackResponse> {
    const form = new FormData();
    form.append('course_id', String(data.course_id));
    form.append('title', data.title);
    form.append('text_content', data.text_content);
    const res = await api.post('/api/feedback/submit', form);
    return res.data;
  }
  
  export async function getFeedback(submissionId: number): Promise<FeedbackResponse> {
    const res = await api.get(`/api/feedback/${submissionId}`);
    return res.data;
  }

  export interface SubmissionWithFeedback {
    submission_id: number;
    course_id: number;
    title: string;
    text_content: string;
    overall_score: number | null;
    overall_comments: string | null;
    criteria: FeedbackCriterion[];
  }
  
  export async function listAllSubmissions(): Promise<SubmissionWithFeedback[]> {
    const res = await api.get('/api/feedback/all');
    return res.data;
  }
>>>>>>> Stashed changes
