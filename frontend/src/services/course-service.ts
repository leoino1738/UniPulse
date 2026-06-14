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
  source_slide_numbers: number[] | null;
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

export interface AttemptHistoryItem {
  attempt_id: number;
  question_id: number;
  question_text: string;
  question_type: string;
  answer_text: string;
  correct_answer: string | null;
  score: number | null;
  feedback: string | null;
  source_material_title: string | null;
  created_at: string;
}

export interface AttemptHistoryResponse {
  attempts: AttemptHistoryItem[];
  count: number;
}

export interface FeedbackCriterion {
  criterion: string;
  score: number;
  comments: string;
  suggestions: string | null;
}

export interface FeedbackResponse {
  submission_id: number;
  overall_score: number;
  overall_grade: string | null;
  overall_comments: string;
  criteria: FeedbackCriterion[];
}

export interface InlineHighlight {
  passage_text: string;
  feedback: string;
  suggested_rewrite?: string;
}


export interface SubmissionWithFeedback {
  submission_id: number;
  course_id: number;
  title: string;
  text_content: string | undefined;
  overall_score: number | null;
  overall_grade: string | null;
  overall_comments: string | null;
  criteria: FeedbackCriterion[];
  strengths?: string[];
  improvements?: string[];
  next_steps?: string[];
  highlights?: InlineHighlight[];
  created_at?: string;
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

export async function getAttemptHistory(courseId: number): Promise<AttemptHistoryItem[]> {
  const res = await api.get<AttemptHistoryResponse>(`/api/study/questions/attempts/${courseId}`);
  return res.data.attempts;
}

export async function submitForMarking(data: {
  course_id: number;
  title: string;
  text_content?: string;
  file?: File;
  rubric?: string;
}): Promise<FeedbackResponse> {
  const form = new FormData();
  form.append('course_id', String(data.course_id));
  form.append('title', data.title);
  if (data.text_content) form.append('text_content', data.text_content);
  if (data.file) form.append('file', data.file);
  if (data.rubric) form.append('rubric', data.rubric);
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

export interface StudyGoal {
  id: number;
  user_id: number;
  course_id: number | null;
  text: string;
  done: boolean;
  week_start: string;
  created_at: string;
}

export interface DashboardStats {
  score_trend: number[];
  avg_score: number | null;
  weak_topics: { topic: string; course_code: string; course_id: number; accuracy: number }[];
  total_submissions: number;
  streak: number;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const res = await api.get('/api/dashboard/stats');
  return res.data;
}

export async function listGoals(): Promise<StudyGoal[]> {
  const res = await api.get('/api/goals/');
  return res.data;
}

export async function createGoal(text: string, course_id?: number): Promise<StudyGoal> {
  const res = await api.post('/api/goals/', { text, course_id });
  return res.data;
}

export async function updateGoal(id: number, data: { done?: boolean; text?: string }): Promise<StudyGoal> {
  const res = await api.patch(`/api/goals/${id}`, data);
  return res.data;
}

export async function deleteGoal(id: number): Promise<void> {
  await api.delete(`/api/goals/${id}`);
}

export interface Topic {
  id: number;
  material_id: number;
  title: string;
  start_time: number;
  end_time: number;
  summary: string | null;
}

export interface TranscriptSegment {
  index: number;
  start_time: number;
  end_time: number;
  text: string;
}

export interface TranscriptData {
  transcript_id: number;
  content: string;
  language: string;
  segments: TranscriptSegment[];
}

export async function getMaterialTopics(materialId: number): Promise<Topic[]> {
  const res = await api.get(`/api/content/${materialId}/topics`);
  return res.data;
}

export async function getMaterialTranscript(materialId: number): Promise<TranscriptData> {
  const res = await api.get(`/api/content/${materialId}/transcript`);
  return res.data;
}
