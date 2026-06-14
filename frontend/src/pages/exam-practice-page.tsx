import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import AppTopBar from '../components/AppTopBar';
import AppSidebar from '../components/AppSidebar';
import { useCourses } from '../hooks/useCourses';
import { getCourseMaterials } from '../services/course-service';
import type { Course, CourseMaterial } from '../services/course-service';
import {
  createExamConfig,
  submitExamPaper,
  getExamSubmission,
  markExamSubmission,
  generatePaper,
  listExamConfigs,
  listPapers,
} from '../services/exam-service';
import type { MarkingResult, QuestionResult } from '../services/exam-service';
import type { ExamSubmissionResponse } from '../services/exam-service';
import type { ExamPaperDetail, ExamConfigSectionInput } from '../services/exam-service';

// ─── Class colors ─────────────────────────────────────────────────────────────

const COURSE_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#0891B2'];

function colorForClass(idx: number) {
  return COURSE_COLORS[idx % COURSE_COLORS.length];
}

function fileTypeOf(fileType: string): 'pdf' | 'pptx' | 'docx' | 'other' {
  const t = fileType.toLowerCase();
  if (t.includes('pdf')) return 'pdf';
  if (t.includes('ppt') || t.includes('slides')) return 'pptx';
  if (t.includes('doc') || t.includes('word')) return 'docx';
  return 'other';
}

// ─── Types ────────────────────────────────────────────────────────────────────

type QuestionType = 'mcq' | 'written';
type QuestionState = 'unvisited' | 'current' | 'done' | 'skip';

interface ExamQuestion {
  n: number;
  sectionId: number;
  questionId: number | null;
  type: QuestionType;
  backendType: string;
  text: string;
  options?: string[];
  answer: number | string | null;
  state: QuestionState;
  marks: number;
  correctAnswer?: string | null;
  explanation?: string | null;
}

// ─── Past exams demo data ──────────────────────────────────────────────────────

interface PastExam {
  id: string;
  paperId: number;
  title: string;
  classCode: string;
  classColor: string;
  source: string;
  score: number;
  grade: string;
  time: string;
  date: string;
  markingResult: MarkingResult | null;
}

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconPlus      = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 5v14M5 12h14" /></svg>;
const IconSparkle   = () => <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l2.5 7.5L22 11l-7.5 2.5L12 21l-2.5-7.5L2 11l7.5-2.5z" /></svg>;
const IconArrowRight= () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const IconCheck     = () => <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}><path d="M5 12l5 5L20 7" /></svg>;
const IconClock     = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
const IconFile      = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>;
const IconChevDown  = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M6 9l6 6 6-6" /></svg>;
const IconChevLeft  = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M15 19l-7-7 7-7" /></svg>;

type GeneratedPaper = ExamPaperDetail;

// ─── File type badge ───────────────────────────────────────────────────────────

const FT_BG: Record<string, string> = {
  pdf:   '#dc2626',
  pptx:  '#d97706',
  docx:  '#2563eb',
  other: '#6b7693',
};
const FT_PILL: Record<string, string> = {
  pdf:   'bg-red-100 text-red-700',
  pptx:  'bg-orange-100 text-orange-700',
  docx:  'bg-sky-100 text-sky-700',
  other: 'bg-gray-100 text-gray-700',
};

// ─── Class picker ──────────────────────────────────────────────────────────────

