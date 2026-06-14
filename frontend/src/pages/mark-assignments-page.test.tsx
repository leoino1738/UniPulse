import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import MarkAssignmentsPage from './mark-assignments-page';
import { listAllSubmissions } from '../services/course-service';

// Chrome + data sources are mocked so the test focuses on the feedback display.
vi.mock('../components/AppTopBar', () => ({ default: () => null }));
vi.mock('../components/AppSidebar', () => ({ default: () => null }));
vi.mock('../components/HighlightedText', () => ({
  default: ({ text }: { text: string }) => <div data-testid="highlighted">{text}</div>,
}));
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({}) }));
vi.mock('../hooks/useCourses', () => ({
  useCourses: () => ({ courses: [{ id: 1, code: 'ECON101', name: 'Microeconomics' }] }),
}));
vi.mock('../services/course-service', () => ({
  listAllSubmissions: vi.fn(),
  submitForMarking: vi.fn(),
}));

const mockedList = listAllSubmissions as unknown as ReturnType<typeof vi.fn>;

const submission = {
  submission_id: 1,
  course_id: 1,
  title: 'Essay 2 — Market failure',
  text_content: 'The market fails when externalities exist.',
  overall_score: 82,
  overall_grade: 'A',
  overall_comments: 'Strong analysis with clear structure.',
  criteria: [
    { criterion: 'argument', score: 85, comments: 'Clear thesis.', suggestions: 'Add a counterpoint.' },
    { criterion: 'structure', score: 78, comments: 'Logical flow.', suggestions: null },
  ],
  strengths: ['Clear thesis statement'],
  improvements: ['Deepen the evidence base'],
  next_steps: ['Add two more sources'],
  highlights: [
    { passage_text: 'externalities exist', feedback: 'Good use of the term.', suggested_rewrite: 'externalities are present' },
  ],
  created_at: '2026-06-01T10:00:00Z',
};

beforeEach(() => vi.clearAllMocks());

describe('MarkAssignmentsPage', () => {
  it('shows the empty state when nothing has been marked', async () => {
    mockedList.mockResolvedValue([]);
    render(<MarkAssignmentsPage />);
    expect(await screen.findByText(/No assignments marked yet/i)).toBeInTheDocument();
  });

  it('renders a marked submission and its rubric feedback when selected', async () => {
    mockedList.mockResolvedValue([submission]);
    render(<MarkAssignmentsPage />);

    // The submission surfaces as a card.
    const cardTitle = await screen.findByText('Essay 2 — Market failure');
    fireEvent.click(cardTitle);

    // Selecting it reveals the detailed feedback panel.
    expect(await screen.findByText('Overall comments')).toBeInTheDocument();

    // Rubric breakdown with human-readable criterion labels.
    expect(screen.getByText('Argument & thesis')).toBeInTheDocument();
    expect(screen.getByText('Structure')).toBeInTheDocument();

    // Strengths / improvements / next steps lists.
    expect(screen.getByText('Clear thesis statement')).toBeInTheDocument();
    expect(screen.getByText('Deepen the evidence base')).toBeInTheDocument();
    expect(screen.getByText('Add two more sources')).toBeInTheDocument();

    // Inline annotation with its passage + feedback.
    expect(screen.getByText('Good use of the term.')).toBeInTheDocument();
    expect(screen.getByText('externalities are present')).toBeInTheDocument();
  });
});
