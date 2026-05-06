import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AppTopBar from '../components/AppTopBar';

// --- Static data ---

type ClassRow = {
  code: string;
  name: string;
  color: string;
  next: string;
  dueSoon: string | null;
  due?: { title: string; sub: string; days: number } | null;
  avg: number;
  delta: number;
  materials: number;
  goalDone: number;
  goalTotal: number;
};

const CLASSES: ClassRow[] = [
  {
    code: 'COMP2123', name: 'Data Structures & Algorithms', color: '#023e8a',
    next: 'Tue 10:00', dueSoon: 'Assignment 2 — Fri',
    due: { title: 'Assignment 2 — Graph Algorithms', sub: 'Due Friday · 23% complete', days: 2 },
    avg: 82, delta: 4, materials: 14, goalDone: 3.2, goalTotal: 4,
  },
  {
    code: 'INFO1113', name: 'Object-Oriented Programming', color: '#0099B8',
    next: 'Wed 14:00', dueSoon: 'Quiz 4 — Thu',
    due: { title: 'Quiz 4 — Inheritance & Polymorphism', sub: 'Opens Thu 09:00 · 30 min', days: 1 },
    avg: 76, delta: -2, materials: 11, goalDone: 2, goalTotal: 3,
  },
  {
    code: 'ECON1001', name: 'Introductory Microeconomics', color: '#7C3AED',
    next: 'Mon 09:00', dueSoon: null,
    due: null,
    avg: 88, delta: 3, materials: 9, goalDone: 1.5, goalTotal: 2,
  },
  {
    code: 'STAT2011', name: 'Probability & Estimation', color: '#D97706',
    next: 'Thu 11:00', dueSoon: 'Lab report — Sun',
    due: { title: 'Lab report — Estimators', sub: 'Due Sunday 23:59', days: 4 },
    avg: 68, delta: -5, materials: 12, goalDone: 1, goalTotal: 3,
  },
  {
    code: 'PHIL1012', name: 'Introductory Logic', color: '#059669',
    next: 'Fri 13:00', dueSoon: null,
    due: null,
    avg: 91, delta: 2, materials: 7, goalDone: 2.5, goalTotal: 2,
  },
];