function ClassPicker({ courses, selectedId, onSelect, fileCounts }: {
  courses: Course[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  fileCounts: Record<number, number>;
}) {
  if (courses.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
        Add a class first — your library files will appear here.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2">
      {courses.map((c, i) => {
        const color = colorForClass(i);
        const on = c.id === selectedId;
        return (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={`relative pl-4 pr-3 py-2.5 rounded-xl border-[1.5px] text-left flex flex-col gap-1 transition-all bg-white ${
              on ? 'border-[#023e8a] ring-2 ring-[#023e8a]/10 bg-[#023e8a]/[0.04]' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <span className="absolute left-2 top-2 bottom-2 w-[3px] rounded" style={{ background: color }} />
            <span className="text-xs font-extrabold tracking-wide text-gray-900">{c.code}</span>
            <span className="text-[10px] font-semibold text-gray-400">{fileCounts[c.id] ?? 0} files</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Source dropdown ───────────────────────────────────────────────────────────

function SourceDropdown({ materials, selected, onToggle, onClear, classCode }: {
  materials: CourseMaterial[];
  selected: Set<number>;
  onToggle: (id: number) => void;
  onClear: () => void;
  classCode: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('click', onDoc);
    return () => document.removeEventListener('click', onDoc);
  }, []);

  const selectedItems = materials.filter(m => selected.has(m.id));
  const count = selectedItems.length;
  const firstName = selectedItems[0]?.title ?? '';
  const titleText = count === 0 ? 'Select source materials' : count === 1 ? firstName : `${firstName} +${count - 1} more`;
  const subText   = count === 0 ? `From your ${classCode} library` : `${count} file${count > 1 ? 's' : ''} from ${classCode}`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen(v => !v); }}
        className={`w-full h-12 px-3.5 flex items-center gap-3 rounded-xl border-[1.5px] bg-white text-left transition-all ${
          open ? 'border-[#023e8a] ring-2 ring-[#023e8a]/10' : 'border-gray-200 hover:border-gray-300'
        }`}
      >
        <span className="w-7 h-7 rounded-lg bg-[#023e8a]/10 text-[#023e8a] flex items-center justify-center flex-shrink-0">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M9 13h6M9 17h4" /></svg>
        </span>
        <span className="flex-1 min-w-0 flex flex-col gap-px text-left">
          <span className="text-sm font-bold text-gray-900 truncate">{titleText}</span>
          <span className="text-[11.5px] font-medium text-gray-500 truncate">{subText}</span>
        </span>
        <span
          className="text-[11px] font-extrabold text-white rounded-full px-2.5 py-0.5 flex-shrink-0 tracking-wide"
          style={{ background: count === 0 ? '#cfd5e3' : '#023e8a' }}
        >
          {count}
        </span>
        <span className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}><IconChevDown /></span>
      </button>

      {open && (
        <div className="absolute top-[calc(100%+8px)] left-0 right-0 z-10 bg-white border border-gray-200 rounded-2xl shadow-xl p-2 max-h-[360px] overflow-y-auto">
          <div className="flex justify-between items-center px-2 py-2">
            <span className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400">Pick one or more</span>
            <button onClick={(e) => { e.stopPropagation(); onClear(); }} className="text-[11.5px] font-semibold text-[#023e8a] hover:underline">Clear all</button>
          </div>
          {materials.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-gray-500">No materials in this class yet.</div>
          ) : (
            <div className="flex flex-col gap-1">
              {materials.map(m => {
                const t = fileTypeOf(m.file_type);
                const on = selected.has(m.id);
                return (
                  <button
                    key={m.id}
                    onClick={(e) => { e.stopPropagation(); onToggle(m.id); }}
                    className={`flex items-center gap-3 p-2.5 rounded-lg text-left transition-colors border ${
                      on ? 'border-[#023e8a] bg-[#023e8a]/[0.04]' : 'border-gray-100 hover:bg-gray-50'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded border-[1.5px] flex items-center justify-center text-white flex-shrink-0 ${on ? 'bg-[#023e8a] border-[#023e8a]' : 'border-gray-300 bg-white'}`}>
                      {on && <IconCheck />}
                    </span>
                    <span className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-[10px] font-extrabold flex-shrink-0" style={{ background: FT_BG[t] }}>
                      {t.toUpperCase()}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] font-bold text-gray-900 truncate">{m.title}</span>
                      <span className="text-[11px] text-gray-500 mt-0.5 inline-flex items-center gap-2 flex-wrap">
                        <span className={`px-1.5 py-px rounded font-bold tracking-wider ${FT_PILL[t]}`}>{t.toUpperCase()}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Past exam row ─────────────────────────────────────────────────────────────

function scoreToneClasses(s: number) {
  if (s >= 80) return { bg: 'bg-green-50',  fg: 'text-green-700' };
  if (s >= 65) return { bg: 'bg-amber-50',  fg: 'text-amber-700' };
  return { bg: 'bg-red-50', fg: 'text-red-700' };
}

function PastExamRow({ exam, onReview }: { exam: PastExam; onReview: () => void }) {
  const tone = scoreToneClasses(exam.score);
  return (
    <div className="flex flex-wrap items-center gap-3 py-3 border-b border-gray-100 last:border-b-0 md:grid md:gap-3.5" style={{ gridTemplateColumns: '54px 1.4fr 110px 90px 70px 80px' }}>
      <div className={`w-[54px] h-[54px] rounded-xl flex flex-col items-center justify-center font-bold flex-shrink-0 ${tone.bg} ${tone.fg}`}>
        <span className="text-base font-extrabold leading-none">{exam.score}%</span>
        <span className="text-[9px] font-bold tracking-wider mt-0.5 opacity-80">{exam.grade}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-bold text-gray-900 truncate">{exam.title}</p>
        <p className="text-[11px] text-gray-500 mt-1 inline-flex items-center gap-1.5"><IconFile /> {exam.source}</p>
      </div>
      <span className="text-[11px] font-bold tracking-wide text-center px-2.5 py-1 rounded-full" style={{ background: exam.classColor + '1f', color: exam.classColor }}>
        {exam.classCode}
      </span>
      <span className="text-[12px] text-gray-500 inline-flex items-center gap-1"><IconClock /> {exam.time}</span>
      <span className="text-[11.5px] text-gray-400">{exam.date}</span>
      <button onClick={onReview} className="h-11 md:h-8 px-3 rounded-lg border border-gray-200 bg-white text-[#023e8a] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#023e8a]/5 hover:border-[#023e8a]">
        Review <IconArrowRight />
      </button>
    </div>
  );
}

function formatExamTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

function formatExamDate(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
}

// ─── Field ─────────────────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400">{label}</span>
      {children}
    </div>
  );
}

// ─── Setup view ────────────────────────────────────────────────────────────────

interface SetupProps {
  courses: Course[];
  selectedCourseId: number | null;
  setSelectedCourseId: (id: number) => void;
  materials: CourseMaterial[];
  fileCounts: Record<number, number>;
  selectedMaterials: Set<number>;
  toggleMaterial: (id: number) => void;
  clearMaterials: () => void;
  duration: string;
  setDuration: (v: string) => void;
  qCount: number;
  setQCount: (n: number) => void;
  mix: string;
  setMix: (v: string) => void;
  difficulty: string;
  setDifficulty: (v: string) => void;
  onGenerate: () => void;
  onStartExam: () => void;
  onReview: (exam: PastExam) => void;
  items: PastExam[];
  pastExamsLoading: boolean;
  generated: boolean;
  generateError: string | null;
  generating: boolean;
}

function SetupView(p: SetupProps) {
  const cls = p.courses.find(c => c.id === p.selectedCourseId);
  const canGenerate = p.selectedMaterials.size > 0;

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5 mb-6">
        {/* Library picker */}
        <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-lg text-white flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #03045E, #023e8a 60%, #006AA3)' }}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path d="M4 4h16v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><path d="M8 4v14M16 4v14M4 9h16M4 14h16" /></svg>
            </div>
            <h2 className="font-extrabold text-base tracking-tight">Choose from your library</h2>
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-widest px-2 py-1 rounded-full text-[#023e8a]" style={{ background: 'linear-gradient(135deg, rgba(3,4,94,0.08), rgba(0,106,163,0.08))' }}>
              <IconSparkle /> AI generated
            </span>
          </div>
          <p className="text-[13px] text-gray-500 mb-5">Pick a class first, then select the materials you want the exam built from.</p>

          <div className="flex items-center gap-3 mb-3">
            <span className="w-6 h-6 rounded-full bg-[#023e8a]/10 text-[#023e8a] font-extrabold text-[12px] flex items-center justify-center flex-shrink-0">1</span>
            <div>
              <h3 className="text-[14px] font-extrabold tracking-tight">Select class</h3>
              <p className="text-[12px] text-gray-500">The exam will be tagged to this class</p>
            </div>
          </div>
          <div className="mb-5">
            <ClassPicker courses={p.courses} selectedId={p.selectedCourseId} onSelect={p.setSelectedCourseId} fileCounts={p.fileCounts} />
          </div>

          <div className="flex items-center gap-3 mb-3">
            <span className="w-6 h-6 rounded-full bg-[#023e8a]/10 text-[#023e8a] font-extrabold text-[12px] flex items-center justify-center flex-shrink-0">2</span>
            <div>
              <h3 className="text-[14px] font-extrabold tracking-tight">Pick source materials</h3>
              <p className="text-[12px] text-gray-500">Select one or more files to generate questions from</p>
            </div>
          </div>
          <SourceDropdown
            materials={p.materials}
            selected={p.selectedMaterials}
            onToggle={p.toggleMaterial}
            onClear={p.clearMaterials}
            classCode={cls?.code ?? ''}
          />
        </div>

        {/* Config */}
        <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-lg bg-gray-100 text-[#023e8a] flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1z" /></svg>
            </div>
            <h2 className="font-extrabold text-base tracking-tight">Exam configuration</h2>
          </div>
          <p className="text-[13px] text-gray-500 mb-5">Tune the format before generating.</p>

          <div className="flex flex-col gap-4">
            <Field label="Class">
              <select
                value={p.selectedCourseId ?? ''}
                onChange={e => p.setSelectedCourseId(+e.target.value)}
                className="h-10 px-3 border border-gray-200 rounded-lg text-sm bg-white"
              >
                {p.courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
              </select>
            </Field>

            <Field label="Duration">
              <select value={p.duration} onChange={e => p.setDuration(e.target.value)} className="h-10 px-3 border border-gray-200 rounded-lg text-sm bg-white">
                <option>30 minutes</option>
                <option>60 minutes</option>
                <option>90 minutes</option>
                <option>2 hours</option>
                <option>3 hours</option>
              </select>
            </Field>

            <Field label="Number of questions">
              <div className="flex gap-2">
                {[10, 20, 30, 40].map(n => (
                  <button
                    key={n}
                    onClick={() => p.setQCount(n)}
                    className={`flex-1 h-10 rounded-lg text-sm font-bold border transition-colors ${
                      p.qCount === n ? 'bg-[#023e8a]/10 border-[#023e8a] text-[#023e8a]' : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Question mix">
              <select value={p.mix} onChange={e => p.setMix(e.target.value)} className="h-10 px-3 border border-gray-200 rounded-lg text-sm bg-white">
                <option>MCQ only</option>
                <option>Written only</option>
                <option>Mixed (MCQ + Written)</option>
              </select>
            </Field>

            <Field label="Difficulty">
              <select value={p.difficulty} onChange={e => p.setDifficulty(e.target.value)} className="h-10 px-3 border border-gray-200 rounded-lg text-sm bg-white">
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
                <option>Mixed</option>
              </select>
            </Field>

            <button
              onClick={p.onGenerate}
              disabled={!canGenerate || p.generating}
              className="mt-2 h-12 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-[#023e8a]/25 disabled:shadow-none"
              style={{ background: canGenerate ? 'linear-gradient(135deg, #023e8a, #006AA3)' : '#9aa2bc' }}
            >
              <IconSparkle /> {p.generating ? 'Generating…' : 'Generate Exam'}
            </button>
            {p.generateError && (
              <p className="text-sm text-red-600 mt-2">{p.generateError}</p>
            )}
          </div>
        </div>
      </div>

      {/* Ready banner */}
      {p.generated && (
        <div className="relative overflow-hidden rounded-2xl mb-6 p-6 text-white flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 shadow-xl"
          style={{ background: 'linear-gradient(135deg, #03045E 0%, #023e8a 55%, #006AA3 100%)' }}>
          <div className="absolute -right-5 -top-8 w-52 h-52 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(165,230,243,0.35), transparent 60%)' }} />
          <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M5 12l5 5L20 7" /></svg>
          </div>
          <div className="flex-1 min-w-0 relative">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase text-[#A5E6F3] mb-1.5">
              <IconSparkle /> Generated exam ready
            </span>
            <h2 className="text-[22px] font-extrabold tracking-tight">{cls?.name ?? 'Mock exam'} — generated</h2>
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-1.5 text-[12px] font-semibold text-white/85">
              <span className="inline-flex items-center gap-1.5"><IconCheck /> {p.qCount} questions</span>
              <span className="inline-flex items-center gap-1.5"><IconClock /> {p.duration}</span>
              <span className="inline-flex items-center gap-1.5">🎯 {p.difficulty} difficulty</span>
              <span className="inline-flex items-center gap-1.5"><IconFile /> From {p.selectedMaterials.size} source file{p.selectedMaterials.size > 1 ? 's' : ''}</span>
            </div>
          </div>
          <button
            onClick={p.onStartExam}
            className="bg-white text-[#023e8a] font-extrabold text-sm h-11 md:h-12 px-5 rounded-xl inline-flex items-center justify-center gap-2 shadow-lg hover:-translate-y-0.5 transition-transform flex-shrink-0 self-start sm:self-auto"
          >
            Start Exam <IconArrowRight />
          </button>
        </div>
      )}

      {/* Past exams */}
      <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
        <div className="flex justify-between items-center mb-2">
          <h3 className="font-extrabold text-base tracking-tight">Past mock exams</h3>
          <span className="text-[11px] font-semibold text-[#023e8a] cursor-pointer hover:underline">View all →</span>
        </div>
        {p.pastExamsLoading && (
          <div className="py-4 text-sm text-gray-500 border-t border-gray-100">
            Loading past exams...
          </div>
        )}
        {!p.pastExamsLoading && p.items.length === 0 ? (
          <div className="py-8 text-center text-sm text-gray-500 border-t border-gray-100">
            No submitted mock exams yet for this class.
          </div>
        ) : (
          p.items.map(e => <PastExamRow key={e.id} exam={e} onReview={() => p.onReview(e)} />)
        )}
      </div>
    </>
  );
}

// ─── Session view ──────────────────────────────────────────────────────────────

function durationToSeconds(d: string): number {
  if (d.startsWith('30')) return 30 * 60;
  if (d.startsWith('60')) return 60 * 60;
  if (d.startsWith('90')) return 90 * 60;
  if (d.startsWith('2'))  return 120 * 60;
  if (d.startsWith('3'))  return 180 * 60;
  return 90 * 60;
}

function durationToMinutes(d: string): number {
  return Math.max(1, Math.round(durationToSeconds(d) / 60));
}

function difficultyMixFor(label: string) {
  const lower = label.toLowerCase();
  if (lower.startsWith('easy')) return { easy: 0.6, medium: 0.3, hard: 0.1 };
  if (lower.startsWith('hard')) return { easy: 0.1, medium: 0.3, hard: 0.6 };
  if (lower.startsWith('mixed')) return { easy: 0.33, medium: 0.34, hard: 0.33 };
  return { easy: 0.3, medium: 0.5, hard: 0.2 };
}

function buildSections(questionCount: number, mix: string): ExamConfigSectionInput[] {
  const lower = mix.toLowerCase();
  const normalized = Math.max(1, questionCount);

  if (lower.startsWith('mcq')) {
    return [{
      name: 'Multiple choice',
      instructions: 'Answer each multiple choice question by selecting the best option.',
      question_type: 'MC',
      marks: 1,
      question_count: normalized,
      weight: 100,
      topic_ids: [],
    }];
  }

  if (lower.startsWith('written')) {
    return [{
      name: 'Written response',
      instructions: 'Answer each question in a concise paragraph or short explanation.',
      question_type: 'SHORT_ANSWER',
      marks: 1,
      question_count: normalized,
      weight: 100,
      topic_ids: [],
    }];
  }

  if (normalized === 1) {
    return [{
      name: 'Multiple choice',
      instructions: 'Answer the question by selecting the best option.',
      question_type: 'MC',
      marks: 1,
      question_count: 1,
      weight: 100,
      topic_ids: [],
    }];
  }

  const mcCount = Math.max(1, Math.round(normalized * 0.6));
  const writtenCount = Math.max(1, normalized - mcCount);

  return [
    {
      name: 'Multiple choice',
      instructions: 'Answer each multiple choice question by selecting the best option.',
      question_type: 'MC',
      marks: 1,
      question_count: mcCount,
      weight: 60,
      topic_ids: [],
    },
    {
      name: 'Written response',
      instructions: 'Answer each question in a concise paragraph or short explanation.',
      question_type: 'SHORT_ANSWER',
      marks: 1,
      question_count: writtenCount,
      weight: 40,
      topic_ids: [],
    },
  ];
}

function mapPaperToQuestions(paper: GeneratedPaper): ExamQuestion[] {
  let n = 1;
  return paper.sections.flatMap(section => (
    section.questions.map(question => {
      const isMcq = question.question_type === 'multiple_choice' || section.question_type === 'MC';
      const nextQuestion: ExamQuestion = {
        n: n++,
        sectionId: section.section_id,
        questionId: question.id ?? null,
        type: isMcq ? 'mcq' : 'written',
        backendType: question.question_type,
        text: question.question_text,
        options: question.options ?? undefined,
        answer: null,
        state: n === 2 ? 'current' : 'unvisited',
        marks: question.marks,
        correctAnswer: question.correct_answer ?? null,
        explanation: question.explanation ?? null,
      };
      return nextQuestion;
    })
  ));
}

function normaliseAnswerForSubmit(question: ExamQuestion): string {
  if (question.type === 'mcq') {
    if (typeof question.answer === 'number') {
      return String.fromCharCode(65 + question.answer);
    }
    return typeof question.answer === 'string' ? question.answer : '';
  }
  return typeof question.answer === 'string' ? question.answer : '';
}

interface SessionProps {
  examTitle: string;
  classCode: string;
  durationLabel: string;
  totalSeconds: number;
  questions: ExamQuestion[];
  setQuestions: (q: ExamQuestion[]) => void;
  onSubmit: () => void;
  submitting?: boolean;
}

function SessionView(p: SessionProps) {
  const [current, setCurrent] = useState(1);
  const [timeLeft, setTimeLeft] = useState(p.totalSeconds);

  useEffect(() => {
    const t = setInterval(() => setTimeLeft(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (timeLeft === 0) p.onSubmit();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- auto-submit only when the timer reaches zero
  }, [timeLeft]);

  const q = p.questions[current - 1];
  if (!q) return null;

  const update = (patch: Partial<ExamQuestion>) => {
    p.setQuestions(p.questions.map((x, i) => i === current - 1 ? { ...x, ...patch } : x));
  };

  const goTo = (n: number) => {
    if (n < 1 || n > p.questions.length) return;
    p.setQuestions(p.questions.map((x, i) => {
      if (i === current - 1 && x.state === 'current') return { ...x, state: 'unvisited' as QuestionState };
      if (i === n - 1 && x.state === 'unvisited') return { ...x, state: 'current' as QuestionState };
      return x;
    }));
    setCurrent(n);
  };

  const ansCount  = p.questions.filter(x => x.state === 'done').length;
  const skipCount = p.questions.filter(x => x.state === 'skip').length;
  const leftCount = p.questions.length - ansCount - skipCount;

  const h = Math.floor(timeLeft / 3600);
  const m = Math.floor((timeLeft % 3600) / 60);
  const s = timeLeft % 60;
  const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  const urgent = timeLeft < 5 * 60;

  // On <lg widths the navigator rail sits ABOVE the question column so the question-number bubbles stay visible without scrolling past a tall question card.
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-5">
      <div className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden order-2 lg:order-1 min-w-0">
        <div className="px-4 md:px-6 py-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2" style={{ background: 'linear-gradient(180deg, #fbfcfe, #fff)' }}>
          <div className="flex flex-wrap items-center gap-2 md:gap-3.5 min-w-0">
            <span className="text-[11px] font-bold tracking-wide px-2.5 py-1 rounded-full bg-[#023e8a]/10 text-[#023e8a]">{p.classCode}</span>
            <span className="font-bold text-[14px] tracking-tight min-w-0">
              {p.examTitle}
              <span className="font-medium text-[12px] text-gray-500 ml-1.5">· {p.questions.length} questions · {p.durationLabel}</span>
            </span>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-extrabold text-[13px] tracking-wide ${urgent ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
            <IconClock /> {timeStr}
          </span>
        </div>

        <div className="px-4 md:px-6 pt-3.5 flex items-center gap-3.5">
          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full" style={{ width: `${(current / p.questions.length) * 100}%`, background: 'linear-gradient(90deg, #023e8a, #006AA3)' }} />
          </div>
          <span className="text-[12px] font-semibold text-gray-500 min-w-[100px] md:min-w-[120px] text-right">Question {current} of {p.questions.length}</span>
        </div>

        <div className="px-7 py-6">
          <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full mb-2.5 ${
            q.type === 'mcq' ? 'bg-[#eaf0fb] text-[#023e8a]' : 'bg-[#f5f3ff] text-violet-700'
          }`}>
            {q.type === 'mcq' ? 'Multiple choice' : 'Written response'}
          </span>
          <h2 className="text-[20px] font-extrabold tracking-tight leading-snug text-gray-900 mb-5" dangerouslySetInnerHTML={{ __html: q.text }} />

          {q.type === 'mcq' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {q.options?.map((o, i) => {
                const on = q.answer === i;
                return (
                  <button
                    key={i}
                    onClick={() => update({ answer: i, state: 'done' })}
                    className={`flex items-center gap-3.5 p-3.5 rounded-2xl border-[1.5px] text-left transition-all ${
                      on ? 'border-[#023e8a] bg-[#023e8a]/5 ring-2 ring-[#023e8a]/10' : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <span className={`w-[30px] h-[30px] rounded-lg flex items-center justify-center font-bold text-[13px] flex-shrink-0 ${on ? 'bg-[#023e8a] text-white' : 'bg-gray-100 text-gray-600'}`}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="text-sm leading-snug">{o}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="border-[1.5px] border-gray-200 rounded-2xl overflow-hidden bg-white">
              <textarea
                value={(q.answer as string) ?? ''}
                onChange={(e) => update({ answer: e.target.value, state: e.target.value.trim() ? 'done' : 'current' })}
                placeholder="Write your answer here. AI Tutor will mark this against the rubric."
                className="w-full px-4 py-3.5 outline-none text-sm leading-relaxed resize-y min-h-[200px]"
              />
              <div className="px-4 py-2 border-t border-gray-100 bg-gray-50/60 flex items-center justify-between text-[11px] font-semibold text-gray-500">
                <span>{((q.answer as string) ?? '').trim().split(/\s+/).filter(Boolean).length} words</span>
                <span className="text-green-600">Auto-saving</span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-between items-center gap-2 mt-5 pt-4 border-t border-gray-100">
            <div className="flex flex-wrap gap-2">
              <button onClick={() => goTo(current - 1)} disabled={current === 1} className="h-11 md:h-10 px-3.5 rounded-lg border border-gray-200 text-[13px] font-semibold text-gray-700 inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50">
                <IconChevLeft /> Previous
              </button>
              <button onClick={() => { update({ state: 'skip', answer: null }); if (current < p.questions.length) goTo(current + 1); }} className="h-11 md:h-10 px-3.5 rounded-lg text-[13px] font-semibold text-gray-500 hover:bg-gray-50">
                Skip for now
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {current < p.questions.length && (
                <button onClick={() => goTo(current + 1)} className="h-11 md:h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-[13px] font-semibold inline-flex items-center gap-1.5">
                  Next <IconArrowRight />
                </button>
              )}
              <button onClick={p.onSubmit} disabled={p.submitting} className="h-11 md:h-10 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[13px] font-bold disabled:opacity-50 disabled:cursor-not-allowed">
                {p.submitting ? 'Submitting…' : 'Submit exam'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigator */}
      <aside className="rounded-2xl bg-white border border-gray-100 shadow-sm p-4 lg:sticky lg:top-5 self-start order-1 lg:order-2">
        <h4 className="font-extrabold text-[13px] tracking-tight">Question navigator</h4>
        <p className="text-[11.5px] text-gray-500 mt-0.5 mb-3.5">Jump between questions or skip and return.</p>

        <div className="flex gap-1.5 mb-3.5">
          {[{ b: ansCount, l: 'Answered' }, { b: skipCount, l: 'Skipped' }, { b: leftCount, l: 'Left' }].map((x, i) => (
            <div key={i} className="flex-1 bg-gray-50/70 border border-gray-100 rounded-lg p-1.5 text-center">
              <b className="block font-extrabold text-[14px] text-gray-900">{x.b}</b>
              <span className="text-[9.5px] font-bold tracking-widest text-gray-400 uppercase">{x.l}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-1.5 mb-3.5">
          {p.questions.map(qq => {
            const cls: string[] = ['h-9 rounded-lg border text-[12.5px] font-bold flex items-center justify-center relative transition-colors'];
            if (qq.n === current)         cls.push('border-[#023e8a] bg-[#023e8a]/10 text-[#023e8a]');
            else if (qq.state === 'done') cls.push('bg-green-50 border-green-200 text-green-700 hover:border-green-300');
            else if (qq.state === 'skip') cls.push('bg-amber-50 border-amber-200 text-amber-700 hover:border-amber-300');
            else                          cls.push('bg-white border-gray-200 text-gray-600 hover:border-gray-300');
            return (
              <button key={qq.n} onClick={() => goTo(qq.n)} className={cls.join(' ')}>
                {qq.n}
                <span className="absolute top-[-3px] right-[-3px] w-[7px] h-[7px] rounded-full" style={{ background: qq.type === 'mcq' ? '#023e8a' : '#7C3AED' }} />
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-1.5 pt-3 border-t border-gray-100 text-[11px] text-gray-500">
          {[
            { c: 'bg-[#023e8a]/10 border-[#023e8a]', l: 'Current question' },
            { c: 'bg-green-50 border-green-200',     l: 'Answered' },
            { c: 'bg-amber-50 border-amber-200',     l: 'Skipped' },
            { c: 'bg-white border-gray-200',         l: 'Not visited' },
          ].map((x, i) => (
            <span key={i} className="inline-flex items-center gap-2"><span className={`w-3 h-3 rounded-sm border ${x.c}`} />{x.l}</span>
          ))}
        </div>
      </aside>
    </div>
  );
}

// ─── Results view ──────────────────────────────────────────────────────────────

function ResultsView({ onRetake, onBack, markingResult }: { onRetake: () => void; onBack: () => void; markingResult: MarkingResult | null }) {
  const [selectedQ, setSelectedQ] = useState<number>(0);
  const [filter, setFilter] = useState<'all' | 'incorrect' | 'partial'>('all');

  if (!markingResult) {
    return (
      <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-8 text-center">
        <div className="w-8 h-8 border-2 border-[#023e8a] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-500">Marking your exam...</p>
      </div>
    );
  }

  const { total_marks_awarded, total_marks_available, score_percentage, grade, question_results } = markingResult;
  const circumference = 2 * Math.PI * 56;
  const offset = circumference * (1 - score_percentage / 100);

  const gradeLabel: Record<string, string> = {
    'A+': 'Outstanding', 'A': 'Excellent', 'B': 'Strong performance',
    'C': 'Solid pass', 'D': 'Borderline pass', 'F': 'Needs improvement',
  };

  function markStatus(q: QuestionResult): 'ok' | 'partial' | 'no' {
    if (q.marks_awarded >= q.marks_available) return 'ok';
    if (q.marks_awarded > 0) return 'partial';
    return 'no';
  }

  const filtered = question_results.filter(q => {
    if (filter === 'incorrect') return markStatus(q) === 'no';
    if (filter === 'partial') return markStatus(q) === 'partial';
    return true;
  });

  const mcResults = question_results.filter(q => q.question_type === 'multiple_choice' || q.question_type === 'MC');
  const writtenResults = question_results.filter(q => q.question_type !== 'multiple_choice' && q.question_type !== 'MC');
  const mcTotal = mcResults.reduce((a, q) => a + q.marks_available, 0);
  const mcScored = mcResults.reduce((a, q) => a + q.marks_awarded, 0);
  const wrTotal = writtenResults.reduce((a, q) => a + q.marks_available, 0);
  const wrScored = writtenResults.reduce((a, q) => a + q.marks_awarded, 0);

  const activeQ = question_results[selectedQ] || null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 mb-5">
      <div className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 text-white" style={{ background: 'linear-gradient(135deg, #03045E, #023e8a 55%, #006AA3)' }}>
          <div className="relative w-[120px] h-[120px] flex-shrink-0">
            <svg width="120" height="120" viewBox="0 0 130 130" className="-rotate-90">
              <circle cx="65" cy="65" r="56" stroke="rgba(255,255,255,.18)" strokeWidth="10" fill="none" />
              <circle cx="65" cy="65" r="56" stroke={score_percentage >= 70 ? '#A5E6F3' : score_percentage >= 50 ? '#fbbf24' : '#f87171'} strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[32px] font-extrabold tracking-tight">{Math.round(score_percentage)}%</span>
              <span className="text-[9.5px] font-bold tracking-widest uppercase text-white/70 mt-1">Score</span>
            </div>
          </div>
          <div className="min-w-0">
            <h2 className="text-[22px] font-extrabold tracking-tight">{grade} — {gradeLabel[grade] || grade}</h2>
            <p className="text-[13px] text-white/80 mt-1">{total_marks_awarded} / {total_marks_available} marks · {question_results.length} questions</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 px-4 md:px-6 py-5 bg-gray-50/60 border-t border-gray-100">
          {[
            { lbl: 'MCQ section', val: `${mcScored} / ${mcTotal}`, pct: mcTotal > 0 ? Math.round(mcScored / mcTotal * 100) : 0, color: mcTotal > 0 && mcScored / mcTotal >= 0.7 ? '#059669' : '#f59e0b' },
            { lbl: 'Written section', val: `${wrScored} / ${wrTotal}`, pct: wrTotal > 0 ? Math.round(wrScored / wrTotal * 100) : 0, color: wrTotal > 0 && wrScored / wrTotal >= 0.7 ? '#059669' : '#f59e0b' },
            { lbl: 'Overall', val: `${total_marks_awarded} / ${total_marks_available}`, pct: Math.round(score_percentage), color: '#023e8a' },
          ].map((b, i) => (
            <div key={i}>
              <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{b.lbl}</div>
              <div className="font-extrabold text-[22px] tracking-tight mt-1">{b.val} <span className="text-[11px] font-semibold ml-1" style={{ color: b.color }}>{b.pct}%</span></div>
              <div className="h-1.5 bg-gray-200 rounded-full mt-2 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${b.pct}%`, background: b.color }} />
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 md:px-6 py-4 flex flex-col sm:flex-row gap-2.5 border-t border-gray-100">
          <button onClick={onBack} className="flex-1 h-11 md:h-10 rounded-lg border border-gray-200 hover:bg-gray-50 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5">
            ← Back to exams
          </button>
          <button onClick={onRetake} className="flex-1 h-11 md:h-10 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5">
            ↻ Retake exam
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-extrabold text-[14px] tracking-tight">Per-question review</h3>
          <div className="flex gap-1">
            {(['all', 'incorrect', 'partial'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`h-7 px-2.5 rounded-md border text-[11px] font-semibold capitalize ${filter === f ? 'bg-[#023e8a]/10 border-[#023e8a] text-[#023e8a]' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="max-h-[340px] overflow-y-auto p-3.5">
          {filtered.map((q, i) => {
            const status = markStatus(q);
            const globalIdx = question_results.indexOf(q);
            const tp = q.question_type === 'multiple_choice' || q.question_type === 'MC' ? 'mcq' : 'wr';
            const statusLabel = status === 'ok' ? 'Correct' : status === 'partial' ? 'Partial' : 'Incorrect';
            return (
              <div key={i} onClick={() => setSelectedQ(globalIdx)}
                className={`flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer hover:bg-gray-50/70 ${globalIdx === selectedQ ? 'bg-gray-50 ring-1 ring-[#023e8a]/20' : ''}`}>
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-white font-extrabold text-[11px] flex-shrink-0 ${
                  status === 'ok' ? 'bg-green-500' : status === 'no' ? 'bg-red-500' : 'bg-amber-500'
                }`}>{globalIdx + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[12.5px] font-semibold text-gray-900 truncate">{q.question_text}</p>
                  <p className="text-[11px] text-gray-500 mt-0.5 inline-flex items-center gap-1.5">
                    <span className={`text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-px rounded-full ${tp === 'mcq' ? 'bg-[#eaf0fb] text-[#023e8a]' : 'bg-[#f5f3ff] text-violet-700'}`}>
                      {tp === 'mcq' ? 'MCQ' : 'Written'}
                    </span>
                    · {statusLabel} · {q.marks_awarded} / {q.marks_available}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {activeQ && (
          <div className="mx-5 mb-5 mt-1 rounded-2xl p-4 border" style={{ borderColor: 'rgba(2,62,138,0.15)', background: 'linear-gradient(135deg, rgba(3,4,94,0.04), rgba(0,106,163,0.04))' }}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-6 h-6 rounded-md bg-gradient-to-br from-[#03045E] to-[#006AA3] text-white flex items-center justify-center"><IconSparkle /></span>
              <p className="font-bold text-[13px] text-[#023e8a]">AI feedback on Q{selectedQ + 1}</p>
              <span className={`ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full ${
                markStatus(activeQ) === 'ok' ? 'bg-green-100 text-green-700' :
                markStatus(activeQ) === 'partial' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
              }`}>{activeQ.marks_awarded} / {activeQ.marks_available}</span>
            </div>
            <p className="text-[13px] leading-relaxed text-slate-600 mb-3">{activeQ.feedback}</p>

            {activeQ.student_answer && (
              <div className="mb-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Your answer</p>
                <p className="text-[12px] text-gray-700 bg-white rounded-lg border border-gray-200 px-3 py-2">{activeQ.student_answer}</p>
              </div>
            )}

            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#023e8a] mb-1">Model answer</p>
              <p className="text-[12px] text-[#023e8a]/80 bg-[#023e8a]/5 rounded-lg px-3 py-2 italic">{activeQ.model_answer_shown}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Confirm submit modal ──────────────────────────────────────────────────────

function ConfirmSubmit({ answered, total, onCancel, onConfirm, submitting, errorMessage }: { answered: number; total: number; onCancel: () => void; onConfirm: () => void; submitting?: boolean; errorMessage?: string | null }) {
  return (
    <div onClick={submitting ? undefined : onCancel} className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-6">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3.5">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M12 9v4M12 17v.01" /><circle cx="12" cy="12" r="10" /></svg>
          </div>
          <h3 className="text-[18px] font-extrabold tracking-tight">Submit this exam?</h3>
          <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">
            You've answered {answered} of {total} questions and {total - answered} are unanswered. Once submitted you can't change your answers, but you'll get AI feedback right away.
          </p>
          {errorMessage && (
            <p className="text-red-600 text-sm mt-2">{errorMessage}</p>
          )}
        </div>
        <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row sm:justify-end gap-2">
          <button onClick={onCancel} disabled={submitting} className="h-11 md:h-10 px-4 rounded-lg border border-gray-200 text-[13px] font-semibold text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed">Keep going</button>
          <button onClick={onConfirm} disabled={submitting} className="h-11 md:h-10 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed">{submitting ? 'Submitting…' : 'Submit anyway'}</button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

type View = 'setup' | 'session' | 'results';

export default function ExamPracticePage() {
  const { courses } = useCourses();

  const [view, setView]                     = useState<View>('setup');
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [materialsByClass, setMaterialsByClass] = useState<Record<number, CourseMaterial[]>>({});
  const [selectedMaterials, setSelectedMaterials] = useState<Set<number>>(new Set());

  const [duration,   setDuration]   = useState('90 minutes');
  const [qCount,     setQCount]     = useState(20);
  const [mix,        setMix]        = useState('Mixed (MCQ + Written)');
  const [difficulty, setDifficulty] = useState('Medium');

  const [generated,   setGenerated]   = useState(false);
  const [questions,   setQuestions]   = useState<ExamQuestion[]>([]);
  const [showSubmit,  setShowSubmit]  = useState(false);
  const [generating,  setGenerating]  = useState(false);

  const [paperId, setPaperId] = useState<number | null>(null);
  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'error'>('idle');
  const [markingResult, setMarkingResult] = useState<MarkingResult | null>(null);
  const [submittedResponse, setSubmittedResponse] = useState<ExamSubmissionResponse | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [pastExams, setPastExams] = useState<PastExam[]>([]);
  const [pastExamsLoading, setPastExamsLoading] = useState(false);
  void submittedResponse;

  useEffect(() => {
    if (paperId == null) return;
    let cancelled = false;
    getExamSubmission(paperId)
      .then(res => {
        if (cancelled || !res) return;
        setSubmittedResponse(res);
        if (res.marking_result) {
          setMarkingResult(res.marking_result);
          setView('results');
          return;
        }
        if (res.status === 'submitted') {
          markExamSubmission(res.submission_id)
            .then(result => {
              if (cancelled) return;
              setMarkingResult(result);
              setView('results');
            })
            .catch(() => { /* surface only when user submits again */ });
        }
      })
      .catch(() => { /* non-404 errors swallowed for now — surfaced on submit attempt */ });
    return () => { cancelled = true; };
  }, [paperId]);

  useEffect(() => {
    if (selectedCourseId == null && courses.length > 0) setSelectedCourseId(courses[0].id);
  }, [courses, selectedCourseId]);

  useEffect(() => {
    if (selectedCourseId == null) return;
    if (materialsByClass[selectedCourseId]) return;
    getCourseMaterials(selectedCourseId)
      .then(list => setMaterialsByClass(prev => ({ ...prev, [selectedCourseId]: list })))
      .catch(() => setMaterialsByClass(prev => ({ ...prev, [selectedCourseId]: [] })));
  }, [selectedCourseId, materialsByClass]);

  const currentMaterials = selectedCourseId != null ? materialsByClass[selectedCourseId] ?? [] : [];
  const currentClass     = courses.find(c => c.id === selectedCourseId);

  const fileCounts = useMemo(() => {
    const m: Record<number, number> = {};
    Object.entries(materialsByClass).forEach(([id, list]) => { m[+id] = list.length; });
    return m;
  }, [materialsByClass]);

  const loadPastExams = useCallback(async (courseId: number) => {
    setPastExamsLoading(true);
    try {
      const configs = await listExamConfigs(courseId);
      const courseIndex = Math.max(0, courses.findIndex(c => c.id === courseId));
      const classColor = colorForClass(courseIndex);
      const rows = await Promise.all(
        configs.map(async cfg => {
          const papers = await listPapers(cfg.id);
          return Promise.all(
            papers.map(async paper => {
              const submission = await getExamSubmission(paper.paper_id).catch(() => null);
              if (!submission?.marking_result) return null;
              const result = submission.marking_result;
              const score = Math.max(0, Math.round(result.score_percentage ?? 0));
              return {
                id: `paper-${paper.paper_id}`,
                paperId: paper.paper_id,
                title: `${cfg.name} — Paper ${paper.paper_number}`,
                classCode: currentClass?.code ?? 'Exam',
                classColor,
                source: `Generated from ${paper.total_questions} question${paper.total_questions === 1 ? '' : 's'}`,
                score,
                grade: result.grade ?? 'N/A',
                time: formatExamTime(paper.duration_minutes),
                date: formatExamDate(paper.created_at),
                markingResult: result,
              } as PastExam;
            })
          );
        })
      );
      const flattened = rows.flat().filter((item): item is PastExam => Boolean(item));
      flattened.sort((a, b) => b.paperId - a.paperId);
      setPastExams(flattened);
    } catch {
      setPastExams([]);
    } finally {
      setPastExamsLoading(false);
    }
  }, [courses, currentClass?.code]);

  useEffect(() => {
    if (selectedCourseId == null) {
      setPastExams([]);
      return;
    }
    void loadPastExams(selectedCourseId);
  }, [selectedCourseId, loadPastExams]);

  const handleGenerate = async () => {
    if (selectedCourseId == null || selectedMaterials.size === 0) return;

    setSubmitError(null);
    setGenerateError(null);
    setGenerating(true);
    setSubmitState('idle');
    setMarkingResult(null);
    setSubmittedResponse(null);
    setShowSubmit(false);
    setGenerated(false);
    setQuestions([]);

    try {
      const config = await createExamConfig({
        course_id: selectedCourseId,
        name: `${currentClass?.code ?? 'Exam'} mock exam`,
        total_marks: qCount,
        duration_minutes: durationToMinutes(duration),
        difficulty_mix: difficultyMixFor(difficulty),
        sections: buildSections(qCount, mix),
      });

      const paper = await generatePaper(config.id);
      setPaperId(paper.paper_id);
      setQuestions(mapPaperToQuestions(paper));
      setGenerated(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate exam. Please try again.';
      setGenerateError(message);
      setGenerated(false);
      setPaperId(null);
    } finally {
      setGenerating(false);
    }
  };

  const handleConfirmSubmit = async () => {
    if (paperId == null) {
      // Mock mode — preserve original behavior.
      setShowSubmit(false);
      setView('results');
      return;
    }
    setSubmitError(null);
    setSubmitState('submitting');
    try {
      const answersBySection = questions.reduce((acc, question) => {
        if (question.questionId == null) return acc;
        const sectionKey = String(question.sectionId);
        if (!acc[sectionKey]) acc[sectionKey] = {};
        acc[sectionKey][String(question.questionId)] = normaliseAnswerForSubmit(question);
        return acc;
      }, {} as Record<string, Record<string, string>>);

      const submission = await submitExamPaper(paperId, answersBySection);
      setSubmittedResponse(submission);
      const result = await markExamSubmission(submission.submission_id);
      setMarkingResult(result);
      if (selectedCourseId != null) {
        void loadPastExams(selectedCourseId);
      }
      setSubmitState('idle');
      setShowSubmit(false);
      setView('results');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to submit exam. Please try again.';
      setSubmitError(message);
      setSubmitState('error');
    }
  };

  const ansCount = questions.filter(q => q.state === 'done').length;
  const handleReviewPastExam = (exam: PastExam) => {
    if (!exam.markingResult) return;
    setMarkingResult(exam.markingResult);
    setSubmittedResponse({
      submission_id: exam.markingResult.submission_id,
      paper_id: exam.paperId,
      submitted_at: new Date(exam.markingResult.marked_at).toISOString(),
      status: 'marked',
      score: Math.round(exam.markingResult.total_marks_awarded),
      marking_result: exam.markingResult,
      marked_at: new Date(exam.markingResult.marked_at).toISOString(),
    });
    setView('results');
  };

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Exam" />

      <div className="flex">
        <AppSidebar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 min-w-0 max-w-[1400px]">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                {view === 'session' ? `${currentClass?.code ?? 'Mock'} exam in session` : view === 'results' ? 'Exam Results' : 'Exam Practice'}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {view === 'setup'   && 'Pick a class, choose source materials from your library, and the AI Tutor will build a mock exam.'}
                {view === 'session' && `${currentClass?.code ?? ''} · ${qCount} questions · ${duration}`}
                {view === 'results' && `${currentClass?.code ?? ''} · Submitted just now`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {view !== 'setup' && (
                <button onClick={() => setView('setup')} className="h-11 md:h-10 px-4 rounded-lg text-sm font-semibold text-gray-500 hover:bg-gray-100 inline-flex items-center gap-1.5">
                  <IconChevLeft /> Back to setup
                </button>
              )}
              {view === 'setup' && (
                <button onClick={handleGenerate} disabled={selectedMaterials.size === 0 || generating} className="h-11 md:h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                  <IconPlus /> {generating ? 'Generating…' : 'New Exam'}
                </button>
              )}
            </div>
          </div>

          {view === 'setup' && (
            <SetupView
              courses={courses}
              selectedCourseId={selectedCourseId}
              setSelectedCourseId={setSelectedCourseId}
              materials={currentMaterials}
              fileCounts={fileCounts}
              selectedMaterials={selectedMaterials}
              toggleMaterial={(id) => setSelectedMaterials(s => {
                const next = new Set(s);
                if (next.has(id)) next.delete(id); else next.add(id);
                return next;
              })}
              clearMaterials={() => setSelectedMaterials(new Set())}
              duration={duration} setDuration={setDuration}
              qCount={qCount}     setQCount={setQCount}
              mix={mix}           setMix={setMix}
              difficulty={difficulty} setDifficulty={setDifficulty}
              onGenerate={handleGenerate}
              onStartExam={() => setView('session')}
              onReview={handleReviewPastExam}
              items={pastExams}
              pastExamsLoading={pastExamsLoading}
              generated={generated}
              generateError={generateError}
              generating={generating}
            />
          )}

          {view === 'session' && (
            <SessionView
              examTitle={`${currentClass?.name ?? 'Mock exam'} — Mock`}
              classCode={currentClass?.code ?? ''}
              durationLabel={duration}
              totalSeconds={durationToSeconds(duration)}
              questions={questions}
              setQuestions={setQuestions}
              onSubmit={() => setShowSubmit(true)}
              submitting={submitState === 'submitting'}
            />
          )}

          {view === 'results' && (
            <ResultsView markingResult={markingResult} onRetake={() => setView('session')} onBack={() => setView('setup')} />
          )}
        </main>
      </div>

      {showSubmit && (
        <ConfirmSubmit
          answered={ansCount}
          total={questions.length}
          onCancel={() => { if (submitState !== 'submitting') { setShowSubmit(false); setSubmitError(null); } }}
          onConfirm={handleConfirmSubmit}
          submitting={submitState === 'submitting'}
          errorMessage={submitError}
        />
      )}
    </div>
  );
}
