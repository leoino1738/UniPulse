import axios from 'axios';
const api = axios.create({ withCredentials: true });

export interface FlashcardSetSummary {
  id: number;
  title: string;
  course_id: number;
  material_id: number;
  card_count: number;
  created_at: string;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface FlashcardSetDetail {
  id: number;
  title: string;
  course_id: number;
  card_count: number;
  cards: Flashcard[];
  created_at: string;
}

export async function generateFlashcards(courseId: number, materialId: number, count: number = 15): Promise<FlashcardSetDetail> {
  const res = await api.post('/api/flashcards/generate', { course_id: courseId, material_id: materialId, count });
  return res.data;
}

export async function listFlashcardSets(courseId?: number): Promise<FlashcardSetSummary[]> {
  const url = courseId ? `/api/flashcards/?course_id=${courseId}` : '/api/flashcards/';
  const res = await api.get(url);
  return res.data;
}

export async function getFlashcardSet(setId: number): Promise<FlashcardSetDetail> {
  const res = await api.get(`/api/flashcards/${setId}`);
  return res.data;
}

export async function deleteFlashcardSet(setId: number): Promise<void> {
  await api.delete(`/api/flashcards/${setId}`);
}
