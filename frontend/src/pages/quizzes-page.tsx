import { useState, useEffect } from 'react';
import AppTopBar from '../components/AppTopBar';
import AppSidebar from '../components/AppSidebar';
import { useCourses } from '../hooks/useCourses';
import {
  generateQuestions,
  listQuestions,
  submitAttempt,
  getCourseMaterials,
} from '../services/course-service';
import type {
  GeneratedQuestion,
  Course,
  CourseMaterial,
} from '../services/course-service';

// ─── Constants ───────────────────────────────────────────────────────────────


const DIFFICULTY_STYLES = {
  easy:   { bg: 'bg-green-50',  text: 'text-green-700',  label: 'Easy' },
  medium: { bg: 'bg-amber-50',  text: 'text-amber-700',  label: 'Medium' },
  hard:   { bg: 'bg-red-50',    text: 'text-red-700',    label: 'Hard' },
} as const;

const QUESTION_COUNTS = [5, 10, 15, 20];

// ─── Icons ───────────────────────────────────────────────────────────────────

function IconPlus()       { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 5v14M5 12h14" /></svg>; }
function IconSparkle()    { return <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l2.5 7.5L22 11l-7.5 2.5L12 21l-2.5-7.5L2 11l7.5-2.5z" /></svg>; }
function IconClock()      { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>; }
function IconCheck()      { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M9 11l3 3 8-8" /></svg>; }
function IconArrowRight() { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M5 12h14M13 6l6 6-6 6" /></svg>; }
function IconClose()      { return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M6 6l12 12M18 6L6 18" /></svg>; }
function IconCheckLg()    { return <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}><path d="M9 11l3 3 8-8" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>; }
function IconRetry()      { return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>; }

// ─── Create Quiz Modal ────────────────────────────────────────────────────────

function CreateQuizModal({
  courses,
  onClose,
  onGenerated,
}: {
  courses: Course[];
  onClose: () => void;
  onGenerated: (questions: GeneratedQuestion[]) => void;
}) {
  const [courseId, setCourseId] = useState<number | ''>(courses[0]?.id ?? '');
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [materialId, setMaterialId] = useState<number | ''>('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [count, setCount] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!courseId) return;
    getCourseMaterials(Number(courseId)).then(mats => {
      const completed = mats.filter(m => m.processing_status === 'completed');
      setMaterials(completed);
      setMaterialId(completed[0]?.id ?? '');
    });
  }, [courseId]);

  async function handleGenerate() {
    if (!courseId || !materialId) {
      setError('Please select a course and material.');
      return;
    }
    setGenerating(true);
    setError('');
    try {
      const res = await generateQuestions({
        course_id: Number(courseId),
        source_material_id: Number(materialId),
        count,
        difficulty,
        question_types: ['multiple_choice'],
      });
      onGenerated(res.questions);
      onClose();
    } catch {
      setError('Failed to generate questions. Make sure the material has been processed.');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-gray-900/45 backdrop-blur-sm flex items-center justify-center z-50 p-5"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-3xl shadow-2xl w-[520px] max-w-full overflow-hidden">
        <div className="flex justify-between items-start gap-4 px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Create a new quiz</h2>
            <p className="text-sm text-gray-500 mt-0.5">Pick a processed material and the AI will generate multiple choice questions.</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center flex-shrink-0">
            <IconClose />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-2">Course</label>
              <select value={courseId} onChange={e => setCourseId(Number(e.target.value))}
                className="w-full h-10 px-3 border border-gray-200 rounded-lg text-sm focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/10 outline-none">
                {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-2">Difficulty</label>
              <select value={difficulty} onChange={e => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="w-full h-10 px-3 border border-gray-200 rounded-lg text-sm focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/10 outline-none">
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-2">Source material</label>
            {materials.length === 0 ? (
              <p className="text-sm text-gray-400 border border-gray-200 rounded-lg px-3 py-2.5">
                No processed materials for this course. Upload and process a file first.
              </p>
            ) : (
              <select value={materialId} onChange={e => setMaterialId(Number(e.target.value))}
                className="w-full h-10 px-3 border border-gray-200 rounded-lg text-sm focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/10 outline-none">
                {materials.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
            )}
          </div>

          <div>
            <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-2">Question count</label>
            <div className="flex gap-2">
              {QUESTION_COUNTS.map(n => (
                <button key={n} onClick={() => setCount(n)}
                  className={`flex-1 h-10 rounded-lg border text-sm font-semibold transition-colors ${
                    count === n ? 'bg-[#023e8a]/10 border-[#023e8a] text-[#023e8a]' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}>
                  {n}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}
        </div>

        <div className="flex justify-between items-center px-6 py-4 bg-gray-50/60 border-t border-gray-100">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#023e8a]">
            <IconSparkle /> Generated by AI Tutor · ~30s
          </span>
          <div className="flex gap-2">
            <button onClick={onClose} className="h-10 px-4 rounded-lg border border-gray-200 text-sm font-semibold text-gray-700">Cancel</button>
            <button onClick={handleGenerate} disabled={generating || !materialId}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold disabled:opacity-50">
              {generating ? 'Generating…' : <><IconSparkle /> Generate quiz</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Active Quiz Session ──────────────────────────────────────────────────────

function QuizSession({
  questions,
  onFinish,
}: {
  questions: GeneratedQuestion[];
  onFinish: (results: { score: number; correct: number; total: number }) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [correct, setCorrect] = useState(0);

  const q = questions[idx];
  const options = q.options ?? [];

  async function handleSubmit() {
    if (selected === null) return;
    const answer = options[selected];
    try {
      await submitAttempt({ question_id: q.id, answer_text: answer });
    } catch {

    }
    const answerLetter = answer.charAt(0);
    const isCorrect = answerLetter === q.correct_answer;

    if (isCorrect) setCorrect(c => c + 1);
    setSubmitted(true);
  }

  function handleNext() {
    const finalCorrect = correct + (options[selected!].charAt(0) === q.correct_answer ? 1 : 0);
    if (idx + 1 >= questions.length) {
      onFinish({
        score: Math.round((finalCorrect / questions.length) * 100),
        correct: finalCorrect,
        total: questions.length,
      });
    } else {
      setIdx(i => i + 1);
      setSelected(null);
      setSubmitted(false);
    }
  }

  const progress = ((idx + 1) / questions.length) * 100;

  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="h-1.5 bg-gray-100 relative">
        <div className="absolute left-0 top-0 h-full transition-all" style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #023e8a, #006AA3)' }} />
      </div>
      <div className="p-6">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-[#023e8a]/10 text-[#023e8a]">
              {q.source_material_title}
            </span>
            {q.source_slide_numbers && q.source_slide_numbers.length > 0 && (
              <span className="text-xs text-gray-400 font-semibold">
                {q.source_slide_numbers.length === 1 ? 'Slide' : 'Slides'} {q.source_slide_numbers.join(', ')}
              </span>
            )}
            <span className="text-xs font-semibold text-gray-500">Question {idx + 1} of {questions.length}</span>
          </div>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${DIFFICULTY_STYLES[q.difficulty as keyof typeof DIFFICULTY_STYLES]?.bg ?? 'bg-gray-100'} ${DIFFICULTY_STYLES[q.difficulty as keyof typeof DIFFICULTY_STYLES]?.text ?? 'text-gray-600'}`}>
            {DIFFICULTY_STYLES[q.difficulty as keyof typeof DIFFICULTY_STYLES]?.label ?? q.difficulty}
          </span>
        </div>

        <p className="text-xl font-bold leading-snug tracking-tight mb-5">{q.question_text}</p>

        <div className="grid grid-cols-1 gap-2.5">
          {options.map((opt, i) => {
            const isSelected = selected === i;
            const isCorrect = opt === q.correct_answer;
            const isThisCorrect = opt.charAt(0) === q.correct_answer;
            let borderClass = 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/60';
            if (submitted) {
              if (isThisCorrect) borderClass = 'border-green-500 bg-green-50';
              else if (isSelected) borderClass = 'border-red-400 bg-red-50';
            } else if (isSelected) {
              borderClass = 'border-[#023e8a] bg-[#023e8a]/5 ring-2 ring-[#023e8a]/10';
            }

            return (
              <button key={i} onClick={() => !submitted && setSelected(i)}
                className={`flex items-center gap-3.5 p-3.5 border-2 rounded-xl text-left transition-colors ${borderClass}`}>
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0 transition-colors ${
                  isSelected && !submitted ? 'bg-[#023e8a] text-white' :
                  submitted && isThisCorrect ? 'bg-green-500 text-white' :
                  submitted && isSelected && !isThisCorrect ? 'bg-red-400 text-white' : 'bg-gray-100 text-gray-600'
                }`}>
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="text-sm leading-snug">{opt}</span>
              </button>
            );
          })}
        </div>

        {submitted && q.explanation && (
          <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-100">
            <p className="text-xs font-bold text-blue-700 mb-1">Explanation</p>
            <p className="text-sm text-blue-800 leading-relaxed">{q.explanation}</p>
          </div>
        )}

        <div className="flex justify-between items-center mt-5 pt-4 border-t border-gray-100">
          <span className="text-xs text-gray-400">{correct} correct so far</span>
          {!submitted ? (
            <button onClick={handleSubmit} disabled={selected === null}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold disabled:opacity-50 transition-colors">
              Submit answer <IconArrowRight />
            </button>
          ) : (
            <button onClick={handleNext}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold transition-colors">
              {idx + 1 >= questions.length ? 'See results' : 'Next question'} <IconArrowRight />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── Results Modal ────────────────────────────────────────────────────────────

function ResultsModal({
  results,
  onClose,
  onRetry,
}: {
  results: { score: number; correct: number; total: number };
  onClose: () => void;
  onRetry: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-gray-900/45 backdrop-blur-sm flex items-center justify-center z-50 p-5"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-3xl shadow-2xl w-[480px] max-w-full overflow-hidden">
        <div className="relative px-7 py-7 text-center text-white"
          style={{ background: 'linear-gradient(135deg, #03045E, #023e8a 55%, #006AA3)' }}>
          <button onClick={onClose} className="absolute top-3.5 right-3.5 w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center">
            <IconClose />
          </button>
          <div className="relative w-32 h-32 mx-auto">
            <svg viewBox="0 0 130 130" className="-rotate-90">
              <circle cx="65" cy="65" r="56" stroke="rgba(255,255,255,0.18)" strokeWidth={10} fill="none" />
              <circle cx="65" cy="65" r="56" stroke="#A5E6F3" strokeWidth={10} fill="none"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 56}
                strokeDashoffset={2 * Math.PI * 56 * (1 - results.score / 100)} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-4xl font-extrabold tracking-tight">{results.score}%</div>
          </div>
          <h2 className="text-xl font-extrabold tracking-tight mt-2">
            {results.score >= 80 ? 'Great work!' : results.score >= 60 ? 'Good effort!' : 'Keep practising!'}
          </h2>
        </div>
        <div className="grid grid-cols-2 border-t border-gray-100">
          <div className="py-4 text-center border-r border-gray-100">
            <b className="text-lg font-extrabold text-green-600 block">{results.correct}</b>
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mt-0.5 block">Correct</span>
          </div>
          <div className="py-4 text-center">
            <b className="text-lg font-extrabold text-red-600 block">{results.total - results.correct}</b>
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mt-0.5 block">Incorrect</span>
          </div>
        </div>
        <div className="flex gap-2 px-5 py-4 bg-gray-50/60 border-t border-gray-100">
          <button onClick={onClose} className="flex-1 h-10 rounded-lg border border-gray-200 text-sm font-semibold text-gray-700">Done</button>
          <button onClick={onRetry} className="flex-1 inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold">
            <IconRetry /> Retry quiz
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function QuizzesPage() {
  const { courses } = useCourses();
  const [showCreate, setShowCreate] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>(() => {
    try { const s = sessionStorage.getItem('quiz_questions'); return s ? JSON.parse(s) : []; } catch { return []; }
  });
  const [results, setResults] = useState<{ score: number; correct: number; total: number } | null>(null);
  const [sessionKey, setSessionKey] = useState(0);

  useEffect(() => { sessionStorage.setItem('quiz_questions', JSON.stringify(questions)); }, [questions]);

  // Load existing questions for first course on mount only if none are cached
  useEffect(() => {
    if (courses.length > 0 && questions.length === 0) {
      listQuestions(courses[0].id).then(res => {
        if (res.questions.length > 0) setQuestions(res.questions);
      }).catch(() => {});
    }
  }, [courses]);

  function handleGenerated(qs: GeneratedQuestion[]) {
    setQuestions(qs);
    setSessionKey(k => k + 1);
    setResults(null);
    setShowResults(false);
  }

  function handleFinish(r: { score: number; correct: number; total: number }) {
    setResults(r);
    setShowResults(true);
  }

  function handleRetry() {
    setShowResults(false);
    setSessionKey(k => k + 1);
    setResults(null);
  }

  const hasQuestions = questions.length > 0;

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Quiz" />
      <div className="flex">
        <AppSidebar />
        <main className="flex-1 p-4 md:p-8 min-w-0 max-w-[1400px]">

          {/* Header */}
          <div className="flex items-center justify-between flex-wrap gap-5 mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Quizzes</h1>
              <p className="text-sm text-gray-500 mt-1.5">
                Pick a processed material and the AI Tutor will generate a multiple choice quiz from it.
              </p>
            </div>
            <button onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold transition-colors">
              <IconPlus /> Create Quiz
            </button>
          </div>

          {!hasQuestions ? (
            /* Empty state */
            <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white p-12 text-center">
              <div className="w-16 h-16 rounded-2xl mx-auto mb-3.5 flex items-center justify-center text-white"
                style={{ background: 'linear-gradient(135deg, #03045E, #023e8a 60%, #006AA3)' }}>
                <IconCheckLg />
              </div>
              <h3 className="text-lg font-extrabold tracking-tight mb-1.5">No quizzes yet</h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed mb-4">
                Upload and process a lecture slide or PDF, then click "Create Quiz" to generate questions from it.
              </p>
              <button onClick={() => setShowCreate(true)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold">
                <IconPlus /> Create your first quiz
              </button>
            </div>
          ) : (
            /* Quiz session */
            <div className="max-w-2xl">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-lg font-extrabold tracking-tight">
                    Active quiz · {questions.length} questions
                  </h2>

                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase text-[#023e8a]"
                    style={{ background: 'rgba(3,4,94,0.08)' }}
                  >
                    <IconSparkle /> AI generated
                  </span>
                </div>

                <QuizSession
                  key={sessionKey}
                  questions={questions}
                  onFinish={handleFinish}
                />
              </div>
            </div>
          )}

          {showCreate && (
            <CreateQuizModal
              courses={courses}
              onClose={() => setShowCreate(false)}
              onGenerated={handleGenerated}
            />
          )}

          {showResults && results && (
            <ResultsModal
              results={results}
              onClose={() => setShowResults(false)}
              onRetry={handleRetry}
            />
          )}
        </main>
      </div>
    </div>
  );
}