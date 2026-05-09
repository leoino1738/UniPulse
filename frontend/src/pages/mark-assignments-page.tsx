import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AppTopBar from '../components/AppTopBar';
import { useCourses } from '../hooks/useCourses';

const CLASS_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#64748b'];

// ─── Demo data ────────────────────────────────────────────────────────────────

const ASSIGNMENT_TREND = [62, 65, 68, 64, 72, 70, 75, 78, 76, 82, 80, 85];

const ASSIGNMENT_RUBRIC = [
  { name: 'Argument & thesis',   score: 82, max: 100, weight: 30, note: 'Clear thesis, but signposting drops off in §4–5.' },
  { name: 'Evidence & sources',  score: 88, max: 100, weight: 25, note: 'Strong primary sources; consider one more counter-citation.' },
  { name: 'Analysis depth',      score: 75, max: 100, weight: 25, note: 'Description outweighs analysis in two body paragraphs.' },
  { name: 'Structure & clarity', score: 86, max: 100, weight: 10, note: 'Solid flow; tighten the conclusion.' },
  { name: 'Referencing',         score: 90, max: 100, weight: 10, note: 'Harvard formatting consistent throughout.' },
];

type AssignmentStatus = 'marked' | 'marking' | 'review' | 'draft';

interface Assignment {
  id: string; cls: string; title: string; type: string;
  status: AssignmentStatus; mark?: number;
  submitted?: string; returned?: string; versions?: number;
  words?: number; wordLimit?: number; lastEdited?: string;
  progress?: number;
  stages?: { label: string; state: 'done' | 'active' | 'pending' }[];
  topFeedback: string;
  color: string;
}

const ASSIGNMENTS: Assignment[] = [
  {
    id: 'a1', cls: 'ECON1001', title: 'Essay 2 — Market failure & policy response',
    type: 'Essay', status: 'marked', mark: 84,
    submitted: 'Mon 14 Apr', returned: '12 min', versions: 2,
    topFeedback: 'Strong thesis and well-cited evidence — tighten analysis in §3 to lift toward HD.',
    color: '#7C3AED',
  },
  {
    id: 'a2', cls: 'COMP2123', title: 'Assignment 2 — Pathfinder report',
    type: 'Technical report', status: 'marking', progress: 64,
    submitted: '6 min ago',
    stages: [
      { label: 'Parsing document',      state: 'done' },
      { label: 'Analysing structure',   state: 'done' },
      { label: 'Generating feedback',   state: 'active' },
      { label: 'Cross-checking rubric', state: 'pending' },
    ],
    topFeedback: '',
    color: '#023e8a',
  },
  {
    id: 'a3', cls: 'INFO1113', title: 'Lab report — Inheritance vs. composition',
    type: 'Lab report', status: 'review', mark: 64,
    submitted: 'Sat 12 Apr', returned: '2d ago', versions: 1,
    topFeedback: 'Concept tradeoff is solid; examples need stronger linkage to UML.',
    color: '#0099B8',
  },
  {
    id: 'a4', cls: 'ECON1001', title: 'Essay 3 — Externalities case study',
    type: 'Essay', status: 'draft',
    words: 412, wordLimit: 1800, lastEdited: 'Yesterday',
    topFeedback: 'Outline only — 412 / 1,800 words drafted. Submit when ready for AI feedback.',
    color: '#7C3AED',
  },
];

const ASSIGNMENT_FEEDBACK = {
  strengths: [
    'Thesis is explicit and previewed in the opening paragraph — examiners can see what you\'re arguing.',
    'Use of foundational sources (Pigou, Coase, Akerlof) signals strong engagement with the canon.',
    'Conclusion returns to the framing rather than introducing new claims — well-disciplined structure.',
  ],
  improvements: [
    'Section 2 reads more descriptively than analytically. Link each instrument back to a specific failure type.',
    'The carbon-pricing example would benefit from a counter-citation to balance the productivity claim.',
    'Conclusion currently restates; one final sentence offering an implication would lift it.',
  ],
  nextSteps: [
    'Rewrite §2 with explicit tool-to-failure mappings (~80 words).',
    'Add Garnaut (2014) or similar counter-citation in §3 to acknowledge contested estimates.',
    'Run the revised draft back through marking — current trajectory suggests an 87–89 result is achievable.',
  ],
};

