import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppTopBar from '../components/AppTopBar';
import { useCourses } from '../hooks/useCourses';
import { Course } from '../services/course-service';

const CLASS_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#64748b'];

type Status = 'not' | 'prog' | 'done';
type Format = 'short' | 'long' | 'mix';

interface PracticeSet {
  id: string;
  title: string;
  classCode: string;
  classColor: string;
  classBg: string;
  format: Exclude<Format, 'mix'>;
  source: string;
  minutes: number;
  questionCount: number;
  status: Status;
}

const PRACTICE_SETS: PracticeSet[] = [
  { id: '1', title: 'Explain the intuition behind Dijkstra', classCode: 'COMP2123', classColor: '#023e8a', classBg: 'rgba(2,62,138,0.10)', format: 'short', source: 'Lecture 8 — Graph algorithms.pdf', minutes: 12, questionCount: 5, status: 'not' },
  { id: '2', title: 'Design critique: inheritance vs composition', classCode: 'INFO1113', classColor: '#0099B8', classBg: 'rgba(0,153,184,0.12)', format: 'long', source: 'Week 6 — OOP design.pptx', minutes: 25, questionCount: 3, status: 'prog' },
  { id: '3', title: 'Argue: is soundness sufficient?', classCode: 'PHIL1012', classColor: '#059669', classBg: 'rgba(5,150,105,0.12)', format: 'long', source: 'Reading 4 — Validity.pdf', minutes: 30, questionCount: 2, status: 'not' },
];

interface PastSet { score: number; title: string; classCode: string; format: Exclude<Format, 'mix'>; date: string; }

const PAST_SETS: PastSet[] = [
  { score: 90, title: 'BFS vs DFS — when to use which', classCode: 'COMP2123', format: 'short', date: 'May 5' },
  { score: 84, title: 'Discuss elasticity in everyday goods', classCode: 'ECON1001', format: 'long', date: 'May 3' },
  { score: 72, title: 'Counterexamples in propositional logic', classCode: 'PHIL1012', format: 'short', date: 'Apr 30' },
  { score: 65, title: 'Hypothesis testing walkthrough', classCode: 'STAT2011', format: 'long', date: 'Apr 27' },
  { score: 51, title: 'Recursion: write a base case', classCode: 'COMP2123', format: 'short', date: 'Apr 24' },
];

const IconPlus = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>;
const IconChevronDown = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>;
const IconCalendar = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>;
const IconSettings = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="12" cy="12" r="3" /><path strokeLinecap="round" d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" /></svg>;
const IconClock = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" d="M12 7v5l3 2" /></svg>;
const IconList = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h10" /></svg>;
const IconFile = () => <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path strokeLinecap="round" d="M14 2v6h6" /></svg>;
const IconSparkle = () => <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l2.5 7.5L22 11l-7.5 2.5L12 21l-2.5-7.5L2 11l7.5-2.5z" /></svg>;
const IconArrowRight = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" d="M5 12h14M13 6l6 6-6 6" /></svg>;
const IconRetry = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M3 12a9 9 0 1 0 3-6.7" /><path strokeLinecap="round" d="M3 4v5h5" /></svg>;
const IconClose = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" /></svg>;
const IconUploadLg = () => <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>;
const IconCheckSmall = () => <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" d="M5 12l5 5L20 7" /></svg>;
const IconXSmall = () => <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" /></svg>;

function Sidebar({ courses, isLoading, onSelect }: { courses: Course[]; isLoading: boolean; onSelect: (id: number) => void }) {
  return (
    <aside className="w-72 flex-shrink-0 border-r border-gray-100 bg-white">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">My Classes</p>
          <button className="text-[#023e8a] hover:bg-[#023e8a]/10 px-2 py-1 rounded text-xs font-semibold flex items-center gap-1"><IconPlus /> Add</button>
        </div>
        <div className="space-y-1.5">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-14 rounded-lg bg-gray-100 animate-pulse" />)
          ) : courses.length === 0 ? (
            <p className="text-xs text-gray-400 px-2 py-3">No classes yet</p>
          ) : (
            courses.map((c, i) => {
              const color = CLASS_COLORS[i % CLASS_COLORS.length];
              return (
                <button key={c.id} onClick={() => onSelect(c.id)} className="w-full flex items-stretch rounded-lg overflow-hidden hover:bg-gray-50 text-left group transition-colors">
                  <span className="w-1 flex-shrink-0" style={{ background: color }} />
                  <div className="flex-1 py-2 pl-3 pr-2 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{c.code}</p>
                    <p className="text-xs text-gray-500 truncate">{c.name}</p>
                  </div>
                </button>
              );
            })
          )}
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