const DETAIL: Record<string, {
  materials: { title: string; type: 'PDF' | 'PPTX' | 'MP4' | 'DOCX'; sub: string }[];
  deadlines: { month: string; day: string; title: string; sub: string; days: number; primary?: boolean }[];
  weak: { topic: string; sub: string; pct: number }[];
}> = {
  COMP2123: {
    materials: [
      { title: 'Week 9 — Graph Algorithms', type: 'PPTX', sub: 'Uploaded 2h ago · processed' },
      { title: 'Lecture Recording — Dijkstra', type: 'MP4', sub: 'Just now · processing' },
      { title: 'Tute 8 — Shortest paths', type: 'PDF', sub: 'Yesterday · processed' },
      { title: 'Assignment 2 brief', type: 'DOCX', sub: '2 days ago · processed' },
    ],
    deadlines: [
      { month: 'APR', day: '18', title: 'DSA Assignment 2', sub: 'Friday · 23:59 · Worth 15%', days: 2, primary: true },
      { month: 'APR', day: '29', title: 'Tute 9 submission', sub: 'Tuesday · in tutorial', days: 13 },
      { month: 'MAY', day: '09', title: 'Mid-semester quiz', sub: 'In-class · 45 min · Worth 10%', days: 23 },
      { month: 'JUN', day: '12', title: 'Final exam', sub: '2 hours · Worth 50%', days: 57 },
    ],
    weak: [
      { topic: 'Recurrence relations', sub: '3 quizzes · last 2 wks', pct: 42 },
      { topic: 'Master theorem', sub: '2 quizzes · last week', pct: 55 },
      { topic: 'DFS vs BFS tradeoffs', sub: 'Tute 7 feedback', pct: 63 },
      { topic: 'Greedy proofs', sub: 'Assignment 1 feedback', pct: 68 },
    ],
  },
  INFO1113: {
    materials: [
      { title: 'Week 8 — Inheritance', type: 'PPTX', sub: 'Yesterday · processed' },
      { title: 'Tute 6 starter code', type: 'DOCX', sub: '2 days ago · processed' },
      { title: 'Java collections cheat-sheet', type: 'PDF', sub: '3 days ago · processed' },
    ],
    deadlines: [
      { month: 'APR', day: '17', title: 'Quiz 4', sub: 'Thursday · 30 min · Worth 5%', days: 1, primary: true },
      { month: 'MAY', day: '02', title: 'Project milestone', sub: 'Friday · Worth 20%', days: 16 },
      { month: 'JUN', day: '14', title: 'Final exam', sub: '2 hours · Worth 50%', days: 59 },
    ],
    weak: [
      { topic: 'Inheritance vs. composition', sub: 'Quiz 3 feedback', pct: 58 },
      { topic: 'Generics & bounded types', sub: 'Tute 5 feedback', pct: 62 },
    ],
  },
  ECON1001: {
    materials: [
      { title: 'Ch. 7 — Consumer Theory', type: 'PDF', sub: 'Yesterday · processed' },
      { title: 'Lecture 14 — Indifference curves', type: 'PPTX', sub: '3 days ago · processed' },
    ],
    deadlines: [
      { month: 'APR', day: '30', title: 'Tutorial submission', sub: 'Wednesday · in tutorial', days: 14 },
      { month: 'MAY', day: '21', title: 'Mid-semester essay', sub: '1500 words · Worth 25%', days: 35 },
    ],
    weak: [
      { topic: 'Marginal rate of substitution', sub: 'Quiz 2 feedback', pct: 63 },
    ],
  },
  STAT2011: {
    materials: [
      { title: 'Tute 5 answers', type: 'PDF', sub: '5m ago · failed to process' },
      { title: 'Lab notebook — MLE', type: 'DOCX', sub: 'Yesterday · processed' },
    ],
    deadlines: [
      { month: 'APR', day: '20', title: 'Lab report — Estimators', sub: 'Sunday · 23:59 · Worth 10%', days: 4, primary: true },
      { month: 'MAY', day: '15', title: 'Mid-semester test', sub: 'In-class · 60 min · Worth 20%', days: 29 },
    ],
    weak: [
      { topic: 'Maximum likelihood', sub: 'Lab 4 feedback', pct: 51 },
      { topic: 'Confidence intervals', sub: 'Quiz 3 feedback', pct: 60 },
    ],
  },
  PHIL1012: {
    materials: [
      { title: 'Week 8 — Predicate logic', type: 'PPTX', sub: '2 days ago · processed' },
      { title: 'Tute 7 — Translations', type: 'PDF', sub: '4 days ago · processed' },
    ],
    deadlines: [
      { month: 'MAY', day: '08', title: 'Essay 1', sub: '1200 words · Worth 30%', days: 22 },
      { month: 'JUN', day: '10', title: 'Final exam', sub: '2 hours · Worth 50%', days: 55 },
    ],
    weak: [
      { topic: 'Quantifier scope', sub: 'Tute 6 feedback', pct: 66 },
    ],
  },
};

// --- Icons ---

