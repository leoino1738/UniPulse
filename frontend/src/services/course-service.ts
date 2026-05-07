import axios from 'axios';

export interface Course {
  id: number;
  name: string;
  code: string;
  university: string;
  semester: string;
}

export interface CourseMaterial {
  id: number;
  title: string;
  processing_status: 'pending' | 'processing' | 'completed' | 'failed';
  file_type: string;
  created_at: string;
  error_message: string | null;
}

export async function getCourses(): Promise<Course[]> {
  const res = await axios.get('/api/courses/', { withCredentials: true });
  return res.data;
}

export async function getCourseMaterials(courseId: number): Promise<CourseMaterial[]> {
  const res = await axios.get(`/api/content/course/${courseId}`, { withCredentials: true });
  return res.data;
}
