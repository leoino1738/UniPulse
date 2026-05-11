import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppTopBar from '../components/AppTopBar';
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

const CLASS_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#0891B2'];

const DIFFICULTY_STYLES = {
  easy:   { bg: 'bg-green-50',  text: 'text-green-700',  label: 'Easy' },
  medium: { bg: 'bg-amber-50',  text: 'text-amber-700',  label: 'Medium' },
  hard:   { bg: 'bg-red-50',    text: 'text-red-700',    label: 'Hard' },
} as const;

const QUESTION_COUNTS = [5, 10, 15, 20];

// ─── Icons ───────────────────────────────────────────────────────────────────

function IconPlus()       { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 5v14M5 12h14" /></svg>; }
function IconChevronDown(){ return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconCalendar()   { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconSettings()   { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function IconSparkle()    { return <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l2.5 7.5L22 11l-7.5 2.5L12 21l-2.5-7.5L2 11l7.5-2.5z" /></svg>; }
//function IconClock()      { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>; }
//function IconCheck()      { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M9 11l3 3 8-8" /></svg>; }
function IconArrowRight() { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M5 12h14M13 6l6 6-6 6" /></svg>; }
function IconClose()      { return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M6 6l12 12M18 6L6 18" /></svg>; }
function IconCheckLg()    { return <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}><path d="M9 11l3 3 8-8" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>; }
function IconRetry()      { return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>; }

// ─── Sidebar ─────────────────────────────────────────────────────────────────

function Sidebar({ courses }: { courses: Course[] }) {
  return (
    <aside className="w-72 flex-shrink-0 border-r border-gray-100 bg-white">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">My Classes</p>
        </div>
        <div className="space-y-1.5">
          {courses.length === 0 && <p className="text-xs text-gray-400 px-2 py-1">No classes yet</p>}
          {courses.map((c, i) => {
            const color = CLASS_COLORS[i % CLASS_COLORS.length];
            return (
              <button key={c.id} className="w-full flex items-stretch rounded-lg overflow-hidden hover:bg-gray-50 text-left transition-colors">
                <span className="w-1 flex-shrink-0" style={{ background: color }} />
                <div className="flex-1 py-2 pl-3 pr-2 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{c.code}</p>
                  <p className="text-xs text-gray-500 truncate">{c.name}</p>
                </div>
              </button>
            );
          })}
        </div>
        <button className="mt-4 w-full flex items-center justify-between px-2 py-2 text-xs font-semibold tracking-widest text-gray-400 uppercase hover:text-gray-600">
          <span>Semester 1 · 2025</span><IconChevronDown />
        </button>
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
          <Link to="/calendar" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm"><IconCalendar /> Calendar</Link>
          <Link to="/settings" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm"><IconSettings /> Settings</Link>
        </div>
      </div>
    </aside>
  );
}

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
            //const isCorrect = opt === q.correct_answer;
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
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [results, setResults] = useState<{ score: number; correct: number; total: number } | null>(null);
  const [sessionKey, setSessionKey] = useState(0);

  // Load existing questions for first course on mount
  useEffect(() => {
    if (courses.length > 0) {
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
        <Sidebar courses={courses} />
        <main className="flex-1 p-8 min-w-0 max-w-[1400px]">

          {/* Header */}
          <div className="flex items-center justify-between flex-wrap gap-5 mb-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Quizzes</h1>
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