function FormatPill({ format, size = 'md' }: { format: Exclude<Format, 'mix'>; size?: 'sm' | 'md' }) {
  const cls = format === 'short' ? 'bg-sky-100 text-sky-700' : 'bg-violet-100 text-violet-700';
  const txt = format === 'short' ? 'Short' : 'Long';
  const label = size === 'md' ? `${txt} answer` : txt;
  const padding = size === 'md' ? 'px-2.5 py-0.5' : 'px-1.5 py-px';
  const fs = size === 'md' ? 'text-[10.5px]' : 'text-[9.5px]';
  return <span className={`inline-flex items-center font-bold uppercase tracking-wider rounded-full ${padding} ${fs} ${cls}`}>{label}</span>;
}

function ChipRow<T extends string>({ label, options, value, onChange }: { label: string; options: { v: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400">{label}</span>
      <div className="flex gap-1.5">
        {options.map(o => (
          <button key={o.v} onClick={() => onChange(o.v)} className={`px-3 py-1.5 rounded-full text-[12.5px] font-semibold border transition-colors ${value === o.v ? 'bg-[#023e8a] text-white border-[#023e8a]' : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'}`}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

function PracticeCard({ set }: { set: PracticeSet }) {
  return (
    <article className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5 flex flex-col gap-3 hover:shadow-md transition-shadow cursor-pointer">
      <div className="flex items-center gap-2">
        <span className="text-[10.5px] font-bold tracking-wider px-2 py-0.5 rounded-full" style={{ background: set.classBg, color: set.classColor }}>{set.classCode}</span>
        <FormatPill format={set.format} />
      </div>
      <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-400 font-medium"><IconFile /> From {set.source}</span>
      <h3 className="text-[15.5px] font-bold text-gray-900 leading-snug">{set.title}</h3>
      <div className="flex items-center gap-4 text-[12px] text-gray-500 font-medium mt-auto pt-1">
        <span className="inline-flex items-center gap-1.5"><IconClock /> {set.minutes} min</span>
        <span className="inline-flex items-center gap-1.5"><IconList /> {set.questionCount} questions</span>
      </div>
    </article>
  );
}

function ActiveSession({ onSubmit }: { onSubmit: () => void }) {
  const [tab, setTab] = useState<'long' | 'short'>('long');
  const [longText, setLongText] = useState('');
  const [shortText, setShortText] = useState('');
  const longCount = longText.trim() === '' ? 0 : longText.trim().split(/\s+/).length;
  const shortCount = shortText.trim() === '' ? 0 : shortText.trim().split(/\s+/).length;
  const longStatus = longCount >= 108 ? { txt: 'On track', cls: 'text-green-600' } : { txt: 'Keep going', cls: 'text-gray-400' };
  const shortStatus = shortCount > 60 ? { txt: 'Trim it down', cls: 'text-amber-700' } : shortCount > 0 ? { txt: 'On track', cls: 'text-green-600' } : { txt: 'Keep it brief', cls: 'text-gray-400' };

  return (
    <section className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden">
      <div className="h-1 bg-gray-100"><div className="h-full bg-[#023e8a] transition-all" style={{ width: tab === 'long' ? '40%' : '25%' }} /></div>
      <div className="p-6">
        <div className="inline-flex gap-1.5 p-1 bg-gray-100 rounded-lg mb-5">
          {(['long', 'short'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-3.5 py-1.5 rounded-md text-[12px] font-semibold transition-all ${tab === t ? 'bg-white text-[#023e8a] shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>{t === 'long' ? 'Long answer' : 'Short answer'}</button>
          ))}
        </div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-bold tracking-wider px-2 py-0.5 rounded-full" style={{ background: 'rgba(2,62,138,0.10)', color: '#023e8a' }}>COMP2123</span>
            <span className="text-[12px] text-gray-500 font-medium">{tab === 'long' ? 'Question 2 of 5 · Long answer' : 'Question 3 of 8 · Short answer'}</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11.5px] text-gray-500 font-semibold"><IconClock /> {tab === 'long' ? '12:08' : '03:42'}</span>
        </div>
        {tab === 'long' ? (
          <>
            <p className="text-[16px] text-gray-900 leading-relaxed mb-1">Compare and contrast <em>stack-based</em> and <em>heap-based</em> memory allocation. Discuss when each is preferred and the trade-offs involved.</p>
            <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-3">Suggested length · ~180 words</p>
            <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
              <textarea value={longText} onChange={e => setLongText(e.target.value)} placeholder="Type your answer here. The AI Tutor will mark it against the rubric and give specific feedback…" className="w-full px-4 py-3 outline-none resize-none text-sm leading-relaxed text-gray-900" style={{ minHeight: 180 }} />
              <div className="flex items-center px-4 py-2 border-t border-gray-100 bg-gray-50/60">
                <div className="flex items-center gap-3 text-[11px] font-semibold text-gray-500">
                  <span><b className="text-gray-900 font-bold">{longCount}</b> / ~180 words</span>
                  <span className="w-px h-3 bg-gray-300" />
                  <span className={longStatus.cls}>{longStatus.txt}</span>
                </div>
              </div>
            </div>
            <details className="mt-4 group">
              <summary className="flex items-center gap-2 cursor-pointer list-none text-[13px] font-semibold text-[#023e8a] hover:bg-gray-50 px-3 py-2 rounded-lg -mx-3 [&::-webkit-details-marker]:hidden">
                <span className="w-5 h-5 rounded-md bg-gradient-to-br from-[#03045E] to-[#006AA3] text-white flex items-center justify-center"><IconSparkle /></span>
                Marking rubric
                <svg className="w-3.5 h-3.5 ml-auto group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M6 9l6 6 6-6" /></svg>
              </summary>
              <ul className="mt-2 px-3 space-y-1.5 text-[13px] text-gray-700">
                {['Mention space and time complexity', 'Distinguish stack vs heap allocation', 'Give one example where each is preferred'].map(t => (
                  <li key={t} className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#023e8a] mt-2 flex-shrink-0" />{t}</li>
                ))}
              </ul>
            </details>
          </>
        ) : (
          <>
            <p className="text-[16px] text-gray-900 leading-relaxed mb-1">What is the <em>average-case</em> time complexity of insertion into a hash table, and what assumption makes that bound hold?</p>
            <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-3">Suggested length · 1–2 sentences (~40 words)</p>
            <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
              <textarea value={shortText} onChange={e => setShortText(e.target.value)} placeholder="A concise answer is fine — name the complexity and the key assumption…" className="w-full px-4 py-3 outline-none resize-none text-sm leading-relaxed text-gray-900" style={{ minHeight: 84 }} />
              <div className="flex items-center px-4 py-2 border-t border-gray-100 bg-gray-50/60">
                <div className="flex items-center gap-3 text-[11px] font-semibold text-gray-500">
                  <span><b className="text-gray-900 font-bold">{shortCount}</b> / ~40 words</span>
                  <span className="w-px h-3 bg-gray-300" />
                  <span className={shortStatus.cls}>{shortStatus.txt}</span>
                </div>
              </div>
            </div>
            <details className="mt-4 group">
              <summary className="flex items-center gap-2 cursor-pointer list-none text-[13px] font-semibold text-[#023e8a] hover:bg-gray-50 px-3 py-2 rounded-lg -mx-3 [&::-webkit-details-marker]:hidden">
                <span className="w-5 h-5 rounded-md bg-gradient-to-br from-[#03045E] to-[#006AA3] text-white flex items-center justify-center"><IconSparkle /></span>
                Marking rubric
                <svg className="w-3.5 h-3.5 ml-auto group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M6 9l6 6 6-6" /></svg>
              </summary>
              <ul className="mt-2 px-3 space-y-1.5 text-[13px] text-gray-700">
                {['State the complexity correctly', 'Reference the uniform-hashing / load-factor assumption'].map(t => (
                  <li key={t} className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#023e8a] mt-2 flex-shrink-0" />{t}</li>
                ))}
              </ul>
            </details>
          </>
        )}
        <div className="flex items-center justify-between mt-5 pt-5 border-t border-gray-100">
          <button className="text-[13px] font-semibold text-gray-500 hover:text-gray-700 inline-flex items-center gap-1.5">Skip <IconArrowRight /></button>
          <button onClick={onSubmit} className="bg-[#023e8a] hover:bg-[#03045E] text-white font-semibold text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors">Submit answer <IconArrowRight /></button>
        </div>
      </div>
    </section>
  );
}

function PastSets() {
  return (
    <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[15px] font-bold text-gray-900">Past practice sets</h3>
        <a className="text-[11.5px] font-semibold text-[#023e8a] hover:underline cursor-pointer">View all →</a>
      </div>
      <div className="space-y-2.5">
        {PAST_SETS.map((p, i) => {
          const tone = p.score >= 80 ? { bg: 'bg-green-50', fg: 'text-green-700' } : p.score >= 60 ? { bg: 'bg-amber-50', fg: 'text-amber-700' } : { bg: 'bg-red-50', fg: 'text-red-700' };
          return (
            <div key={i} className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-lg flex flex-col items-center justify-center flex-shrink-0 ${tone.bg} ${tone.fg}`}>
                <span className="text-sm font-extrabold leading-none">{p.score}%</span>
                <span className="text-[8px] font-bold tracking-wider mt-0.5 opacity-80">SCORE</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13.5px] font-semibold text-gray-900 truncate">{p.title}</p>
                <p className="text-[11px] text-gray-500 inline-flex items-center gap-1.5 mt-0.5">
                  <span className="font-semibold text-gray-600">{p.classCode}</span>
                  <FormatPill format={p.format} size="sm" />
                  <span>· {p.date}</span>
                </p>
              </div>
              <button title="Retake" className="w-8 h-8 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a] text-gray-500 flex items-center justify-center flex-shrink-0 transition-colors"><IconRetry /></button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ResultsModal({ onClose }: { onClose: () => void }) {
  const score = 75;
  //const circumference = 2 * Math.PI * 56;
  //const offset = circumference * (1 - score / 100);
  return (
    <div onClick={onClose} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="relative px-5 pt-5 pb-4 text-white text-center" style={{ background: 'linear-gradient(135deg,#03045E 0%,#023e8a 60%,#006AA3 100%)' }}>
          <button onClick={onClose} className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center"><IconClose /></button>
          <div className="relative w-24 h-24 mx-auto">
            <svg width="96" height="96" viewBox="0 0 96 96" className="-rotate-90">
              <circle cx="48" cy="48" r="40" stroke="rgba(255,255,255,0.18)" strokeWidth="8" fill="none" />
              <circle cx="48" cy="48" r="40" stroke="#A5E6F3" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={2 * Math.PI * 40} strokeDashoffset={2 * Math.PI * 40 * (1 - score / 100)} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold">{score}%</span>
              <span className="text-[9px] font-semibold tracking-widest opacity-70 uppercase">Score</span>
            </div>
          </div>
          <h2 className="text-lg font-extrabold mt-2">Solid attempt — a few gaps</h2>
          <p className="text-[12px] opacity-80 mt-0.5">Stack vs heap memory allocation · long answer</p>
        </div>
        <div className="p-4 flex flex-col gap-2 max-h-[45vh] overflow-y-auto">
          <p className="text-[10.5px] font-bold tracking-widest text-gray-400 uppercase">Rubric breakdown</p>
          {[
            { ok: true,  t: 'Mention space and time complexity',        d: 'Clear coverage of allocation cost.' },
            { ok: true,  t: 'Distinguish stack vs heap allocation',     d: 'Good lifetime + scope contrast.' },
            { ok: false, t: 'Give one example where each is preferred', d: 'Add a concrete recursion / dynamic-data example.' },
          ].map((r, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50/60">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-white ${r.ok ? 'bg-green-500' : 'bg-red-500'}`}>{r.ok ? <IconCheckSmall /> : <IconXSmall />}</div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-gray-900">{r.t}</p>
                <p className="text-[12px] text-gray-500 mt-0.5">{r.d}</p>
              </div>
            </div>
          ))}
          <div className="rounded-xl p-4 mt-1 border border-[#023e8a]/15" style={{ background: 'linear-gradient(135deg,rgba(3,4,94,0.04),rgba(0,106,163,0.04))' }}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-6 h-6 rounded-md bg-gradient-to-br from-[#03045E] to-[#006AA3] text-white flex items-center justify-center"><IconSparkle /></span>
              <p className="text-[13px] font-bold text-[#023e8a]">AI Tutor feedback</p>
            </div>
            <p className="text-[13.5px] leading-relaxed text-slate-600">Strong on definitions and lifetime semantics. To push into full marks, ground the trade-off with a concrete case — e.g. recursion needing fast frame allocation on the stack vs. building a tree of unknown size on the heap. Watch for over-using "faster" without a unit (cycles, big-O, etc.).</p>
          </div>
        </div>
        <div className="px-5 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-200 text-[13px] font-semibold text-gray-700 hover:bg-white">See model answer</button>
          <button onClick={onClose} className="px-4 py-2 rounded-xl bg-[#023e8a] hover:bg-[#03045E] text-white text-[13px] font-semibold inline-flex items-center gap-1.5">Next question <IconArrowRight /></button>
        </div>
      </div>
    </div>
  );
}

function CreateModal({ courses, onClose }: { courses: Course[]; onClose: () => void }) {
  const [count, setCount] = useState(5);
  return (
    <div onClick={onClose} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-gray-900">Create a practice set</h2>
            <p className="text-[13px] text-gray-500 mt-1">Upload your lecture slides, notes, or readings — the AI Tutor will generate short or long answer questions from the material.</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-gray-500 flex-shrink-0"><IconClose /></button>
        </div>
        <div className="p-6 space-y-5 overflow-y-auto">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Source material</p>
            <div className="border-2 border-dashed border-gray-200 rounded-2xl p-7 text-center bg-gray-50/40 hover:border-[#023e8a]/40 hover:bg-[#023e8a]/5 transition-colors cursor-pointer">
              <div className="w-14 h-14 rounded-xl bg-white border border-gray-200 flex items-center justify-center mx-auto mb-3 text-[#023e8a]"><IconUploadLg /></div>
              <p className="text-[15px] font-bold text-gray-900">Drop files here or <span className="text-[#023e8a] underline">browse to upload</span></p>
              <p className="text-[11.5px] text-gray-500 mt-1">Max 50MB per file · up to 5 files</p>
              <div className="flex justify-center gap-2 mt-3">
                {['PDF', 'DOCX', 'PPTX', 'TXT', 'MD'].map(t => (
                  <span key={t} className="text-[10.5px] font-bold text-gray-500 border border-gray-200 rounded-full px-2 py-0.5">{t}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Class</p>
              <select className="w-full h-10 px-3 border border-gray-200 rounded-xl text-sm text-gray-900 bg-white">
                {courses.length === 0 ? <option>No classes yet</option> : courses.map(c => <option key={c.id}>{c.code} — {c.name}</option>)}
              </select>
            </div>
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Difficulty</p>
              <select defaultValue="Medium" className="w-full h-10 px-3 border border-gray-200 rounded-xl text-sm text-gray-900 bg-white">
                <option>Easy</option><option>Medium</option><option>Hard</option><option>Mixed</option>
              </select>
            </div>
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Question count</p>
              <div className="flex gap-2">
                {[3, 5, 8, 10].map(n => (
                  <button key={n} onClick={() => setCount(n)} className={`flex-1 h-10 rounded-xl text-sm font-bold border transition-colors ${count === n ? 'bg-[#023e8a]/10 border-[#023e8a] text-[#023e8a]' : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'}`}>{n}</button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Question type</p>
              <select className="w-full h-10 px-3 border border-gray-200 rounded-xl text-sm text-gray-900 bg-white">
                <option>Short answer</option><option>Long answer</option><option>Mix</option>
              </select>
            </div>
          </div>
        </div>
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#023e8a]"><IconSparkle /> Generated by AI Tutor · ~45s</span>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-200 text-[13px] font-semibold text-gray-700 hover:bg-white">Cancel</button>
            <button onClick={onClose} className="px-4 py-2 rounded-xl bg-[#023e8a] hover:bg-[#03045E] text-white text-[13px] font-semibold inline-flex items-center gap-1.5">Generate set <IconArrowRight /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PracticeQuestionsPage() {
  const navigate = useNavigate();
  const { courses, isLoading: coursesLoading } = useCourses();
  const [statusFilter, setStatusFilter] = useState<'all' | Status>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | Format>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [showResults, setShowResults] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showEmpty, setShowEmpty] = useState(false);

  void navigate;

  const visibleSets = useMemo(() => PRACTICE_SETS.filter(s =>
    (statusFilter === 'all' || s.status === statusFilter) &&
    (formatFilter === 'all' || formatFilter === 'mix' || s.format === formatFilter) &&
    (classFilter === 'all' || s.classCode === classFilter)
  ), [statusFilter, formatFilter, classFilter]);

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Practice" />
      <div className="flex">
        <Sidebar courses={courses} isLoading={coursesLoading} onSelect={(id) => navigate('/classes', { state: { courseId: id } })} />
        <main className="flex-1 p-8 min-w-0">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900 leading-tight">Practice Questions</h1>
              <p className="text-[13.5px] text-gray-500 mt-1">Upload your lecture slides or notes and the AI Tutor will generate short and long answer questions · 7 completed this month</p>
            </div>
            <button onClick={() => setShowCreate(true)} className="bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold px-5 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors flex-shrink-0">
              <IconPlus /> Create Practice Set
            </button>
          </div>
          {!showEmpty && (
            <>
              <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-4 mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <ChipRow label="Status" value={statusFilter} onChange={setStatusFilter} options={[
                  { v: 'all', label: 'All' }, { v: 'not', label: 'Not started' }, { v: 'prog', label: 'In progress' }, { v: 'done', label: 'Completed' },
                ]} />
                <ChipRow label="Format" value={formatFilter} onChange={setFormatFilter} options={[
                  { v: 'all', label: 'All' }, { v: 'short', label: 'Short answer' }, { v: 'long', label: 'Long answer' }, { v: 'mix', label: 'Mix' },
                ]} />
                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400">Class</span>
                  <select value={classFilter} onChange={e => setClassFilter(e.target.value)} className="h-9 px-3 border border-gray-200 rounded-full text-[12.5px] font-semibold text-gray-700 bg-white">
                    <option value="all">All classes</option>
                    {courses.map(c => <option key={c.id} value={c.code}>{c.code}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex items-end justify-between mb-3">
                <h2 className="text-[17px] font-bold text-gray-900 inline-flex items-center gap-2">
                  Your practice sets
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-widest text-[#023e8a] bg-[#023e8a]/10 px-2 py-0.5 rounded-full"><IconSparkle /> Generated by AI Tutor</span>
                </h2>
                <span className="text-[12px] text-gray-500 font-medium">{visibleSets.length} ready to practice</span>
              </div>
            </>
          )}
          {showEmpty || visibleSets.length === 0 ? (
            <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#023e8a]/10 text-[#023e8a] flex items-center justify-center mx-auto mb-4"><IconUploadLg /></div>
              <h3 className="text-[18px] font-extrabold text-gray-900">No practice sets yet</h3>
              <p className="text-[13.5px] text-gray-500 mt-1.5 max-w-md mx-auto">Upload your lecture slides, notes or readings and the AI Tutor will generate short and long answer questions from the material.</p>
              <button onClick={() => { setShowEmpty(false); setShowCreate(true); }} className="mt-5 bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold px-5 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors"><IconPlus /> Create your first practice set</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
              {visibleSets.map(s => <PracticeCard key={s.id} set={s} />)}
            </div>
          )}
          {!showEmpty && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2"><ActiveSession onSubmit={() => setShowResults(true)} /></div>
              <PastSets />
            </div>
          )}
          <p className="text-[12px] text-gray-400 mt-6">
            Showing {visibleSets.length} active set · 7 completed.{' '}
            <button onClick={() => setShowEmpty(v => !v)} className="text-[#023e8a] hover:underline font-semibold">{showEmpty ? '← Back to list' : 'Preview empty state →'}</button>
          </p>
        </main>
      </div>
      {showResults && <ResultsModal onClose={() => setShowResults(false)} />}
      {showCreate && <CreateModal courses={courses} onClose={() => setShowCreate(false)} />}
    </div>
  );
}
