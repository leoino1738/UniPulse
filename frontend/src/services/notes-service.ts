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
  user_content: string | null;
}

export interface AllNotesListItem {
  material_id: number;
  material_title: string;
  course_id: number;
  course_code: string;
  course_name: string;
  unit_id: number | null;
  unit_name: string | null;
  key_concepts: string[];
  section_count: number;
  has_user_edits: boolean;
  updated_at: string | null;
}

export async function generateNotesForMaterial(courseId: number, materialId: number): Promise<GeneratedNotesResponse> {
  const res = await api.post('/api/notes/generate', { course_id: courseId, material_id: materialId });
  return res.data;
}

export async function getAllNotes(): Promise<AllNotesListItem[]> {
  const res = await api.get('/api/notes/all');
  return res.data;
}

export async function saveNoteEdits(materialId: number, userContent: string): Promise<GeneratedNotesResponse> {
  const res = await api.patch(`/api/notes/${materialId}`, { user_content: userContent });
  return res.data;
}

export async function resetNote(materialId: number): Promise<GeneratedNotesResponse> {
  const res = await api.post(`/api/notes/${materialId}/reset`);
  return res.data;
}
