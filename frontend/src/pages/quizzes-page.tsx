import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppTopBar from '../components/AppTopBar';

// ─── Static demo data ────────────────────────────────────────────────────────

const CLASSES = [
  { code: 'COMP2123', name: 'Data Structures & Algorithms', color: '#023e8a', next: 'Tue 10:00', dueSoon: 'Assignment 2 — Fri' },
  { code: 'INFO1113', name: 'Object-Oriented Programming',  color: '#0099B8', next: 'Wed 14:00', dueSoon: 'Quiz 4 — Thu' },
  { code: 'ECON1001', name: 'Introductory Microeconomics',  color: '#7C3AED', next: 'Mon 09:00', dueSoon: null },
  { code: 'STAT2011', name: 'Probability & Estimation',     color: '#D97706', next: 'Thu 11:00', dueSoon: 'Lab report — Sun' },
  { code: 'PHIL1012', name: 'Introductory Logic',           color: '#059669', next: 'Fri 13:00', dueSoon: null },
];

type Difficulty = 'easy' | 'med' | 'hard';

const READY_QUIZZES: { code: string; color: string; difficulty: Difficulty; source: string; title: string; minutes: number; questions: number }[] = [
  { code: 'COMP2123', color: '#023e8a', difficulty: 'med',  source: 'Lecture 8 — Graph algorithms.pdf', title: "Dijkstra's algorithm — edge cases", minutes: 8,  questions: 6 },
  { code: 'INFO1113', color: '#0099B8', difficulty: 'hard', source: 'Week 6 — OOP design.pptx',         title: 'Abstract classes vs interfaces',    minutes: 12, questions: 8 },
  { code: 'STAT2011', color: '#D97706', difficulty: 'easy', source: 'Lab 4 brief.pdf',                  title: 'Conditional probability basics',    minutes: 5,  questions: 5 },
];

const PAST_QUIZZES = [
  { score: 92, title: 'Hash tables — collision handling', code: 'COMP2123', when: 'May 4 · 8 min',  tone: 'good' as const },
  { score: 88, title: 'Supply & demand shifts',           code: 'ECON1001', when: 'May 2 · 6 min',  tone: 'good' as const },
  { score: 74, title: 'Validity & soundness',             code: 'PHIL1012', when: 'Apr 30 · 11 min', tone: 'warn' as const },
  { score: 67, title: 'Discrete distributions',           code: 'STAT2011', when: 'Apr 28 · 9 min',  tone: 'warn' as const },
  { score: 54, title: 'Recursion vs. iteration',          code: 'COMP2123', when: 'Apr 26 · 12 min', tone: 'bad' as const },
];

const SESSION_OPTIONS = [
  { letter: 'A', text: 'A subclass provides a specific implementation of a method that is already defined in its superclass.' },
  { letter: 'B', text: 'A class defines multiple methods with the same name but different parameter lists.' },
  { letter: 'C', text: 'A static method is replaced at compile time based on the reference type.' },
  { letter: 'D', text: 'An interface provides a default implementation that all subclasses must use unchanged.' },
];

const DIFFICULTY_STYLES: Record<Difficulty, { bg: string; text: string; label: string }> = {
  easy: { bg: 'bg-green-50',  text: 'text-green-700',  label: 'Easy' },
  med:  { bg: 'bg-amber-50',  text: 'text-amber-700',  label: 'Medium' },
  hard: { bg: 'bg-red-50',    text: 'text-red-700',    label: 'Hard' },
};

const SCORE_STYLES = {
  good: { bg: 'bg-green-50', text: 'text-green-600' },
  warn: { bg: 'bg-amber-50', text: 'text-amber-700' },
  bad:  { bg: 'bg-red-50',   text: 'text-red-600'   },
};

const FILE_TYPES = ['PDF', 'DOCX', 'PPTX', 'TXT', 'MD'];
const QUESTION_COUNTS = [5, 10, 15, 20];

// ─── SVG icons ───────────────────────────────────────────────────────────────