const ASSIGNMENT_DOC = [
  { id: 'h1', kind: 'h1', text: 'Market failure & policy response: a balanced view' },
  { id: 'meta', kind: 'meta', text: 'ECON1001 · 1,487 / 1,500 words · v2' },
  { id: 'p1', kind: 'p', text: 'Markets are widely considered the most efficient mechanism for allocating scarce resources, yet they are not infallible. When externalities, information asymmetries, or public-good characteristics distort price signals, the result is a market failure. This essay argues that the appropriate policy response is not a binary choice between free markets and intervention, but a graduated toolkit chosen against the specific failure being addressed.', comment: { tag: 'Strength', tone: 'good' as const, text: 'Clear thesis and immediate scoping — strong opening for a 1500-word essay.' } },
  { id: 'h2a', kind: 'h2', text: '1. Defining market failure' },
  { id: 'p2', kind: 'p', text: 'A market is said to fail when the equilibrium quantity of a good or service diverges from the socially optimal quantity. Pigou (1920) framed externalities as the canonical example, where the private cost of an action does not reflect its social cost. Coase (1960) showed that, under low transaction costs and clear property rights, parties may bargain to an efficient outcome without intervention.' },
  { id: 'h2b', kind: 'h2', text: '2. The graduated policy toolkit' },
  { id: 'p3', kind: 'p', text: 'Once a failure is diagnosed, the question becomes: which instrument is best suited to it? A Pigovian tax internalises a negative externality without dictating behaviour, but is informationally demanding. Cap-and-trade markets, in contrast, fix quantity and let price emerge.', comment: { tag: 'Improve', tone: 'warn' as const, text: 'This paragraph leans descriptive. Strengthen by linking each instrument to a specific failure type.' } },
  { id: 'h2c', kind: 'h2', text: '3. A worked example: carbon pricing in Australia' },
  { id: 'p4', kind: 'p', text: "Australia's 2012 carbon price illustrates both the promise and politics of intervention. Within two years emissions in the National Electricity Market fell by approximately 7%, while productivity continued to rise. The repeal in 2014 underscores a recurring theme: well-targeted policy can fail not on its mechanics but on its durability.", comment: { tag: 'Suggest', tone: 'info' as const, text: 'Consider adding a counter-citation (e.g. Garnaut 2014) to acknowledge contested impact estimates.' } },
  { id: 'h2d', kind: 'h2', text: '4. Conclusion' },
  { id: 'p5', kind: 'p', text: 'Market failure is neither a referendum on capitalism nor a justification for unbounded intervention. It is a diagnostic that calibrates response. Pigovian taxes, cap-and-trade, regulation, and direct provision are tools in a graduated toolkit; the discipline of good policy lies in matching tool to failure.' },
];

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconUpload()  { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>; }
function IconSearch()  { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="m20 20-3.5-3.5" /></svg>; }
function IconCheck()   { return <svg className="w-2 h-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" /></svg>; }
function IconChevronDown() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconChevronDownSm() { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconReload()  { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>; }
function IconPlus()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconCalendar() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconSettings() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }

// ─── Band helper ─────────────────────────────────────────────────────────────

