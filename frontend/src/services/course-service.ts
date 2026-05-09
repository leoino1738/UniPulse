import axios from 'axios';
<<<<<<< HEAD
import type { ProcessingStatus } from './content-service';

const api = axios.create({ withCredentials: true });
=======
>>>>>>> 1dd98f596a9de867a7bcfa4e12fd1d7a29281f22

export interface Course {
  id: number;
  name: string;
  code: string;
  university: string;
  semester: string;
<<<<<<< HEAD
  owner_id: number;
=======
>>>>>>> 1dd98f596a9de867a7bcfa4e12fd1d7a29281f22
}

export interface CourseMaterial {
  id: number;
  title: string;
<<<<<<< HEAD
  file_type: string;
  processing_status: ProcessingStatus;
  created_at: string;
}

export interface CreateCourseRequest {
  name: string;
  code: string;
  university: string;
  semester: string;
}

export async function listCourses(): Promise<Course[]> {
  const res = await api.get('/api/courses/');
  return res.data;
}

export async function createCourse(data: CreateCourseRequest): Promise<Course> {
  const res = await api.post('/api/courses/', data);
=======
  processing_status: 'pending' | 'processing' | 'completed' | 'failed';
  file_type: string;
  created_at: string;
  error_message: string | null;
}

export async function getCourses(): Promise<Course[]> {
  const res = await axios.get('/api/courses/', { withCredentials: true });
>>>>>>> 1dd98f596a9de867a7bcfa4e12fd1d7a29281f22
  return res.data;
}

export async function getCourseMaterials(courseId: number): Promise<CourseMaterial[]> {
<<<<<<< HEAD
  const res = await api.get(`/api/content/course/${courseId}`);
  return res.data;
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
=======
  const res = await axios.get(`/api/content/course/${courseId}`, { withCredentials: true });
  return res.data;
}
>>>>>>> 1dd98f596a9de867a7bcfa4e12fd1d7a29281f22
