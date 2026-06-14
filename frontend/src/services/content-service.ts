import axios from 'axios';

export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface MaterialStatus {
  id: number;
  title: string;
  processing_status: ProcessingStatus;
  file_type: string;
  created_at: string;
  updated_at: string;
  error_message: string | null;
}

export async function getContentStatus(materialId: number): Promise<MaterialStatus> {
  const res = await axios.get(`/api/content/${materialId}/status`, { withCredentials: true });
  return res.data;
}
