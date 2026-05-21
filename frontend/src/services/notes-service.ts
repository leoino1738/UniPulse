import axios from 'axios';

const api = axios.create({ withCredentials: true });

export interface NoteSection {
  heading: string;
  summary: string;
  key_terms: string[];
}

export interface GeneratedNotesResponse {
  material_id: number;
  material_title: string;
  sections: NoteSection[];
  key_concepts: string[];
}

export async function generateNotesForMaterial(courseId: number, materialId: number): Promise<GeneratedNotesResponse> {
  const res = await api.post('/api/notes/generate', { course_id: courseId, material_id: materialId });
  return res.data;
}
