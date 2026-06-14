import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import AppTopBar from '../components/AppTopBar';
import AppSidebar from '../components/AppSidebar';
import { useCourses } from '../hooks/useCourses';
import { submitForMarking, listAllSubmissions } from '../services/course-service';
import type { FeedbackResponse, SubmissionWithFeedback } from '../services/course-service';
import HighlightedText from '../components/HighlightedText';

const CLASS_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#64748b'];

// ─── Icons ────────────────────────────────────────────────────────────────────
function IconUpload()  { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>; }
function IconSearch()  { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="m20 20-3.5-3.5" /></svg>; }
function IconChevronDown() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconClose()   { return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M6 6l12 12M18 6L6 18" /></svg>; }
function IconSparkle() { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l2.5 7.5L22 11l-7.5 2.5L12 21l-2.5-7.5L2 11l7.5-2.5z" /></svg>; }

// ─── Helpers ──────────────────────────────────────────────────────────────────
const TONE_STYLES = {
  good: { bg: 'bg-green-50', dot: '#059669', text: 'text-green-800' },
  warn: { bg: 'bg-amber-50', dot: '#D97706', text: 'text-amber-900' },
  info: { bg: 'bg-[#A5E6F3]/30', dot: '#006AA3', text: 'text-[#03045E]' },
} as const;

function getBandFromScore(score: number) {
  if (score >= 9) return { label: 'A+', abbr: 'A+', color: '#059669', bg: '#D6F0E2', desc: 'Outstanding — exceptional work.' };
  if (score >= 8) return { label: 'A', abbr: 'A', color: '#059669', bg: '#D6F0E2', desc: 'Excellent — minor polish to ship.' };
  if (score >= 7) return { label: 'B', abbr: 'B', color: '#023e8a', bg: '#DCEAF7', desc: 'Strong — a few targeted edits will lift further.' };
  if (score >= 6) return { label: 'C', abbr: 'C', color: '#0099B8', bg: '#DBF2F7', desc: 'Solid foundation — opportunities to deepen analysis.' };
  if (score >= 5) return { label: 'D', abbr: 'D', color: '#D97706', bg: '#FCE9CB', desc: 'On track — focus on the suggested next steps.' };
  return { label: 'F', abbr: 'F', color: '#DC2626', bg: '#FEE2E2', desc: 'Significant revision needed.' };
}

function criterionColor(score: number) {
  if (score >= 8.5) return '#059669';
  if (score >= 7) return '#0099B8';
  if (score >= 5.5) return '#D97706';
  return '#7C3AED';
}

// ─── Shared components ────────────────────────────────────────────────────────
function FeedbackSection({ title, items, tone }: { title: string; items: string[]; tone: keyof typeof TONE_STYLES }) {
  const [open, setOpen] = useState(true);
  const t = TONE_STYLES[tone];
  return (
    <div className="rounded-2xl border border-gray-100 bg-white">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full" style={{ background: t.dot }} />
          <span className="text-sm font-bold text-gray-900">{title}</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${t.bg} ${t.text}`}>{items.length}</span>
        </div>
        <span className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}><IconChevronDown /></span>
      </button>
      {open && items.length > 0 && (
        <ul className="px-4 pb-4 space-y-2.5">
          {items.map((item, i) => (
            <li key={i} className="flex items-start gap-2.5 text-xs text-gray-700 leading-relaxed">
              <span className="mt-1 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: t.dot }} />
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Real Feedback Panel ──────────────────────────────────────────────────────
function RealFeedbackPanel({ submission, title }: { submission: SubmissionWithFeedback; title: string }) {
  const scoreOut = submission.overall_score ?? 0;
  const pct = scoreOut;
  const band = getBandFromScore(pct);
  const gradeLabel = submission.overall_grade ?? band.label;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const hasDetailedFeedback = (submission.strengths?.length ?? 0) > 0;

  const CRITERION_LABELS: Record<string, string> = {
    argument: 'Argument & thesis',
    structure: 'Structure',
    evidence: 'Evidence & sources',
    clarity: 'Clarity',
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
      <div className="xl:col-span-3">
        <div className="rounded-2xl bg-white border border-gray-100 flex flex-col">
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
            <span className="text-xs font-semibold text-gray-700">{title}</span>
            <span className="text-[10px] text-gray-400">{submission.text_content?.trim().split(/\s+/).length ?? 0} words</span>
          </div>
          <div className="flex-1 overflow-auto p-6" style={{ maxHeight: 640 }}>
            <HighlightedText text={submission.text_content ?? ""} highlights={submission.highlights ?? []} />
          </div>
        </div>
      </div>

      <div className="xl:col-span-2 space-y-4">
        <div className="rounded-2xl p-5 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #023e8a, #006AA3)' }}>
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #A5E6F3, transparent 70%)' }} />
          <div className="relative flex items-start gap-4">
            <div className="flex flex-col items-center justify-center w-20 h-20 rounded-2xl flex-shrink-0 bg-white/15">
              <span className="text-3xl font-extrabold leading-none">{Math.round(scoreOut)}</span>
              <span className="text-[9px] font-bold tracking-wider mt-1 opacity-80">/ 10</span>
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-semibold tracking-widest opacity-70 uppercase">AI mark</p>
              <p className="text-xl font-extrabold mt-0.5">{gradeLabel}</p>
              <p className="text-xs opacity-85 mt-1 leading-snug">{band.desc}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-gray-100 p-5">
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-2">Overall comments</p>
          <p className="text-sm text-gray-700 leading-relaxed">{submission.overall_comments}</p>
        </div>

        <div className="rounded-2xl bg-white border border-gray-100 p-5">
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-3">Rubric breakdown</p>
          <div className="space-y-3">
            {submission.criteria.map(c => {
              const colour = criterionColor(c.score);
              return (
                <div key={c.criterion}>
                  <div className="flex items-baseline justify-between mb-1">
                    <p className="text-sm font-semibold text-gray-900">{CRITERION_LABELS[c.criterion] ?? c.criterion}</p>
                    <p className="text-xs text-gray-500"><span className="font-bold" style={{ color: colour }}>{Math.round(c.score)}</span><span className="text-gray-300"> / 10</span></p>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${c.score * 10}%`, background: colour }} />
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">{c.comments}</p>
                </div>
              );
            })}
          </div>
        </div>

        {submission.criteria.filter(c => c.suggestions).map(c => {
          const isOpen = open[c.criterion] !== false;
          return (
            <div key={c.criterion} className="rounded-2xl border border-gray-100 bg-white">
              <button onClick={() => setOpen(o => ({ ...o, [c.criterion]: !isOpen }))}
                className="w-full flex items-center justify-between gap-2 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#023e8a]" />
                  <span className="text-sm font-bold text-gray-900">{CRITERION_LABELS[c.criterion] ?? c.criterion} suggestions</span>
                </div>
                <span className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}><IconChevronDown /></span>
              </button>
              {isOpen && c.suggestions && (
                <div className="px-4 pb-4">
                  <p className="text-xs text-gray-700 leading-relaxed">{c.suggestions}</p>
                </div>
              )}
            </div>
          );
        })}

        {hasDetailedFeedback ? (
          <>
            <FeedbackSection title="Strengths" items={submission.strengths ?? []} tone="good" />
            <FeedbackSection title="Areas to improve" items={submission.improvements ?? []} tone="warn" />
            <FeedbackSection title="Suggested next steps" items={submission.next_steps ?? []} tone="info" />
            {(submission.highlights ?? []).length > 0 && (
              <div className="rounded-2xl border border-gray-100 bg-white">
                <div className="flex items-center gap-2.5 px-4 py-3 border-b border-gray-100">
                  <span className="w-2 h-2 rounded-full bg-[#7C3AED]" />
                  <span className="text-sm font-bold text-gray-900">Inline annotations</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-800">{(submission.highlights ?? []).length}</span>
                </div>
                <div className="px-4 pb-4 pt-3 space-y-3">
                  {(submission.highlights ?? []).map((h, i) => (
                    <div key={i} className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                      <p className="text-xs font-mono text-gray-600 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 mb-2 italic">&ldquo;{h.passage_text}&rdquo;</p>
                      <p className="text-xs text-gray-700 leading-relaxed mb-1">{h.feedback}</p>
                      {h.suggested_rewrite && (
                        <div className="mt-2 pt-2 border-t border-gray-100">
                          <p className="text-[10px] font-bold tracking-widest text-[#7C3AED] uppercase mb-1">Suggested rewrite</p>
                          <p className="text-xs text-[#7C3AED] leading-relaxed italic">{h.suggested_rewrite}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-2xl bg-amber-50 border border-amber-100 p-4">
            <p className="text-sm text-amber-800 font-medium">Detailed feedback not available</p>
            <p className="text-xs text-amber-700 mt-1">This submission was marked before detailed feedback was added. Re-submit to get strengths, improvements and next steps.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Submit Modal ─────────────────────────────────────────────────────────────
function SubmitModal({
  courses, onClose, onSubmitted,
}: {
  courses: { id: number; code: string; name: string }[];
  onClose: () => void;
  onSubmitted: (feedback: FeedbackResponse, title: string, courseId: number) => void;
}) {
  const [courseId, setCourseId] = useState<number>(courses[0]?.id ?? 1);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [rubric, setRubric] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [inputMode, setInputMode] = useState<'text' | 'file'>('text');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setError('Please enter a title.'); return; }
    if (inputMode === 'text' && !text.trim()) { setError('Please paste your assignment text.'); return; }
    if (inputMode === 'file' && !file) { setError('Please upload a file.'); return; }
    setSubmitting(true);
    setError('');
    try {
      const res = await submitForMarking({
        course_id: courseId,
        title,
        text_content: inputMode === 'text' ? text : undefined,
        file: inputMode === 'file' ? (file ?? undefined) : undefined,
        rubric: rubric.trim() || undefined,
      });
      onSubmitted(res, title, courseId);
      onClose();
    } catch {
      setError('Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-extrabold text-gray-900">Submit for AI marking</h2>
            <p className="text-sm text-gray-500 mt-0.5">Upload a file or paste text — get rubric-aligned feedback in ~30 seconds.</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600"><IconClose /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-2">Course</label>
              <select value={courseId} onChange={e => setCourseId(Number(e.target.value))}
                className="w-full h-10 px-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/20">
                {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-2">Title</label>
              <input required value={title} onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Essay 2 — Market failure"
                className="w-full h-10 px-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/20" />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-2">Assignment</label>
            <div className="inline-flex bg-gray-100 rounded-lg p-1 gap-1 mb-3">
              <button type="button" onClick={() => setInputMode('text')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${inputMode === 'text' ? 'bg-white text-[#023e8a] shadow-sm' : 'text-gray-500'}`}>
                Paste text
              </button>
              <button type="button" onClick={() => setInputMode('file')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${inputMode === 'file' ? 'bg-white text-[#023e8a] shadow-sm' : 'text-gray-500'}`}>
                Upload file
              </button>
            </div>
            {inputMode === 'text' ? (
              <div>
                <textarea value={text} onChange={e => setText(e.target.value)}
                  placeholder="Paste your assignment text here…" rows={8}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/20 resize-none" />
                <p className="text-[11px] text-gray-400 mt-1">{text.trim().split(/\s+/).filter(Boolean).length} words</p>
              </div>
            ) : (
              <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${file ? 'border-[#023e8a] bg-[#023e8a]/5' : 'border-gray-200 hover:border-[#023e8a]/50 bg-gray-50'}`}>
                <input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={e => setFile(e.target.files?.[0] ?? null)} />
                {file ? (
                  <div className="text-center">
                    <p className="text-sm font-semibold text-[#023e8a]">{file.name}</p>
                    <p className="text-xs text-gray-400 mt-1">{(file.size / 1024).toFixed(0)} KB · click to change</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-sm font-semibold text-gray-700">Drop file here or click to upload</p>
                    <p className="text-xs text-gray-400 mt-1">PDF, DOCX, TXT</p>
                  </div>
                )}
              </label>
            )}
          </div>

          <div>
            <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-2">
              Rubric / requirements <span className="normal-case font-normal text-gray-400">(optional)</span>
            </label>
            <textarea value={rubric} onChange={e => setRubric(e.target.value)}
              placeholder="Paste your assignment rubric or marking criteria here…"
              rows={4}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/20 resize-none" />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#023e8a]">
              <IconSparkle /> AI Tutor · ~30s
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="h-10 px-4 rounded-lg border border-gray-200 text-sm font-semibold text-gray-700">Cancel</button>
              <button type="submit" disabled={submitting}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold disabled:opacity-50">
                {submitting ? 'Marking…' : <><IconSparkle /> Submit for marking</>}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function MarkingHero({ onSubmit, totalCount, scores }: { onSubmit: () => void; totalCount: number; scores: number[] }) {
  const [hoveredPt, setHoveredPt] = useState<number | null>(null);
  const data = scores;
  const last = data.length > 0 ? data[data.length - 1] : 0;
  const avg = data.length > 0 ? Math.round(data.reduce((a, b) => a + b, 0) / data.length) : 0;
  const prevAvg = data.length > 1 ? Math.round(data.slice(0, -1).reduce((a, b) => a + b, 0) / (data.length - 1)) : avg;
  const improved = avg >= prevAvg;
  const w = 800, h = 220, padX = 40, padTop = 28, padBot = 32;
  const min = 0, max = 100;
  const pts = data.map((v, i) => {
    const x = padX + (i / (data.length - 1)) * (w - padX * 2);
    const y = padTop + (1 - (v - min) / (max - min)) * (h - padTop - padBot);
    return [x, y, v] as [number, number, number];
  });
  const line = pts.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
  const area = line + ` L ${w - padX} ${h - padBot} L ${padX} ${h - padBot} Z`;
  const yTicks = [0, 25, 50, 75, 100];

  return (
    <section className="rounded-3xl p-7 mb-6 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #03045E 0%, #023e8a 55%, #006AA3 100%)' }}>
      <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #A5E6F3, transparent 70%)' }} />
      <div className="relative flex items-start justify-between gap-8 mb-5 flex-wrap">
        <div>
          <p className="text-xs font-semibold tracking-widest opacity-70 uppercase mb-2">Assignment Feedback Engine</p>
          <h1 className="text-2xl font-extrabold leading-tight">
            {scores.length >= 2
              ? improved ? 'Your AI-marked average is climbing.' : 'Your AI-marked average has dipped.'
              : 'Track your progress over time.'}
          </h1>
          <p className="text-sm opacity-80 mt-2 max-w-lg">
            {scores.length >= 2
              ? <>Across {data.length} marked drafts, your average is <strong>{avg}%</strong>. Latest submission scored <strong>{last}%</strong>.</>
              : <>Submit your first assignment to see your progress here.</>}
          </p>
          <div className="flex items-center gap-5 mt-5">
          <div><p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Average</p><p className="text-2xl font-extrabold mt-0.5">{avg}%</p></div>
            <div className="w-px h-9 bg-white/20" />
            <div><p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Latest</p><p className="text-2xl font-extrabold mt-0.5">{last}%</p></div>
            <div className="w-px h-9 bg-white/20" />
            <div><p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Marked</p><p className="text-2xl font-extrabold mt-0.5">{totalCount}</p></div>
          </div>
        </div>
        <button onClick={onSubmit} className="flex-shrink-0 inline-flex items-center gap-2 bg-white text-[#023e8a] hover:bg-[#A5E6F3] text-sm font-bold px-4 py-2.5 rounded-xl shadow-sm">
          <IconUpload /> Submit for marking
        </button>
      </div>
      {scores.length >= 2 && (
      <div className="relative bg-white/[0.07] rounded-2xl p-4 backdrop-blur-sm border border-white/10">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height: 200 }}>
          <defs>
            <linearGradient id="markGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#A5E6F3" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#A5E6F3" stopOpacity="0" />
            </linearGradient>
          </defs>
          {yTicks.map(t => {
            const y = padTop + (1 - (t - min) / (max - min)) * (h - padTop - padBot);
            return (
              <g key={t}>
                <line x1={padX} x2={w - padX} y1={y} y2={y} stroke="rgba(255,255,255,0.10)" strokeDasharray="3 3" />
                <text x={padX - 8} y={y + 3} textAnchor="end" fontSize="10" fill="rgba(255,255,255,0.55)" fontWeight="600">{t}</text>
              </g>
            );
          })}
          <path d={area} fill="url(#markGrad)" />
          <path d={line} fill="none" stroke="#A5E6F3" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {pts.map(([x, y, v], i) => {
            const isLast = i === pts.length - 1;
            const showTip = isLast || hoveredPt === i;
            return (
              <g key={i} onMouseEnter={() => setHoveredPt(i)} onMouseLeave={() => setHoveredPt(null)} style={{ cursor: 'pointer' }}>
                <circle cx={x} cy={y} r={14} fill="transparent" />
                <circle cx={x} cy={y} r={isLast ? 6 : hoveredPt === i ? 5 : 3.5}
                  fill={isLast ? '#fff' : '#A5E6F3'}
                  stroke="#03045E" strokeWidth={isLast ? 3 : 0} />
                {showTip && (
                  <g>
                    <rect x={x - 22} y={y - 32} width={44} height={20} rx={5} fill="white" />
                    <text x={x} y={y - 18} textAnchor="middle" fontSize="11" fill="#03045E" fontWeight="700">{v}%</text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      )}
    </section>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────
type Card = {
  id: string;
  kind: 'real';
  cls: string;
  title: string;
  score?: number;
  grade?: string | null;
  topComment: string;
  color: string;
  createdAt?: string;
  submission?: SubmissionWithFeedback;
};

function AssignmentCard({ card, active, onSelect }: { card: Card; active: boolean; onSelect: () => void }) {
  const band = card.score != null ? getBandFromScore(card.score) : null;
  const gradeLabel = card.grade ?? band?.label;
  return (
    <button onClick={onSelect}
      className={`w-full text-left bg-white rounded-2xl border p-5 transition-all hover:shadow-sm ${active ? 'border-[#023e8a] ring-2 ring-[#023e8a]/20' : 'border-gray-100'}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1 h-4 rounded-full" style={{ background: card.color }} />
            <span className="text-[11px] font-bold tracking-wide" style={{ color: card.color }}>{card.cls}</span>
            <span className="text-[10px] text-gray-400">·</span>
            <span className="text-[11px] font-medium text-gray-500">Assignment</span>
          </div>
          <p className="text-base font-bold text-gray-900 leading-snug truncate mb-1">{card.title}</p>
          <p className="text-[11px] text-gray-400">{card.createdAt ? `AI marked · ${new Date(card.createdAt).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}` : "AI marked"}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-green-50 text-green-700">
          <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
          AI Marked
        </span>
      </div>
      {band && card.score != null && (
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-center justify-center w-16 h-16 rounded-xl flex-shrink-0" style={{ background: band.bg }}>
            <span className="text-2xl font-extrabold leading-none" style={{ color: band.color }}>{card.score.toFixed(1)}</span>
            <span className="text-[9px] font-bold tracking-wider mt-0.5 uppercase" style={{ color: band.color }}>{gradeLabel ?? band.abbr}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: band.color }}>{gradeLabel ?? band.label}</p>
            <p className="text-xs text-gray-600 line-clamp-2 leading-snug">{card.topComment}</p>
          </div>
        </div>
      )}
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function MarkAssignmentsPage() {
  useAuth();
  const { courses } = useCourses();
  const [showSubmit, setShowSubmit] = useState(false);
  const [submissions, setSubmissions] = useState<SubmissionWithFeedback[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    listAllSubmissions().then(setSubmissions).catch(() => setSubmissions([]));
  }, []);

  const allCards: Card[] = submissions
    .filter(s => s.overall_score != null)
    .map((s, i) => {
      const course = courses.find(c => c.id === s.course_id);
      return {
        id: `real-${s.submission_id}`,
        kind: 'real' as const,
        cls: course?.code ?? 'Unknown',
        title: s.title,
        score: s.overall_score!,
        grade: s.overall_grade,
        topComment: s.overall_comments ?? '',
        color: CLASS_COLORS[i % CLASS_COLORS.length],
        createdAt: s.created_at,
        submission: s,
      };
    });

  const selected = allCards.find(c => c.id === selectedId);
  const realScores = submissions
    .filter(s => s.overall_score != null)
    .sort((a, b) => a.submission_id - b.submission_id)
    .map(s => Math.round(s.overall_score! * 10)); // convert 0-10 AI score to 0-100 for trend chart

  async function handleSubmitted() {
    const fresh = await listAllSubmissions();
    setSubmissions(fresh);
    if (fresh.length > 0) {
      const latest = fresh[fresh.length - 1];
      setSelectedId(`real-${latest.submission_id}`);
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <AppTopBar activePage="Mark" />
      <div className="flex" style={{ minHeight: 'calc(100vh - 64px)' }}>
        <AppSidebar />
        <main className="flex-1 px-4 py-5 md:px-8 md:py-7 min-w-0">
          <div className="flex items-end justify-between mb-5 flex-wrap gap-4">
            <div>
              <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-1">Assignment Feedback Engine</p>
              <h1 className="text-2xl font-extrabold text-gray-900">Mark assignments</h1>
              <p className="text-sm text-gray-500 mt-0.5">Submit a draft, get rubric-aligned feedback in 30 seconds.</p>
            </div>
            <div className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-100 text-sm text-gray-400 w-72">
              <IconSearch />
              <input placeholder="Search assignments…" className="flex-1 bg-transparent text-sm placeholder-gray-400 focus:outline-none text-gray-900" />
            </div>
          </div>

          <MarkingHero onSubmit={() => setShowSubmit(true)} totalCount={allCards.length} scores={realScores} />

          {allCards.length === 0 ? (
            <div className="rounded-2xl bg-white border border-gray-100 p-12 text-center mb-8">
              <p className="text-2xl mb-2">📝</p>
              <p className="text-base font-bold text-gray-900">No assignments marked yet</p>
              <p className="text-sm text-gray-500 mt-1">Submit your first assignment to get AI feedback.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
              {allCards.map(c => (
                <AssignmentCard key={c.id} card={c} active={c.id === selectedId} onSelect={() => setSelectedId(c.id)} />
              ))}
            </div>
          )}

          {selected?.submission && (
            <section className="rounded-3xl bg-white/40 border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-4 px-1">
                <div>
                  <p className="text-[10px] font-semibold tracking-widest text-gray-400 uppercase mb-1">AI Feedback for</p>
                  <h2 className="text-xl font-extrabold text-gray-900">{selected.title}</h2>
                </div>
              </div>
              <RealFeedbackPanel submission={selected.submission} title={selected.title} />
            </section>
          )}
        </main>
      </div>

      {showSubmit && (
        <SubmitModal courses={courses} onClose={() => setShowSubmit(false)} onSubmitted={handleSubmitted} />
      )}
    </div>
  );
}