function IconPlus()        { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 5v14M5 12h14" /></svg>; }
function IconChevronDown() { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconCalendar()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconSettings()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function IconSparkle()     { return <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l2.5 7.5L22 11l-7.5 2.5L12 21l-2.5-7.5L2 11l7.5-2.5z" /></svg>; }
function IconClock()       { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>; }
function IconCheck()       { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M9 11l3 3 8-8" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>; }
function IconArrowRight()  { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M5 12h14M13 6l6 6-6 6" /></svg>; }
function IconFile()        { return <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>; }
function IconRetry()       { return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>; }
function IconClose()       { return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M6 6l12 12M18 6L6 18" /></svg>; }
function IconUploadLg()    { return <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M12 16V4m0 0l-4 4m4-4l4 4" /><path d="M20 16v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3" /></svg>; }
function IconCheckLg()     { return <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}><path d="M9 11l3 3 8-8" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>; }

// ─── Sidebar (matches dashboard) ─────────────────────────────────────────────

function Sidebar() {
  return (
    <aside className="w-72 flex-shrink-0 border-r border-gray-100 bg-white">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">My Classes</p>
          <button className="text-[#023e8a] hover:bg-[#023e8a]/10 px-2 py-1 rounded text-xs font-semibold flex items-center gap-1">
            <IconPlus /> Add
          </button>
        </div>
        <div className="space-y-1.5">
          {CLASSES.map(c => (
            <button key={c.code} className="w-full flex items-stretch rounded-lg overflow-hidden hover:bg-gray-50 text-left transition-colors">
              <span className="w-1 flex-shrink-0" style={{ background: c.color }} />
              <div className="flex-1 py-2 pl-3 pr-2 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-900 truncate">{c.code}</p>
                  <span className="text-[10px] text-gray-400 flex-shrink-0">{c.next}</span>
                </div>
                <p className="text-xs text-gray-500 truncate">{c.name}</p>
                {c.dueSoon && (
                  <p className="text-[11px] mt-1 inline-flex items-center gap-1 font-medium" style={{ color: c.color }}>
                    <span className="w-1 h-1 rounded-full" style={{ background: c.color }} />
                    {c.dueSoon}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>

        <button className="mt-4 w-full flex items-center justify-between px-2 py-2 text-xs font-semibold tracking-widest text-gray-400 uppercase hover:text-gray-600">
          <span>Semester 1 · 2025</span>
          <IconChevronDown />
        </button>

        <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
          <Link to="/calendar" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm">
            <IconCalendar /> Calendar
          </Link>
          <Link to="/settings" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm">
            <IconSettings /> Settings
          </Link>
        </div>
      </div>
    </aside>
  );
}

// ─── Filter chip group ────────────────────────────────────────────────────────

type ChipOption = { value: string; label: string; dot?: string };
function FilterGroup({ label, options, value, onChange }: { label: string; options: ChipOption[]; value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (v: string) => {
    if (v === 'all') return onChange(['all']);
    const next = value.filter(x => x !== 'all');
    const has = next.includes(v);
    const out = has ? next.filter(x => x !== v) : [...next, v];
    onChange(out.length ? out : ['all']);
  };
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">{label}</span>
      <div className="inline-flex flex-wrap gap-1.5">
        {options.map(o => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              onClick={() => toggle(o.value)}
              className={`h-7 px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                on ? 'bg-[#023e8a]/10 border-[#023e8a] text-[#023e8a]' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {o.dot && <span className="w-1.5 h-1.5 rounded-full" style={{ background: o.dot }} />}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Quizzes page ─────────────────────────────────────────────────────────────

export default function QuizzesPage() {
  const navigate = useNavigate();
  const [classFilter, setClassFilter] = useState<string[]>(['all']);
  const [typeFilter, setTypeFilter] = useState<string[]>(['all']);
  const [statusFilter, setStatusFilter] = useState<string[]>(['all']);
  const [selectedOpt, setSelectedOpt] = useState<number>(1);
  const [showCreate, setShowCreate] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showEmpty, setShowEmpty] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [qCount, setQCount] = useState(10);

  const clearFilters = () => { setClassFilter(['all']); setTypeFilter(['all']); setStatusFilter(['all']); };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
  };

  const fmtSize = (b: number) => b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;

  // suppress unused warning — navigate kept for future quiz start action
  void navigate;

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Quiz" />

      <div className="flex">
        <Sidebar />

        <main className="flex-1 p-8 min-w-0 max-w-[1400px]">

          {/* ── Page header ──────────────────────────────────────── */}
          <div className="flex items-center justify-between flex-wrap gap-5 mb-5">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Quizzes</h1>
              {!showEmpty && (
                <p className="text-sm text-gray-500 mt-1.5">
                  Upload your lecture slides or notes and the AI Tutor will generate a practice quiz · 12 completed this month
                </p>
              )}
            </div>
            {!showEmpty && (
              <button
                onClick={() => setShowCreate(true)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold transition-colors"
              >
                <IconPlus /> Create Quiz
              </button>
            )}
          </div>

          {!showEmpty && (
            <>
              {/* ── Filters ──────────────────────────────────────── */}
              <div className="rounded-2xl bg-white border border-gray-100 shadow-sm px-4 py-3 flex flex-wrap gap-5 items-center mb-6">
                <FilterGroup
                  label="Class"
                  value={classFilter}
                  onChange={setClassFilter}
                  options={[
                    { value: 'all', label: 'All' },
                    ...CLASSES.map(c => ({ value: c.code, label: c.code, dot: c.color })),
                  ]}
                />
                <FilterGroup
                  label="Type"
                  value={typeFilter}
                  onChange={setTypeFilter}
                  options={[
                    { value: 'all', label: 'All' },
                    { value: 'mcq', label: 'Multiple choice' },
                    { value: 'tf',  label: 'True / False' },
                  ]}
                />
                <FilterGroup
                  label="Status"
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={[
                    { value: 'all',  label: 'All' },
                    { value: 'not',  label: 'Not started' },
                    { value: 'prog', label: 'In progress' },
                    { value: 'done', label: 'Completed' },
                  ]}
                />
                <button onClick={clearFilters} className="ml-auto text-xs font-semibold text-gray-400 hover:text-[#023e8a]">
                  Clear all
                </button>
              </div>

              {/* ── Section header ───────────────────────────────── */}
              <div className="flex items-center justify-between mb-3 px-0.5">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-extrabold tracking-tight">Your quizzes</h2>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase text-[#023e8a]"
                    style={{ background: 'linear-gradient(135deg, rgba(3,4,94,0.08), rgba(0,106,163,0.08))' }}>
                    <IconSparkle /> Generated by AI Tutor
                  </span>
                </div>
                <span className="text-xs font-semibold text-gray-500">3 ready to take</span>
              </div>

              {/* ── Ready quizzes grid ───────────────────────────── */}
              <div className="grid grid-cols-3 gap-3.5 mb-6">
                {READY_QUIZZES.map(q => {
                  const diff = DIFFICULTY_STYLES[q.difficulty];
                  return (
                    <article key={q.title} className="card-hover bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col gap-2.5 cursor-pointer">
                      <div className="flex justify-between items-start gap-2.5">
                        <span className="text-[11px] font-bold tracking-wider px-2.5 py-0.5 rounded-full" style={{ background: q.color + '1a', color: q.color }}>{q.code}</span>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${diff.bg} ${diff.text}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {diff.label}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                        <IconFile /> From {q.source}
                      </span>
                      <h3 className="font-bold text-base leading-tight tracking-tight">{q.title}</h3>
                      <div className="flex items-center gap-3.5 text-xs text-gray-500">
                        <span className="inline-flex items-center gap-1.5"><IconClock /> {q.minutes} min</span>
                        <span className="inline-flex items-center gap-1.5"><IconCheck /> {q.questions} questions</span>
                      </div>
                      <div className="flex justify-between items-center mt-auto pt-2 border-t border-dashed border-gray-100">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#023e8a]">
                          Start practice <IconArrowRight />
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* ── Session + History ────────────────────────────── */}
              <div className="grid gap-5" style={{ gridTemplateColumns: '1.6fr 1fr' }}>

                {/* Active session */}
                <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden self-start">
                  <div className="h-1.5 bg-gray-100 relative">
                    <div className="absolute left-0 top-0 h-full" style={{ width: '60%', background: 'linear-gradient(90deg, #023e8a, #006AA3)' }} />
                  </div>
                  <div className="p-6">
                    <div className="flex justify-between items-center mb-4">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[11px] font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-[#023e8a]/10 text-[#023e8a]">INFO1113</span>
                        <span className="text-xs font-semibold text-gray-500">Question 7 of 10 · Multiple choice</span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-xs font-bold text-gray-700">
                        <IconClock /> 04:32
                      </span>
                    </div>

                    <p className="text-xl font-bold leading-snug tracking-tight mb-5">
                      Which of the following best describes <span className="text-[#023e8a]">method overriding</span> in Java?
                    </p>

                    <div className="grid grid-cols-2 gap-2.5">
                      {SESSION_OPTIONS.map((o, i) => {
                        const sel = selectedOpt === i;
                        return (
                          <button
                            key={o.letter}
                            onClick={() => setSelectedOpt(i)}
                            className={`flex items-center gap-3.5 p-3.5 border-2 rounded-xl text-left transition-colors ${
                              sel ? 'border-[#023e8a] bg-[#023e8a]/5 ring-2 ring-[#023e8a]/10' : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/60'
                            }`}
                          >
                            <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0 transition-colors ${
                              sel ? 'bg-[#023e8a] text-white' : 'bg-gray-100 text-gray-600'
                            }`}>
                              {o.letter}
                            </span>
                            <span className="text-sm leading-snug">{o.text}</span>
                          </button>
                        );
                      })}
                    </div>

                    <details className="mt-4 border border-gray-100 rounded-xl bg-gray-50/40 group">
                      <summary className="cursor-pointer list-none px-4 py-3 flex items-center gap-2.5 text-sm font-semibold text-[#023e8a]">
                        <span className="w-6 h-6 rounded-lg flex items-center justify-center text-white flex-shrink-0"
                          style={{ background: 'linear-gradient(135deg, #03045E, #006AA3)' }}>
                          <IconSparkle />
                        </span>
                        Hint from AI Tutor
                        <svg className="w-3.5 h-3.5 ml-auto text-gray-400 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M6 9l6 6 6-6" /></svg>
                      </summary>
                      <p className="px-4 pb-3.5 pl-[3.25rem] text-sm leading-relaxed text-gray-600">
                        Think about what's happening at runtime versus compile time. <span className="font-semibold text-[#023e8a]">Overriding</span> ties a method call to the actual object type when the method shares the exact same signature as one in the parent class — different from <span className="font-semibold text-[#023e8a]">overloading</span>, which is about same-name methods with different parameter lists.
                      </p>
                    </details>

                    <div className="flex justify-between items-center mt-5 pt-4 border-t border-gray-100">
                      <button className="inline-flex items-center gap-2 h-9 px-3 rounded-lg text-sm font-semibold text-gray-500 hover:bg-gray-100">
                        <IconArrowRight /> Skip
                      </button>
                      <button
                        onClick={() => setShowResults(true)}
                        className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold transition-colors"
                      >
                        Submit answer <IconArrowRight />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Past quizzes */}
                <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 self-start">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-sm font-bold">Past quizzes</h3>
                    <a className="text-[11px] font-semibold text-[#023e8a] hover:underline cursor-pointer">View all →</a>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {PAST_QUIZZES.map(p => {
                      const s = SCORE_STYLES[p.tone];
                      return (
                        <div key={p.title} className="flex items-center gap-3 py-3">
                          <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center flex-shrink-0 ${s.bg} ${s.text}`}>
                            <b className="text-sm font-extrabold leading-none">{p.score}%</b>
                            <span className="text-[9px] font-bold tracking-wider mt-0.5 opacity-80">SCORE</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate">{p.title}</p>
                            <p className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-2">
                              <span className="text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600">{p.code}</span>
                              <span>· {p.when}</span>
                            </p>
                          </div>
                          <button title="Retake" className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-[#023e8a]/10 hover:text-[#023e8a] text-gray-600 flex items-center justify-center flex-shrink-0">
                            <IconRetry />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <button className="mt-3 w-full h-8 rounded-lg border border-gray-200 hover:border-gray-300 text-xs font-semibold text-gray-700">
                    View results from previous semester
                  </button>
                </section>
              </div>
            </>
          )}

          {/* ── Empty state ──────────────────────────────────────── */}
          {showEmpty && (
            <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white p-12 text-center">
              <div className="w-16 h-16 rounded-2xl mx-auto mb-3.5 flex items-center justify-center text-white"
                style={{ background: 'linear-gradient(135deg, #03045E, #023e8a 60%, #006AA3)' }}>
                <IconCheckLg />
              </div>
              <h3 className="text-lg font-extrabold tracking-tight mb-1.5">No quizzes yet</h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed mb-4">
                Upload your lecture slides, notes or readings and the AI Tutor will generate a practice quiz from the material.
              </p>
              <button
                onClick={() => setShowCreate(true)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold"
              >
                <IconPlus /> Create your first quiz
              </button>
            </div>
          )}

          <p className="text-xs text-gray-400 mt-6">
            {showEmpty ? '' : 'Showing 1 active quiz · 12 completed.'}{' '}
            <button onClick={() => setShowEmpty(s => !s)} className="text-[#023e8a] font-semibold hover:underline">
              {showEmpty ? '← Back to quizzes' : 'Preview empty state →'}
            </button>
          </p>
        </main>
      </div>

      {/* ── Create Quiz modal ────────────────────────────────────── */}
      {showCreate && (
        <div className="fixed inset-0 bg-gray-900/45 backdrop-blur-sm flex items-center justify-center z-50 p-5"
          onClick={e => e.target === e.currentTarget && setShowCreate(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-[620px] max-w-full overflow-hidden">
            <div className="flex justify-between items-start gap-4 px-6 py-5 border-b border-gray-100">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight">Create a new quiz</h2>
                <p className="text-sm text-gray-500 mt-0.5">Upload your lecture slides, notes, or readings — the AI Tutor will generate a multiple-choice quiz from the material.</p>
              </div>
              <button onClick={() => setShowCreate(false)} className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center flex-shrink-0">
                <IconClose />
              </button>
            </div>

            <div className="px-6 pt-5 pb-2">
              <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-2">Source material</label>
              <label
                onDragEnter={e => { e.preventDefault(); setDragOver(true); }}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={`block border-2 border-dashed rounded-2xl py-7 px-5 text-center cursor-pointer transition-colors ${
                  dragOver ? 'border-[#023e8a] bg-[#023e8a]/5' : 'border-gray-200 bg-gray-50/40 hover:border-[#023e8a] hover:bg-[#023e8a]/5'
                }`}
              >
                <div className="w-14 h-14 mx-auto mb-3 rounded-2xl flex items-center justify-center text-[#023e8a]"
                  style={{ background: 'linear-gradient(135deg, rgba(3,4,94,0.10), rgba(0,106,163,0.12))' }}>
                  <IconUploadLg />
                </div>
                <p className="text-sm font-bold text-gray-900">
                  Drop files here or <span className="text-[#023e8a] underline underline-offset-2">browse to upload</span>
                </p>
                <p className="text-xs text-gray-500 mt-1.5">Max 50MB per file · up to 5 files</p>
                <div className="inline-flex flex-wrap gap-1.5 mt-3 justify-center">
                  {FILE_TYPES.map(t => (
                    <span key={t} className="text-[10px] font-bold tracking-wider text-gray-600 bg-white border border-gray-200 px-2 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.pptx,.txt,.md"
                  className="hidden"
                  onChange={e => {
                    if (e.target.files) setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
                    e.target.value = '';
                  }}
                />
              </label>

              {files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center gap-3 px-3 py-2.5 border border-gray-100 rounded-xl bg-white">
                      <div className="w-8 h-8 rounded-lg bg-[#023e8a]/10 text-[#023e8a] flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{f.name}</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">{fmtSize(f.size)} · uploaded</p>
                      </div>
                      <button
                        onClick={() => setFiles(p => p.filter((_, j) => j !== i))}
                        className="w-7 h-7 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 flex items-center justify-center"
                        title="Remove"
                      >
                        <IconClose />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3.5 mt-5">
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Class</span>
                  <select className="h-10 border border-gray-200 rounded-lg px-3 text-sm focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/10 outline-none">
                    {CLASSES.map(c => <option key={c.code}>{c.code} — {c.name}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Difficulty</span>
                  <select defaultValue="Medium" className="h-10 border border-gray-200 rounded-lg px-3 text-sm focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/10 outline-none">
                    <option>Easy</option><option>Medium</option><option>Hard</option><option>Mixed</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Question count</span>
                  <div className="flex gap-1.5">
                    {QUESTION_COUNTS.map(n => (
                      <button
                        key={n}
                        onClick={() => setQCount(n)}
                        className={`flex-1 h-10 rounded-lg border text-sm font-semibold transition-colors ${
                          qCount === n ? 'bg-[#023e8a]/10 border-[#023e8a] text-[#023e8a]' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Question type</span>
                  <select className="h-10 border border-gray-200 rounded-lg px-3 text-sm focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/10 outline-none">
                    <option>Multiple choice</option><option>True / False</option><option>Mixed (MCQ + T/F)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center px-6 py-4 bg-gray-50/60 border-t border-gray-100 mt-4">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#023e8a]">
                <IconSparkle /> Generated by AI Tutor · ~30s
              </span>
              <div className="flex gap-2">
                <button onClick={() => setShowCreate(false)} className="h-10 px-4 rounded-lg border border-gray-200 hover:border-gray-300 text-sm font-semibold text-gray-700">
                  Cancel
                </button>
                <button onClick={() => setShowCreate(false)} className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold">
                  Generate quiz <IconArrowRight />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Results modal ────────────────────────────────────────── */}
      {showResults && (
        <div className="fixed inset-0 bg-gray-900/45 backdrop-blur-sm flex items-center justify-center z-50 p-5"
          onClick={e => e.target === e.currentTarget && setShowResults(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-[560px] max-w-full overflow-hidden">
            <div className="relative px-7 py-7 text-center text-white"
              style={{ background: 'linear-gradient(135deg, #03045E, #023e8a 55%, #006AA3)' }}>
              <button onClick={() => setShowResults(false)} className="absolute top-3.5 right-3.5 w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center">
                <IconClose />
              </button>
              <div className="relative w-32 h-32 mx-auto">
                <svg viewBox="0 0 130 130" className="-rotate-90">
                  <circle cx="65" cy="65" r="56" stroke="rgba(255,255,255,0.18)" strokeWidth={10} fill="none" />
                  <circle cx="65" cy="65" r="56" stroke="#A5E6F3" strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray={351.86} strokeDashoffset={70.4} />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-4xl font-extrabold tracking-tight">80%</div>
                <div className="absolute left-0 right-0 bottom-4 text-center text-[9.5px] font-bold tracking-widest text-white/70 uppercase">Score</div>
              </div>
              <h2 className="text-xl font-extrabold tracking-tight mt-2">Nice work!</h2>
              <p className="text-sm text-white/80">OOP Quiz 4 — Polymorphism &amp; Inheritance</p>
            </div>
            <div className="grid grid-cols-3 border-t border-gray-100">
              <div className="py-4 text-center border-r border-gray-100">
                <b className="text-lg font-extrabold text-green-600 block">8</b>
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mt-0.5 block">Correct</span>
              </div>
              <div className="py-4 text-center border-r border-gray-100">
                <b className="text-lg font-extrabold text-red-600 block">2</b>
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mt-0.5 block">Incorrect</span>
              </div>
              <div className="py-4 text-center">
                <b className="text-lg font-extrabold block">6:24</b>
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mt-0.5 block">Time taken</span>
                <span className="text-[11px] font-bold text-green-600 mt-1 inline-flex items-center gap-1">
                  <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M19 14l-7-7-7 7" /></svg> +12% vs last
                </span>
              </div>
            </div>
            <div className="flex gap-2 px-5 py-4 bg-gray-50/60 border-t border-gray-100">
              <button className="flex-1 h-10 rounded-lg border border-gray-200 hover:border-gray-300 text-sm font-semibold text-gray-700">
                Review answers
              </button>
              <button className="flex-1 inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold">
                <IconRetry /> Retry quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
