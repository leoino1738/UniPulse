import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ExamPracticePage from './exam-practice-page';
import {
  createExamConfig,
  generatePaper,
  listExamConfigs,
  listPapers,
  getExamSubmission,
} from '../services/exam-service';
import { getCourseMaterials } from '../services/course-service';

vi.mock('../components/AppTopBar', () => ({ default: () => null }));
vi.mock('../components/AppSidebar', () => ({ default: () => null }));
// NB: return a STABLE courses reference. The page derives a useCallback
// (loadPastExams) from `courses`; a fresh array each render would recreate it,
// re-fire its effect, setState, and loop forever.
vi.mock('../hooks/useCourses', () => {
  const courses = [{ id: 1, code: 'CS101', name: 'Intro to CS' }];
  return { useCourses: () => ({ courses }) };
});
vi.mock('../services/course-service', () => ({
  getCourseMaterials: vi.fn(),
}));
vi.mock('../services/exam-service', () => ({
  createExamConfig: vi.fn(),
  generatePaper: vi.fn(),
  listExamConfigs: vi.fn(),
  listPapers: vi.fn(),
  getExamSubmission: vi.fn(),
  submitExamPaper: vi.fn(),
  markExamSubmission: vi.fn(),
}));

const mocked = {
  getCourseMaterials: getCourseMaterials as unknown as ReturnType<typeof vi.fn>,
  createExamConfig: createExamConfig as unknown as ReturnType<typeof vi.fn>,
  generatePaper: generatePaper as unknown as ReturnType<typeof vi.fn>,
  listExamConfigs: listExamConfigs as unknown as ReturnType<typeof vi.fn>,
  listPapers: listPapers as unknown as ReturnType<typeof vi.fn>,
  getExamSubmission: getExamSubmission as unknown as ReturnType<typeof vi.fn>,
};

const material = { id: 10, title: 'Lecture 1 — Variables.pdf', file_type: 'pdf' };

const paper = {
  paper_id: 500,
  exam_config_id: 99,
  paper_number: 1,
  created_at: '2026-06-01T10:00:00Z',
  exam_id: 1,
  name: 'CS101 mock exam',
  total_marks: 20,
  duration_minutes: 90,
  sections: [
    {
      section_id: 1,
      name: 'Section A',
      instructions: 'Answer all questions.',
      question_type: 'MC',
      marks: 10,
      questions: [
        {
          id: 1,
          question_text: 'What is a variable?',
          question_type: 'multiple_choice',
          difficulty: 'easy',
          options: ['A box', 'A loop', 'A function', 'A type'],
          correct_answer: 'A',
          explanation: 'A named storage location.',
          marks: 5,
        },
      ],
    },
  ],
  coverage: { total_questions: 1, topics_available: 3, sections: 1 },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocked.getCourseMaterials.mockResolvedValue([material]);
  mocked.listExamConfigs.mockResolvedValue([]);
  mocked.listPapers.mockResolvedValue([]);
  mocked.getExamSubmission.mockResolvedValue(null);
  mocked.createExamConfig.mockResolvedValue({ id: 99, name: 'CS101 mock exam' });
  mocked.generatePaper.mockResolvedValue(paper);
});

describe('ExamPracticePage', () => {
  it('renders the exam config builder', async () => {
    render(<ExamPracticePage />);
    expect(await screen.findByText(/Choose from your library/i)).toBeInTheDocument();
    expect(screen.getByText(/Generate Exam/i)).toBeInTheDocument();
    // No material selected yet → the generate button is disabled.
    expect(screen.getByText(/Generate Exam/i).closest('button')).toBeDisabled();
  });

  it('generates a paper from a selected material', async () => {
    render(<ExamPracticePage />);

    // Open the source-materials dropdown and pick the material.
    fireEvent.click(await screen.findByText('Select source materials'));
    fireEvent.click(await screen.findByText('Lecture 1 — Variables.pdf'));

    // Generate is now enabled; clicking it builds a config + paper.
    const generateBtn = screen.getByText(/Generate Exam/i).closest('button')!;
    expect(generateBtn).not.toBeDisabled();
    fireEvent.click(generateBtn);

    // The generated-paper confirmation appears.
    expect(await screen.findByText(/Generated exam ready/i)).toBeInTheDocument();
    expect(mocked.createExamConfig).toHaveBeenCalledOnce();
    expect(mocked.generatePaper).toHaveBeenCalledWith(99);
  });
});