function IconPlus()        { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconChevronDown() { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconCalendar()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconSettings()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function IconClock()       { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" d="M12 7v5l3 2" /></svg>; }
function IconArrow()       { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 5l7 7-7 7" /></svg>; }
function IconSparkle()     { return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2z" /></svg>; }
function IconDoc()         { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>; }
function IconCheckBig()    { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 12l5 5L20 7" /></svg>; }
function IconBook()        { return <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" /><path d="M4 19.5V21h16v-4" /></svg>; }
function IconFilter()      { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M3 6h18M6 12h12M10 18h4" /></svg>; }

// Suppress unused warning — kept for potential future use
void IconClock;

const FILE_TYPE_COLORS: Record<string, string> = {
  PDF:  'bg-red-100 text-red-700',
  PPTX: 'bg-orange-100 text-orange-700',
  MP4:  'bg-purple-100 text-purple-700',
  DOCX: 'bg-sky-100 text-sky-700',
};

// --- Sidebar ---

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
            <button key={c.code} className="w-full flex items-stretch rounded-lg overflow-hidden hover:bg-gray-50 text-left group transition-colors">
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
          <Link to="/calendar" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm cursor-pointer">
            <IconCalendar /> Calendar
          </Link>
          <Link to="/settings" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm cursor-pointer">
            <IconSettings /> Settings
          </Link>
        </div>
      </div>
    </aside>
  );
}

// --- Class card ---

function ClassCard({
  c, selected, onSelect, onOpen, onTutor,
}: {
  c: ClassRow;
  selected: boolean;
  onSelect: () => void;
  onOpen: () => void;
  onTutor: () => void;
}) {
  const goalPct = Math.min(100, Math.round((c.goalDone / c.goalTotal) * 100));
  const hasDue = !!c.due;

  return (
    <article
      onClick={onSelect}
      className={`card-hover bg-white border rounded-2xl shadow-sm overflow-hidden flex cursor-pointer transition-all ${
        selected ? 'border-[#023e8a]/30' : 'border-gray-100'
      }`}
    >
      <span className="w-1.5 flex-shrink-0" style={{ background: c.color }} />
      <div className="flex-1 p-5 min-w-0">

        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <span
              className="inline-flex items-center text-[11px] font-bold tracking-wider px-2.5 py-1 rounded-full"
              style={{ background: c.color + '15', color: c.color }}
            >
              {c.code}
            </span>
            <h3 className="text-base font-extrabold text-gray-900 leading-tight mt-2">{c.name}</h3>
          </div>
        </div>

        <div
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 mb-4 ${
            hasDue ? 'bg-orange-50 border border-orange-200' : 'bg-gray-50 border border-gray-100'
          }`}
        >
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-white flex-shrink-0 ${hasDue ? 'bg-orange-400' : 'bg-gray-300'}`}>
            {hasDue ? <IconDoc /> : <IconCheckBig />}
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold truncate ${hasDue ? 'text-orange-900' : 'text-gray-600'}`}>
              {hasDue ? c.due!.title : 'No upcoming deadlines'}
            </p>
            <p className={`text-[11px] truncate ${hasDue ? 'text-orange-700/80' : 'text-gray-400'}`}>
              {hasDue ? c.due!.sub : "You're all caught up"}
            </p>
          </div>
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
              hasDue ? 'bg-orange-200 text-orange-900' : 'bg-gray-200 text-gray-500'
            }`}
          >
            {hasDue ? `${c.due!.days}d` : '✓'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-gray-50 border border-gray-100 rounded-xl px-3 py-2.5">
            <p className="text-[10px] font-bold tracking-wider text-gray-400 uppercase">AI-marked avg</p>
            <p className="text-xl font-extrabold text-gray-900 mt-1 flex items-baseline gap-2">
              {c.avg}%
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${c.delta >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {c.delta >= 0 ? '↑' : '↓'} {Math.abs(c.delta)}%
              </span>
            </p>
          </div>
          <div className="bg-gray-50 border border-gray-100 rounded-xl px-3 py-2.5">
            <p className="text-[10px] font-bold tracking-wider text-gray-400 uppercase">Materials</p>
            <p className="text-xl font-extrabold text-gray-900 mt-1">
              {c.materials}
              <span className="text-[11px] font-semibold text-gray-500 ml-1">this term</span>
            </p>
          </div>
        </div>

        <div className="mb-4">
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-[10px] font-bold tracking-wider text-gray-500 uppercase">Weekly study goal</span>
            <span className="text-xs font-bold text-gray-900">{c.goalDone} / {c.goalTotal} hrs</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${goalPct}%`, background: `linear-gradient(90deg, ${c.color}, ${c.color}cc)` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); onTutor(); }}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold"
            style={{ background: c.color + '15', color: c.color }}
          >
            <IconSparkle /> AI Tutor
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onOpen(); }}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-semibold text-white hover:opacity-90"
            style={{ background: c.color }}
          >
            Open <IconArrow />
          </button>
        </div>
      </div>
    </article>
  );
}

// --- Detail panel ---

function DetailPanel({ c }: { c: ClassRow }) {
  const d = DETAIL[c.code];
  return (
    <section
      className="rounded-2xl bg-white border border-gray-100 shadow-sm p-6 mb-6"
      style={{ borderTop: `4px solid ${c.color}` }}
    >
      <div className="flex items-start justify-between gap-4 mb-5">
        <h2 className="text-xl font-extrabold text-gray-900 leading-tight">{c.name}</h2>
        <div className="flex flex-wrap gap-2">
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-green-100 text-green-700 border border-green-200">On track</span>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 border border-gray-200">Wk 9 of 13</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div>
          <p className="text-[11px] font-bold tracking-widest text-gray-400 uppercase mb-3">Recent materials</p>
          <div className="space-y-2">
            {d.materials.map((m, i) => (
              <div key={i} className="flex items-start gap-2.5 p-2.5 border border-gray-100 rounded-lg">
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${FILE_TYPE_COLORS[m.type]}`}>{m.type}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{m.title}</p>
                  <p className="text-[11px] text-gray-400 truncate mt-0.5">{m.sub}</p>
                </div>
              </div>
            ))}
          </div>
          <a className="text-[11px] font-semibold text-[#023e8a] hover:underline mt-2 inline-block cursor-pointer">
            View all {c.materials} materials →
          </a>
        </div>

        <div>
          <p className="text-[11px] font-bold tracking-widest text-gray-400 uppercase mb-3">Upcoming deadlines</p>
          <div className="space-y-1">
            {d.deadlines.map((dl, i) => (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-b-0">
                <div
                  className="w-10 h-10 rounded-lg flex flex-col items-center justify-center flex-shrink-0"
                  style={{ background: dl.primary ? c.color + '15' : '#f4f5f8' }}
                >
                  <span className="text-[9px] font-bold uppercase" style={{ color: dl.primary ? c.color : '#475569' }}>{dl.month}</span>
                  <span className="text-sm font-extrabold leading-none" style={{ color: dl.primary ? c.color : '#475569' }}>{dl.day}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{dl.title}</p>
                  <p className="text-[11px] text-gray-400 truncate mt-0.5">{dl.sub}</p>
                </div>
                <span
                  className="text-[11px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                  style={{ background: dl.primary ? c.color + '15' : '#f4f5f8', color: dl.primary ? c.color : '#475569' }}
                >
                  {dl.days}d
                </span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[11px] font-bold tracking-widest text-gray-400 uppercase mb-3">Weak topics · AI analysis</p>
          <div className="space-y-1">
            {d.weak.map((w, i) => (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-b-0">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-extrabold flex-shrink-0 relative"
                  style={{ background: `conic-gradient(${c.color} ${w.pct}%, #eef0f5 0)`, color: c.color }}
                >
                  <span className="absolute inset-1 rounded-full bg-white" />
                  <span className="relative">{w.pct}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{w.topic}</p>
                  <p className="text-[11px] text-gray-400 truncate mt-0.5">{w.sub}</p>
                </div>
                <button className="text-[11px] font-semibold flex-shrink-0" style={{ color: c.color }}>Practice →</button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        className="mt-5 rounded-xl p-4 flex items-center gap-3 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #03045E 0%, #006AA3 60%, #0099B8 100%)' }}
      >
        <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full opacity-30"
          style={{ background: 'radial-gradient(circle, #A5E6F3, transparent 60%)' }} />
        <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center backdrop-blur-sm flex-shrink-0">
          <IconSparkle />
        </div>
        <div className="flex-1 min-w-0 relative">
          <p className="text-sm font-bold">Ask the AI tutor about {c.code}</p>
          <p className="text-[11px] opacity-80 mt-0.5">Context-aware to your {c.materials} uploaded materials</p>
        </div>
        <button className="bg-white text-[#023e8a] text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 flex-shrink-0 relative">
          Open AI Tutor <IconArrow />
        </button>
      </div>
    </section>
  );
}

// --- Empty state ---

function EmptyState() {
  return (
    <div className="rounded-2xl bg-white border-2 border-dashed border-gray-200 p-12 text-center">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center text-white mx-auto mb-4"
        style={{ background: 'linear-gradient(135deg, #03045E, #023e8a 60%, #006AA3)' }}
      >
        <IconBook />
      </div>
      <h3 className="text-lg font-extrabold text-gray-900 mb-1">No classes yet</h3>
      <p className="text-sm text-gray-500 max-w-sm mx-auto mb-4 leading-relaxed">
        Add your enrolled classes to get a personalised dashboard, deadline tracking and an AI tutor that knows your syllabus.
      </p>
      <button className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-xs font-semibold">
        <IconPlus /> Add your first class
      </button>
    </div>
  );
}

// --- Page ---

export default function ClassesPage() {
  useAuth();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string>('COMP2123');
  const [tab, setTab] = useState<'active' | 'past' | 'archived'>('active');
  const [showEmpty, setShowEmpty] = useState(false);
  const [semester, setSemester] = useState('Semester 1 · 2025');

  const sel = CLASSES.find(c => c.code === selected) ?? CLASSES[0];

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Classes" />

      <div className="flex">
        <Sidebar />

        <main className="flex-1 p-8 min-w-0 max-w-[1240px]">
          <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">My Classes</h1>
              <p className="text-sm text-gray-500 mt-1">
                {CLASSES.length} enrolled · {semester} · 3 deadlines this week
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex bg-white border border-gray-200 rounded-lg p-0.5">
                <select
                  value={semester}
                  onChange={e => setSemester(e.target.value)}
                  className="appearance-none bg-transparent text-xs font-semibold text-gray-900 px-3 pr-8 h-9 outline-none cursor-pointer"
                  style={{
                    backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8' fill='%236b7693'><path d='M1 1l5 5 5-5'/></svg>\")",
                    backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', backgroundSize: '10px',
                  }}
                >
                  <option>Semester 1 · 2025</option>
                  <option>Semester 2 · 2024</option>
                  <option>Semester 1 · 2024</option>
                </select>
              </div>
              <button className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-900 hover:border-gray-300">
                <IconFilter /> Filter
              </button>
              <button className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-xs font-semibold">
                <IconPlus /> Add Class
              </button>
            </div>
          </div>

          <div className="flex gap-2 mb-5">
            {([
              ['active', `Active · ${CLASSES.length}`],
              ['past', 'Past semesters'],
              ['archived', 'Archived'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
                  tab === id
                    ? 'bg-[#023e8a] border-[#023e8a] text-white'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-[#023e8a] hover:text-[#023e8a]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {showEmpty ? (
            <EmptyState />
          ) : (
            <>
              <section className="grid grid-cols-2 gap-4 mb-6">
                {CLASSES.map(c => (
                  <ClassCard
                    key={c.code}
                    c={c}
                    selected={selected === c.code}
                    onSelect={() => setSelected(c.code)}
                    onOpen={() => navigate(`/classes/${c.code}`)}
                    onTutor={() => navigate(`/ai-tutor?class=${c.code}`)}
                  />
                ))}

                <article
                  className="bg-[#fbfcfe] border border-dashed border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-[#023e8a] min-h-[340px]"
                >
                  <div className="w-14 h-14 rounded-2xl bg-[#eaf0fb] text-[#023e8a] flex items-center justify-center mb-3">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                      <path strokeLinecap="round" d="M12 5v14M5 12h14" />
                    </svg>
                  </div>
                  <p className="text-sm font-extrabold text-gray-900">Add another class</p>
                  <p className="text-xs text-gray-500 max-w-[240px] mt-1 leading-relaxed">
                    Search by code (e.g. COMP3308) or paste a Canvas link to import the syllabus.
                  </p>
                </article>
              </section>

              <DetailPanel c={sel} />
            </>
          )}

          <p className="text-xs text-gray-400 mt-2">
            Showing {CLASSES.length} enrolled classes.{' '}
            <button onClick={() => setShowEmpty(s => !s)} className="text-[#023e8a] font-semibold hover:underline">
              {showEmpty ? '← Back to classes' : 'Preview empty state →'}
            </button>
          </p>
        </main>
      </div>
    </div>
  );
}