function getBand(mark: number) {
  if (mark >= 85) return { label: 'High Distinction', abbr: 'HD', color: '#059669', bg: '#D6F0E2', desc: 'Excellent — minor polish to ship.' };
  if (mark >= 75) return { label: 'Distinction',      abbr: 'D',  color: '#023e8a', bg: '#DCEAF7', desc: 'Strong — a few targeted edits will lift further.' };
  if (mark >= 65) return { label: 'Credit',           abbr: 'Cr', color: '#0099B8', bg: '#DBF2F7', desc: 'Solid foundation — opportunities to deepen analysis.' };
  if (mark >= 50) return { label: 'Pass',             abbr: 'P',  color: '#D97706', bg: '#FCE9CB', desc: 'On track — focus on the suggested next steps.' };
  return            { label: 'Working draft',         abbr: 'WD', color: '#7C3AED', bg: '#EDE4FE', desc: 'Plenty of room to grow — the next steps below will move the needle.' };
}

// ─── Hero chart ───────────────────────────────────────────────────────────────

function MarkingHero() {
  const data = ASSIGNMENT_TREND;
  const last = data[data.length - 1];
  const prev = data[data.length - 2];
  const delta = last - prev;
  const w = 800, h = 220, padX = 40, padTop = 28, padBot = 32;
  const min = 50, max = 100;
  const pts = data.map((v, i) => {
    const x = padX + (i / (data.length - 1)) * (w - padX * 2);
    const y = padTop + (1 - (v - min) / (max - min)) * (h - padTop - padBot);
    return [x, y, v] as [number, number, number];
  });
  const line = pts.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
  const area = line + ` L ${w - padX} ${h - padBot} L ${padX} ${h - padBot} Z`;
  const yTicks = [60, 70, 80, 90];

  return (
    <section className="rounded-3xl p-7 mb-6 text-white relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #03045E 0%, #023e8a 55%, #006AA3 100%)' }}>
      <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full opacity-10"
        style={{ background: 'radial-gradient(circle, #A5E6F3, transparent 70%)' }} />

      <div className="relative flex items-start justify-between gap-8 mb-5 flex-wrap">
        <div>
          <p className="text-xs font-semibold tracking-widest opacity-70 uppercase mb-2">Assignment Feedback Engine</p>
          <h1 className="text-2xl font-extrabold leading-tight">Your AI-marked average is climbing.</h1>
          <p className="text-sm opacity-80 mt-2 max-w-lg">
            Across {data.length} marked drafts this semester, your average rose from <strong className="text-white">{data[0]}%</strong> to <strong className="text-white">{last}%</strong> — most gains came from tighter analysis and stronger source linkage.
          </p>
          <div className="flex items-center gap-5 mt-5">
            <div>
              <p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Latest</p>
              <p className="text-2xl font-extrabold mt-0.5">{last}%</p>
            </div>
            <div className="w-px h-9 bg-white/20" />
            <div>
              <p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">vs. prev</p>
              <p className="text-2xl font-extrabold mt-0.5 text-[#A5E6F3]">+{delta}</p>
            </div>
            <div className="w-px h-9 bg-white/20" />
            <div>
              <p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Marked</p>
              <p className="text-2xl font-extrabold mt-0.5">
                {ASSIGNMENTS.filter(a => a.status === 'marked' || a.status === 'review').length} / {ASSIGNMENTS.length}
              </p>
            </div>
          </div>
        </div>
        <button className="flex-shrink-0 inline-flex items-center gap-2 bg-white text-[#023e8a] hover:bg-[#A5E6F3] text-sm font-bold px-4 py-2.5 rounded-xl shadow-sm">
          <IconUpload /> Submit for marking
        </button>
      </div>

      <div className="relative bg-white/[0.07] rounded-2xl p-4 backdrop-blur-sm border border-white/10">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height: 200 }}>
          <defs>
            <linearGradient id="markGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%"   stopColor="#A5E6F3" stopOpacity="0.55" />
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
          {pts.map(([x], i) => i % 2 === 0 && (
            <text key={i} x={x} y={h - 10} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.5)" fontWeight="600">W{i + 1}</text>
          ))}
          <path d={area} fill="url(#markGrad)" />
          <path d={line} fill="none" stroke="#A5E6F3" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {pts.map(([x, y, v], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={i === pts.length - 1 ? 6 : 3.5}
                fill={i === pts.length - 1 ? '#fff' : '#A5E6F3'}
                stroke="#03045E" strokeWidth={i === pts.length - 1 ? 3 : 0} />
              {i === pts.length - 1 && (
                <text x={x} y={y - 12} textAnchor="middle" fontSize="12" fill="#fff" fontWeight="700">{v}%</text>
              )}
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: AssignmentStatus }) {
  const cfg = {
    marking: { bg: 'bg-[#023e8a]/10',  text: 'text-[#023e8a]',  dot: '#023e8a', label: 'Marking…',     pulse: true },
    marked:  { bg: 'bg-green-50',      text: 'text-green-700',  dot: '#059669', label: 'Marked',        pulse: false },
    review:  { bg: 'bg-amber-50',      text: 'text-amber-800',  dot: '#D97706', label: 'Needs review',  pulse: false },
    draft:   { bg: 'bg-gray-100',      text: 'text-gray-600',   dot: '#94a3b8', label: 'Draft',         pulse: false },
  }[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.pulse ? 'animate-pulse' : ''}`} style={{ background: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

// ─── Marking progress ─────────────────────────────────────────────────────────

function MarkingProgress({ a }: { a: Assignment }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] font-semibold text-[#023e8a]">Generating feedback…</span>
        <span className="text-[11px] font-semibold text-gray-400">{a.progress}%</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${a.progress}%`, background: 'linear-gradient(90deg, #006AA3, #0099B8)' }} />
      </div>
      {a.stages && (
        <div className="flex items-center gap-3 mt-2.5 flex-wrap">
          {a.stages.map((s, i) => (
            <div key={i} className="flex items-center gap-1.5 text-[10px] font-semibold">
              <span className={`w-3 h-3 rounded-full flex items-center justify-center
                ${s.state === 'done' ? 'bg-green-500 text-white' : s.state === 'active' ? 'bg-[#023e8a] text-white' : 'bg-gray-200 text-gray-400'}`}>
                {s.state === 'done' && <IconCheck />}
                {s.state === 'active' && <span className="w-1 h-1 rounded-full bg-white animate-pulse" />}
              </span>
              <span className={s.state === 'pending' ? 'text-gray-400' : 'text-gray-700'}>{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Assignment card ──────────────────────────────────────────────────────────

function AssignmentCard({ a, active, onSelect }: { a: Assignment; active: boolean; onSelect: () => void }) {
  const band = a.mark != null ? getBand(a.mark) : null;
  return (
    <button onClick={onSelect}
      className={`w-full text-left bg-white rounded-2xl border p-5 transition-all hover:shadow-sm
        ${active ? 'border-[#023e8a] ring-2 ring-[#023e8a]/20' : 'border-gray-100'}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1 h-4 rounded-full" style={{ background: a.color }} />
            <span className="text-[11px] font-bold tracking-wide" style={{ color: a.color }}>{a.cls}</span>
            <span className="text-[10px] text-gray-400">·</span>
            <span className="text-[11px] font-medium text-gray-500">{a.type}</span>
          </div>
          <p className="text-base font-bold text-gray-900 leading-snug truncate mb-1">{a.title}</p>
          <p className="text-[11px] text-gray-400">
            {a.status === 'marking' && `Submitted ${a.submitted}`}
            {a.status === 'marked'  && `Submitted ${a.submitted} · returned ${a.returned}`}
            {a.status === 'review'  && `Returned ${a.returned} · v${a.versions}`}
            {a.status === 'draft'   && `${a.words} / ${a.wordLimit} words · last edited ${a.lastEdited}`}
          </p>
        </div>
        <StatusBadge status={a.status} />
      </div>

      {a.status === 'marking' && <MarkingProgress a={a} />}

      {(a.status === 'marked' || a.status === 'review') && band && (
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-center justify-center w-16 h-16 rounded-xl flex-shrink-0" style={{ background: band.bg }}>
            <span className="text-2xl font-extrabold leading-none" style={{ color: band.color }}>{a.mark}</span>
            <span className="text-[9px] font-bold tracking-wider mt-0.5 uppercase" style={{ color: band.color }}>{band.abbr}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: band.color }}>{band.label}</p>
            <p className="text-xs text-gray-600 line-clamp-2 leading-snug">{a.topFeedback}</p>
          </div>
        </div>
      )}

      {a.status === 'draft' && a.words != null && a.wordLimit != null && (
        <div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-1.5">
            <div className="h-full rounded-full bg-gray-300" style={{ width: `${(a.words / a.wordLimit) * 100}%` }} />
          </div>
          <p className="text-[11px] text-gray-500">{a.topFeedback}</p>
        </div>
      )}
    </button>
  );
}

// ─── Feedback section (collapsible) ──────────────────────────────────────────

const TONE_STYLES = {
  good: { bg: 'bg-green-50', dot: '#059669', text: 'text-green-800' },
  warn: { bg: 'bg-amber-50', dot: '#D97706', text: 'text-amber-900' },
  info: { bg: 'bg-[#A5E6F3]/30', dot: '#006AA3', text: 'text-[#03045E]' },
} as const;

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
      {open && (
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

// ─── Rubric breakdown ─────────────────────────────────────────────────────────

function RubricBreakdown() {
  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-5">
      <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-3">Rubric breakdown</p>
      <div className="space-y-3">
        {ASSIGNMENT_RUBRIC.map(r => {
          const pct = r.score / r.max;
          const colour = pct >= 0.85 ? '#059669' : pct >= 0.7 ? '#023e8a' : pct >= 0.5 ? '#D97706' : '#7C3AED';
          return (
            <div key={r.name}>
              <div className="flex items-baseline justify-between mb-1">
                <p className="text-sm font-semibold text-gray-900">{r.name}</p>
                <p className="text-xs text-gray-500">
                  <span className="font-bold" style={{ color: colour }}>{r.score}</span>
                  <span className="text-gray-300"> / {r.max} · {r.weight}%</span>
                </p>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, background: colour }} />
              </div>
              <p className="text-[11px] text-gray-500 mt-1">{r.note}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Document pane ────────────────────────────────────────────────────────────

function DocumentPane() {
  return (
    <div className="rounded-2xl bg-white border border-gray-100 overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-700">Essay-2-v2.docx</span>
          <span className="text-[10px] text-gray-400">· v2 · 1,487 / 1,500 words</span>
        </div>
        <div className="flex items-center gap-1">
          <button className="text-[11px] font-semibold text-gray-600 hover:bg-gray-50 px-2 py-1 rounded-md inline-flex items-center gap-1">
            <IconReload /> Compare v1
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-6 space-y-3" style={{ maxHeight: 640 }}>
        {ASSIGNMENT_DOC.map(p => {
          const tone = p.comment ? TONE_STYLES[p.comment.tone] : null;
          if (p.kind === 'h1') return <h2 key={p.id} className="text-xl font-extrabold text-gray-900 leading-tight">{p.text}</h2>;
          if (p.kind === 'meta') return <p key={p.id} className="text-[11px] text-gray-400 -mt-2 mb-3">{p.text}</p>;
          if (p.kind === 'h2') return <h3 key={p.id} className="text-base font-bold text-gray-900 mt-4">{p.text}</h3>;
          return (
            <div key={p.id} className="relative">
              <p className={`text-[13px] leading-relaxed text-gray-700 ${p.comment ? 'pl-3 -ml-3 border-l-2' : ''}`}
                style={p.comment && tone ? { borderColor: tone.dot } : {}}>
                {p.text}
              </p>
              {p.comment && tone && (
                <div className={`mt-2 mb-1 ml-3 rounded-xl ${tone.bg} px-3 py-2.5 ring-1`}
                  style={{ '--tw-ring-color': tone.dot + '66' } as React.CSSProperties}>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: tone.dot }} />
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${tone.text}`}>{p.comment.tag}</span>
                  </div>
                  <p className={`text-[12px] leading-relaxed ${tone.text}`}>{p.comment.text}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Feedback pane ────────────────────────────────────────────────────────────

function FeedbackPane() {
  const band = getBand(84);
  return (
    <div className="space-y-4">
      {/* Overall mark */}
      <div className="rounded-2xl p-5 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #023e8a, #006AA3)' }}>
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #A5E6F3, transparent 70%)' }} />
        <div className="relative flex items-start gap-4">
          <div className="flex flex-col items-center justify-center w-20 h-20 rounded-2xl flex-shrink-0 bg-white/15">
            <span className="text-3xl font-extrabold leading-none">84</span>
            <span className="text-[9px] font-bold tracking-wider mt-1 opacity-80">/ 100</span>
          </div>
          <div className="flex-1">
            <p className="text-[10px] font-semibold tracking-widest opacity-70 uppercase">Provisional mark · v2</p>
            <p className="text-xl font-extrabold mt-0.5">{band.label}</p>
            <p className="text-xs opacity-85 mt-1 leading-snug">{band.desc}</p>
            <div className="flex items-center gap-2 mt-2 text-[11px] opacity-85">
              <span className="inline-flex items-center gap-1"><IconReload /> v1 was 76</span>
              <span className="opacity-50">·</span>
              <span>+8 since revision</span>
            </div>
          </div>
        </div>
      </div>

      <RubricBreakdown />
      <FeedbackSection title="Strengths" items={ASSIGNMENT_FEEDBACK.strengths} tone="good" />
      <FeedbackSection title="Areas to improve" items={ASSIGNMENT_FEEDBACK.improvements} tone="warn" />
      <FeedbackSection title="Suggested next steps" items={ASSIGNMENT_FEEDBACK.nextSteps} tone="info" />

      <div className="rounded-2xl bg-white border border-gray-100 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#023e8a]/10 text-[#023e8a] flex items-center justify-center flex-shrink-0">
          <IconUpload />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">Resubmit revised version</p>
          <p className="text-[11px] text-gray-500">Apply the next steps and we'll re-mark in ~2 minutes.</p>
        </div>
        <button className="bg-[#023e8a] hover:bg-[#03045E] text-white text-xs font-bold px-3.5 py-2 rounded-lg">Upload v3</button>
      </div>
    </div>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

function Sidebar({ courses, isLoading }: { courses: { id: number; code: string; name: string }[]; isLoading: boolean }) {
  return (
    <aside className="w-72 flex-shrink-0 border-r border-gray-100 bg-white h-full">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">My Classes</p>
          <button className="text-[#023e8a] hover:bg-[#023e8a]/10 px-2 py-1 rounded text-xs font-semibold flex items-center gap-1">
            <IconPlus /> Add
          </button>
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
                <div key={c.id} className="w-full flex items-stretch rounded-lg overflow-hidden hover:bg-gray-50 transition-colors cursor-default">
                  <span className="w-1 flex-shrink-0" style={{ background: color }} />
                  <div className="flex-1 py-2 pl-3 pr-2 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{c.code}</p>
                    <p className="text-xs text-gray-500 truncate">{c.name}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <button className="mt-4 w-full flex items-center justify-between px-2 py-2 text-xs font-semibold tracking-widest text-gray-400 uppercase hover:text-gray-600">
          <span>Semester 1 · 2025</span>
          <IconChevronDownSm />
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MarkAssignmentsPage() {
  useAuth();
  const { courses, isLoading: coursesLoading } = useCourses();
  const [tab, setTab] = useState<'all' | 'progress' | 'marked' | 'drafts'>('all');
  const [selectedId, setSelectedId] = useState<string>('a1');

  const selected = ASSIGNMENTS.find(a => a.id === selectedId);

  const counts = {
    all:      ASSIGNMENTS.length,
    progress: ASSIGNMENTS.filter(a => a.status === 'marking').length,
    marked:   ASSIGNMENTS.filter(a => a.status === 'marked' || a.status === 'review').length,
    drafts:   ASSIGNMENTS.filter(a => a.status === 'draft').length,
  };

  const filtered = ASSIGNMENTS.filter(a => {
    if (tab === 'all')      return true;
    if (tab === 'progress') return a.status === 'marking';
    if (tab === 'marked')   return a.status === 'marked' || a.status === 'review';
    if (tab === 'drafts')   return a.status === 'draft';
    return true;
  });

  const tabs = [
    { key: 'all'      as const, label: 'All' },
    { key: 'progress' as const, label: 'In progress' },
    { key: 'marked'   as const, label: 'Marked' },
    { key: 'drafts'   as const, label: 'Drafts' },
  ];

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <AppTopBar activePage="Mark" />

      <div className="flex" style={{ minHeight: 'calc(100vh - 64px)' }}>
        <Sidebar courses={courses} isLoading={coursesLoading} />

        <main className="flex-1 px-8 py-7 min-w-0">
          {/* Header */}
          <div className="flex items-end justify-between mb-5 flex-wrap gap-4">
            <div>
              <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-1">Assignment Feedback Engine</p>
              <h1 className="text-2xl font-extrabold text-gray-900">Mark assignments</h1>
              <p className="text-sm text-gray-500 mt-0.5">Submit a draft, get rubric-aligned feedback, revise — then resubmit to your unit.</p>
            </div>
            <div className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-100 text-sm text-gray-400 w-72 hover:border-gray-200">
              <IconSearch />
              <input placeholder="Search assignments…" className="flex-1 bg-transparent text-sm placeholder-gray-400 focus:outline-none text-gray-900" />
            </div>
          </div>

          <MarkingHero />

          {/* Tabs */}
          <div className="flex items-center gap-2 mb-5 border-b border-gray-100 pb-2 flex-wrap">
            {tabs.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`relative inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold transition-colors
                  ${tab === t.key ? 'text-[#023e8a]' : 'text-gray-500 hover:text-gray-800'}`}>
                {t.label}
                <span className={`text-[10px] font-bold px-1.5 py-0 rounded-full
                  ${tab === t.key ? 'bg-[#023e8a]/10 text-[#023e8a]' : 'bg-gray-100 text-gray-500'}`}>
                  {counts[t.key]}
                </span>
                {tab === t.key && <span className="absolute -bottom-[10px] left-2 right-2 h-0.5 rounded-full bg-[#023e8a]" />}
              </button>
            ))}
          </div>

          {/* Assignment grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
            {filtered.map(a => (
              <AssignmentCard key={a.id} a={a} active={a.id === selectedId} onSelect={() => setSelectedId(a.id)} />
            ))}
          </div>

          {/* Detail view */}
          {selected && (selected.status === 'marked' || selected.status === 'review') && (
            <section className="rounded-3xl bg-white/40 border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-4 px-1 flex-wrap gap-4">
                <div>
                  <p className="text-[10px] font-semibold tracking-widest text-gray-400 uppercase mb-1">Feedback for</p>
                  <h2 className="text-xl font-extrabold text-gray-900">{selected.title}</h2>
                </div>
                <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-lg p-0.5">
                  <button className="text-[11px] font-semibold text-gray-500 hover:text-gray-800 px-2 py-1 rounded-md">v1 · 76</button>
                  <button className="text-[11px] font-bold text-[#023e8a] bg-[#023e8a]/10 px-2 py-1 rounded-md">v2 · 84</button>
                </div>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
                <div className="xl:col-span-3"><DocumentPane /></div>
                <div className="xl:col-span-2"><FeedbackPane /></div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
