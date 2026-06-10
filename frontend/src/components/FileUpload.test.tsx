import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import axios from 'axios';
import FileUpload from './FileUpload';

// FileUpload talks to the API via axios directly — mock it so no network happens.
vi.mock('axios', () => ({
  default: {
    post: vi.fn(),
    isCancel: vi.fn(() => false),
    isAxiosError: vi.fn(() => false),
  },
}));

const mockedAxios = axios as unknown as {
  post: ReturnType<typeof vi.fn>;
  isCancel: ReturnType<typeof vi.fn>;
  isAxiosError: ReturnType<typeof vi.fn>;
};

function fileInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector('input[type="file"]');
  expect(input).toBeTruthy();
  return input as HTMLInputElement;
}

function makeFile(name: string, type: string, size = 1024): File {
  const file = new File(['content'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('FileUpload', () => {
  it('renders the dropzone with the accepted-types help text', () => {
    render(<FileUpload courseId={1} />);
    expect(screen.getByText(/Drop your file here/i)).toBeInTheDocument();
    // WS1: DOCX + images are now advertised as accepted.
    expect(screen.getByText(/PDF, PPTX, DOCX/i)).toBeInTheDocument();
    expect(screen.getByText(/images/i)).toBeInTheDocument();
  });

  it('uploads a DOCX file and reports success', async () => {
    mockedAxios.post.mockResolvedValueOnce({ data: { id: 42 } });
    const onComplete = vi.fn();
    const { container } = render(<FileUpload courseId={7} onUploadComplete={onComplete} />);

    fireEvent.change(fileInput(container), {
      target: { files: [makeFile('notes.docx', DOCX)] },
    });

    await waitFor(() => expect(screen.getByText(/Upload complete/i)).toBeInTheDocument());
    expect(mockedAxios.post).toHaveBeenCalledWith(
      '/api/content/upload',
      expect.any(FormData),
      expect.objectContaining({ withCredentials: true }),
    );
    expect(onComplete).toHaveBeenCalledWith(42);
  });

  it('uploads a PNG image (vision OCR path)', async () => {
    mockedAxios.post.mockResolvedValueOnce({ data: { id: 5 } });
    const { container } = render(<FileUpload courseId={1} />);

    fireEvent.change(fileInput(container), {
      target: { files: [makeFile('scan.png', 'image/png')] },
    });

    await waitFor(() => expect(screen.getByText(/Upload complete/i)).toBeInTheDocument());
  });

  it('rejects an unsupported file type without calling the API', async () => {
    const { container } = render(<FileUpload courseId={1} />);

    fireEvent.change(fileInput(container), {
      target: { files: [makeFile('virus.exe', 'application/x-msdownload')] },
    });

    expect(await screen.findByText(/File type not supported/i)).toBeInTheDocument();
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it('rejects a file larger than 500MB', async () => {
    const { container } = render(<FileUpload courseId={1} />);
    const tooBig = makeFile('huge.pdf', 'application/pdf', 500 * 1024 * 1024 + 1);

    fireEvent.change(fileInput(container), { target: { files: [tooBig] } });

    expect(await screen.findByText(/too large/i)).toBeInTheDocument();
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it('shows an error message when the upload request fails', async () => {
    mockedAxios.post.mockRejectedValueOnce(new Error('network down'));
    const { container } = render(<FileUpload courseId={1} />);

    fireEvent.change(fileInput(container), {
      target: { files: [makeFile('slides.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation')] },
    });

    // Exact match: "Upload failed" is the heading; the body adds "… Please try again."
    expect(await screen.findByText('Upload failed')).toBeInTheDocument();
  });
});
