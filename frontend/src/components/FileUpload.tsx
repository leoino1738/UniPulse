import { useState, useRef, useCallback } from 'react';
import axios from 'axios';

interface FileUploadProps {
  courseId: number;
  onUploadComplete?: (materialId: number) => void;
}

interface UploadState {
  status: 'idle' | 'uploading' | 'success' | 'error';
  progress: number;        // 0–100
  materialId: number | null;
  errorMessage: string | null;
  fileName: string | null;
  fileSize: number | null;
}

const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'audio/mpeg',
  'audio/wav',
  'video/mp4',
];

const ALLOWED_EXTENSIONS = ['PDF', 'PPTX', 'DOCX', 'PNG', 'JPG', 'WEBP', 'MP3', 'WAV', 'MP4'];
const MAX_SIZE_BYTES = 500 * 1024 * 1024; // 500MB

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function FileUpload({ courseId, onUploadComplete }: FileUploadProps) {
  const [state, setState] = useState<UploadState>({
    status: 'idle',
    progress: 0,
    materialId: null,
    errorMessage: null,
    fileName: null,
    fileSize: null,
  });
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  function validateFile(file: File): string | null {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return `File type not supported. Accepted: ${ALLOWED_EXTENSIONS.join(', ')}`;
    }
    if (file.size > MAX_SIZE_BYTES) {
      return `File is too large. Maximum size is 500MB (your file is ${formatBytes(file.size)})`;
    }
    return null;
  }

  const uploadFile = useCallback(async (file: File) => {
    const error = validateFile(file);
    if (error) {
      setState(s => ({ ...s, status: 'error', errorMessage: error }));
      return;
    }

    abortRef.current = new AbortController();

    setState({
      status: 'uploading',
      progress: 0,
      materialId: null,
      errorMessage: null,
      fileName: file.name,
      fileSize: file.size,
    });

    const formData = new FormData();
    formData.append('course_id', String(courseId));
    formData.append('file', file);

    try {
      const response = await axios.post('/api/content/upload', formData, {
        withCredentials: true,
        signal: abortRef.current.signal,
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (event) => {
          if (event.total) {
            const pct = Math.round((event.loaded / event.total) * 100);
            setState(s => ({ ...s, progress: pct }));
          }
        },
      });

      const materialId = response.data.id;
      setState(s => ({ ...s, status: 'success', progress: 100, materialId }));
      onUploadComplete?.(materialId);

    } catch (err) {
      if (axios.isCancel(err)) {
        setState({ status: 'idle', progress: 0, materialId: null, errorMessage: null, fileName: null, fileSize: null });
        return;
      }
      const message = axios.isAxiosError(err)
        ? err.response?.data?.detail ?? 'Upload failed. Please try again.'
        : 'Upload failed. Please try again.';
      setState(s => ({ ...s, status: 'error', errorMessage: message }));
    }
  }, [courseId, onUploadComplete]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  }

  function handleCancel() {
    abortRef.current?.abort();
  }

  function handleReset() {
    setState({ status: 'idle', progress: 0, materialId: null, errorMessage: null, fileName: null, fileSize: null });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  const isUploading = state.status === 'uploading';

  return (
    <div className="w-full">

      {/* ── Drop zone ── */}
      {state.status === 'idle' && (
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`
            w-full border-2 border-dashed rounded-xl p-10 text-center cursor-pointer
            transition-all duration-200
            ${dragOver
              ? 'border-[#1FBBD6] bg-[#A5E6F3]/10 scale-[1.01]'
              : 'border-gray-300 hover:border-[#006AA3] hover:bg-[#EEF6FB]'}
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.pptx,.docx,.png,.jpg,.jpeg,.webp,.mp3,.wav,.mp4"
            onChange={handleFileChange}
          />
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-[#EEF6FB] flex items-center justify-center">
              <svg className="w-7 h-7 text-[#006AA3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Drop your file here or <span className="text-[#006AA3]">browse</span>
              </p>
              <p className="text-xs text-gray-400 mt-1">
                PDF, PPTX, DOCX, images (PNG/JPG/WEBP), MP3, WAV, MP4 — up to 500MB
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Uploading ── */}
      {isUploading && (
        <div className="w-full border border-[#006AA3]/30 rounded-xl p-6 bg-[#EEF6FB]">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{state.fileName}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {state.fileSize ? formatBytes(state.fileSize) : ''} — uploading...
              </p>
            </div>
            <button
              onClick={handleCancel}
              className="text-xs text-red-500 hover:text-red-700 font-medium flex-shrink-0 transition-colors"
            >
              Cancel
            </button>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
            <div
              className="h-2 rounded-full transition-all duration-300"
              style={{
                width: `${state.progress}%`,
                background: 'linear-gradient(to right, #006AA3, #1FBBD6)',
              }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500">
            <span>{state.progress}%</span>
            <span>
              {state.fileSize
                ? `${formatBytes((state.fileSize * state.progress) / 100)} of ${formatBytes(state.fileSize)}`
                : ''}
            </span>
          </div>
        </div>
      )}

      {/* ── Success ── */}
      {state.status === 'success' && (
        <div className="w-full border border-green-200 rounded-xl p-6 bg-green-50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-white" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-green-800">Upload complete</p>
              <p className="text-xs text-green-600">{state.fileName} — queued for processing</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleReset}
              className="text-xs font-medium text-[#006AA3] hover:underline"
            >
              Upload another file
            </button>
          </div>
        </div>
      )}

      {/* ── Error ── */}
      {state.status === 'error' && (
        <div className="w-full border border-red-200 rounded-xl p-6 bg-red-50">
          <div className="flex items-start gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0 mt-0.5">
              <svg className="w-4 h-4 text-white" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-red-800">Upload failed</p>
              <p className="text-xs text-red-600 mt-0.5">{state.errorMessage}</p>
            </div>
          </div>
          <button
            onClick={handleReset}
            className="text-xs font-medium text-[#006AA3] hover:underline"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}