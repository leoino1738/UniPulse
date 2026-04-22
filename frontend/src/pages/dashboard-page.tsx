import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AppTopBar from '../components/AppTopBar';
import ProcessingStatusBadge from '../components/ProcessingStatusBadge';
import type { ProcessingStatus } from '../services/content-service';

// ─── Static demo data ────────────────────────────────────────────────────────

const CLASSES = [
  { code: 'COMP2123', name: 'Data Structures & Algorithms', color: '#023e8a', next: 'Tue 10:00', dueSoon: 'Assignment 2 — Fri' },
  { code: 'INFO1113', name: 'Object-Oriented Programming',  color: '#0099B8', next: 'Wed 14:00', dueSoon: 'Quiz 4 — Thu' },
  { code: 'ECON1001', name: 'Introductory Microeconomics', color: '#7C3AED', next: 'Mon 09:00', dueSoon: null },
  { code: 'STAT2011', name: 'Probability & Estimation',    color: '#D97706', next: 'Thu 11:00', dueSoon: 'Lab report — Sun' },
  { code: 'PHIL1012', name: 'Introductory Logic',          color: '#059669', next: 'Fri 13:00', dueSoon: null },
];

const MATERIALS: { id: number; title: string; cls: string; type: string; status: ProcessingStatus; time: string; errorMessage?: string }[] = [
  { id: 1, title: 'Week 9 — Graph Algorithms',            cls: 'COMP2123', type: 'PPTX', status: 'completed',  time: '2h ago' },
  { id: 2, title: 'Lecture Recording — Dijkstra',         cls: 'COMP2123', type: 'MP4',  status: 'processing', time: 'just now' },
  { id: 3, title: 'Ch. 7 — Consumer Theory',              cls: 'ECON1001', type: 'PDF',  status: 'completed',  time: 'yesterday' },
  { id: 4, title: 'Tute 5 answers',                       cls: 'STAT2011', type: 'PDF',  status: 'failed',     time: '5m ago', errorMessage: 'Could not extract text — file may be scanned or password-protected.' },
];

const FILE_TYPE_COLORS: Record<string, string> = {
  PDF:  'bg-red-100 text-red-700',
  PPTX: 'bg-orange-100 text-orange-700',
  MP4:  'bg-purple-100 text-purple-700',
  MP3:  'bg-blue-100 text-blue-700',
  DOCX: 'bg-sky-100 text-sky-700',
};

const STREAK_DATA = [true, true, true, true, true, false, false];

const DEADLINES = [
  { when: 'Fri 18', month: 'APR', title: 'DSA Assignment 2', cls: 'COMP2123', color: '#023e8a', days: 2 },
  { when: 'Sun 20', month: 'APR', title: 'STAT Lab Report',  cls: 'STAT2011', color: '#D97706', days: 4 },
  { when: 'Thu 24', month: 'APR', title: 'OOP Quiz 4',       cls: 'INFO1113', color: '#0099B8', days: 8 },
];

const WEAK_TOPICS = [
  { topic: 'Recurrence relations',          cls: 'COMP2123', color: '#023e8a', accuracy: 42 },
  { topic: 'Inheritance vs. composition',   cls: 'INFO1113', color: '#0099B8', accuracy: 58 },
  { topic: 'Marginal rate of substitution', cls: 'ECON1001', color: '#7C3AED', accuracy: 63 },
];

const SCORE_TREND = [62, 65, 68, 64, 72, 75, 78, 82];

const GOALS = [
  { done: true,  text: 'Review Week 9 DSA slides', cls: 'COMP2123', color: '#023e8a' },
  { done: true,  text: 'Complete 2 ECON quizzes',  cls: 'ECON1001', color: '#7C3AED' },
  { done: true,  text: 'Upload tutorial notes',    cls: 'INFO1113', color: '#0099B8' },
  { done: false, text: 'Draft Assignment 2 intro', cls: 'COMP2123', color: '#023e8a' },
  { done: false, text: 'STAT probability practice',cls: 'STAT2011', color: '#D97706' },
];

// ─── SVG icons ───────────────────────────────────────────────────────────────

function IconUpload() { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>; }
function IconChat()   { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>; }
function IconQuiz()   { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>; }
function IconDoc()    { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>; }
function IconCards()  { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><rect x="3" y="5" width="13" height="16" rx="2" /><path d="M7 2l12 3-2 14" /></svg>; }
function IconChart()  { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>; }
function IconTarget() { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg>; }
function IconCheck()  { return <svg className="w-2.5 h-2.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" /></svg>; }
function IconPlus()   { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconChevronDown() { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconSparkle() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2zm7 11l.8 2.7L22 16l-2.2.3L19 19l-.8-2.7L16 16l2.2-.3L19 13zM5 14l.6 2 2 .6-2 .6L5 19l-.6-1.8-2-.6 2-.6L5 14z" /></svg>; }
function IconSend()   { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>; }
function IconCalendar() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconTrophy() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 002.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 012.916.52 6.003 6.003 0 01-5.395 4.972m0 0a6.726 6.726 0 01-2.749 1.35m0 0a6.772 6.772 0 01-3.044 0" /></svg>; }
function IconSettings() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }

// ─── Sidebar ─────────────────────────────────────────────────────────────────

function Sidebar() {
  return (
    <aside className="w-72 flex-shrink-0 border-r border-gray-100 bg-white">
      <div className="p-4">
        {/* Current classes */}
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">My Classes</p>
          <button className="text-[#023e8a] hover:bg-[#023e8a]/10 px-2 py-1 rounded text-xs font-semibold flex items-center gap-1">
            <IconPlus /> Add
          </button>
        </div>
        <div className="space-y-1.5">
          {CLASSES.map(c => (
            <button
              key={c.code}
              className="w-full flex items-stretch rounded-lg overflow-hidden hover:bg-gray-50 text-left group transition-colors"
            >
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

        {/* Past semester */}
        <button className="mt-4 w-full flex items-center justify-between px-2 py-2 text-xs font-semibold tracking-widest text-gray-400 uppercase hover:text-gray-600">
          <span>Semester 1 · 2025</span>
          <IconChevronDown />
        </button>

        {/* Bottom links */}
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
          <a className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm cursor-pointer">
            <IconCalendar /> Calendar
          </a>
          <a className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm cursor-pointer">
            <IconTrophy /> Leaderboard
          </a>
          <a className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm cursor-pointer">
            <IconSettings /> Settings
          </a>
        </div>
      </div>
    </aside>
  );
}

// ─── Score trend chart ────────────────────────────────────────────────────────

function ScoreTrendCard() {
  const max = Math.max(...SCORE_TREND);
  const min = Math.min(...SCORE_TREND);
  const last = SCORE_TREND[SCORE_TREND.length - 1];
  const prev = SCORE_TREND[SCORE_TREND.length - 2];
  const delta = last - prev;
  const w = 220, h = 64, pad = 4;
  const pts = SCORE_TREND.map((v, i) => {
    const x = pad + (i / (SCORE_TREND.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2);
    return [x, y] as [number, number];
  });
  const line = pts.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
  const area = line + ` L ${w - pad} ${h} L ${pad} ${h} Z`;

  return (
    <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">AI-marked average</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-gray-900">{last}%</span>
            <span className={`text-xs font-semibold ${delta >= 0 ? 'text-green-600' : 'text-red-500'}`}>
              {delta >= 0 ? '↑' : '↓'} {Math.abs(delta)}% vs. last week
            </span>
          </div>
        </div>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-green-50 text-green-600">
          <IconChart />
        </div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-16">
        <defs>
          <linearGradient id="scoreGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#006AA3" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#006AA3" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#scoreGrad)" />
        <path d={line} fill="none" stroke="#023e8a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map(([x, y], i) =>
          i === pts.length - 1 ? (
            <circle key={i} cx={x} cy={y} r="3.5" fill="#023e8a" stroke="#fff" strokeWidth="2" />
          ) : null
        )}
      </svg>
      <div className="flex justify-between text-[10px] text-gray-400 font-medium mt-1">
        <span>8 wks ago</span>
        <span>this week</span>
      </div>
    </div>
  );
}

// ─── Dashboard page ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const firstName = user?.name?.split(' ')[0] ?? 'there';
  const streakCount = STREAK_DATA.filter(Boolean).length;

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Dashboard" />

      <div className="flex">
        <Sidebar />

        <main className="flex-1 p-8 min-w-0">

          {/* ── Hero greeting card ─────────────────────────────────── */}
          <section
            className="rounded-3xl p-7 mb-6 text-white relative overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #03045E 0%, #023e8a 55%, #006AA3 100%)' }}
          >
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full opacity-20"
              style={{ background: 'radial-gradient(circle, #A5E6F3, transparent 70%)' }} />
            <div className="absolute right-20 bottom-4 w-32 h-32 rounded-full opacity-10"
              style={{ background: 'radial-gradient(circle, #fff, transparent 70%)' }} />

            <div className="relative flex items-center justify-between gap-6">
              <div>
                <p className="text-xs font-semibold tracking-widest opacity-70 uppercase mb-2">
                  Good morning, {firstName} ☀️
                </p>
                <h1 className="text-3xl font-extrabold leading-tight">
                  Let's keep the {streakCount}-day streak going.
                </h1>
                <p className="text-sm opacity-80 mt-2 max-w-md">
                  You've completed 3 of 5 study goals this week. 2 hours of focused study today will push you past your weekly target.
                </p>

                <div className="flex items-center gap-5 mt-5">
                  <div>
                    <p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Today</p>
                    <p className="text-xl font-extrabold mt-0.5">2 classes</p>
                  </div>
                  <div className="w-px h-8 bg-white/20" />
                  <div>
                    <p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Due</p>
                    <p className="text-xl font-extrabold mt-0.5">3 this week</p>
                  </div>
                  <div className="w-px h-8 bg-white/20" />
                  <div>
                    <p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Streak</p>
                    <p className="text-xl font-extrabold mt-0.5">{streakCount} 🔥</p>
                  </div>
                </div>
              </div>

              {/* Radial progress ring */}
              <div className="relative w-40 h-40 flex-shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.15)" strokeWidth="8" fill="none" />
                  <circle cx="50" cy="50" r="44" stroke="#A5E6F3" strokeWidth="8" fill="none"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 44}
                    strokeDashoffset={2 * Math.PI * 44 * (1 - 0.6)}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-[10px] font-semibold tracking-widest opacity-70 uppercase">Weekly goal</p>
                  <p className="text-3xl font-extrabold">60%</p>
                  <p className="text-[10px] opacity-70">6 / 10 hrs</p>
                </div>
              </div>
            </div>
          </section>

          {/* ── Quick actions ──────────────────────────────────────── */}
          <section className="grid grid-cols-5 gap-3 mb-6">
            {[
              { icon: <IconUpload />, label: 'Upload file',       desc: 'PDF, slides, video',   color: '#023e8a', to: '/materials' },
              { icon: <IconChat />,   label: 'Ask AI tutor',      desc: '24/7 context-aware',   color: '#006AA3', to: '/ai-tutor'  },
              { icon: <IconQuiz />,   label: 'Start quiz',        desc: 'Spaced repetition',    color: '#7C3AED', to: '#'          },
              { icon: <IconDoc />,    label: 'Mark assignment',   desc: 'Instant AI feedback',  color: '#D97706', to: '#'          },
              { icon: <IconCards />,  label: 'Create flashcards', desc: 'From your notes',      color: '#059669', to: '#'          },
            ].map(a => (
              <Link
                key={a.label}
                to={a.to}
                className="card-hover flex items-center gap-3 p-3 rounded-xl bg-white border border-gray-100 shadow-sm text-left w-full"
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white flex-shrink-0" style={{ background: a.color }}>
                  {a.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{a.label}</p>
                  <p className="text-xs text-gray-400 truncate">{a.desc}</p>
                </div>
              </Link>
            ))}
          </section>

          {/* ── Upload + AI Tutor row ──────────────────────────────── */}
          <section className="grid grid-cols-5 gap-5 mb-6">
            {/* Today's uploads */}
            <div className="col-span-3 rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
              <div className="mb-3">
                <p className="text-sm font-semibold text-gray-900">Today's upload</p>
                <p className="text-xs text-gray-400">Drop lecture slides or recordings — we'll process them while you study</p>
              </div>
              {/* Upload zone */}
              <div
                className="relative rounded-2xl border-2 border-dashed border-[#006AA3]/30 hover:border-[#023e8a] hover:bg-[#A5E6F3]/10 p-5 cursor-pointer transition-all"
                style={{ background: 'linear-gradient(180deg, rgba(165,230,243,0.08) 0%, rgba(255,255,255,0) 100%)' }}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}>
                    <IconUpload />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 text-sm">Drop your lecture slides, notes, or recordings</p>
                    <p className="text-xs text-gray-500 mt-0.5">PDF, PPTX, DOCX, MP4, MP3 · up to 200 MB</p>
                  </div>
                  <button className="hidden sm:inline-flex items-center gap-2 bg-[#023e8a] hover:bg-[#03045E] text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-sm transition-colors">
                    Browse files
                  </button>
                </div>
              </div>
              {/* Material cards */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                {MATERIALS.map(m => (
                  <div key={m.id} className="card-hover bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 text-sm truncate">{m.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">Updated {m.time}</p>
                      </div>
                      <span className={`flex-shrink-0 text-xs font-bold px-2 py-0.5 rounded-md ${FILE_TYPE_COLORS[m.type] ?? 'bg-gray-100 text-gray-600'}`}>
                        {m.type}
                      </span>
                    </div>
                    <ProcessingStatusBadge status={m.status} size="lg" />
                    {m.status === 'failed' && m.errorMessage && (
                      <p className="mt-3 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                        {m.errorMessage}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* AI Tutor CTA */}
            <div className="col-span-2">
              <div
                onClick={() => navigate('/ai-tutor')}
                role="button"
                tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && navigate('/ai-tutor')}
                className="rounded-2xl overflow-hidden relative cursor-pointer hover:shadow-xl hover:-translate-y-0.5 transition-all h-full"
                style={{ background: 'linear-gradient(135deg, #03045E 0%, #006AA3 60%, #0099B8 100%)' }}
              >
                <div className="absolute inset-0 opacity-20"
                  style={{ backgroundImage: 'radial-gradient(circle at 90% 10%, rgba(255,255,255,0.5), transparent 40%), radial-gradient(circle at 10% 90%, rgba(165,230,243,0.4), transparent 40%)' }} />
                <div className="relative p-5 text-white h-full flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center backdrop-blur-sm">
                        <IconSparkle />
                      </div>
                      <div>
                        <p className="font-bold text-sm">24/7 AI Tutor</p>
                        <p className="text-[11px] opacity-70">Context-aware to your materials</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold bg-white/15 px-2 py-0.5 rounded-full">Online</span>
                  </div>

                  <div className="space-y-2 mb-3 flex-1">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl rounded-tr-sm px-3 py-2 ml-6">
                      <p className="text-xs opacity-90">Can you explain Big-O notation with a real example?</p>
                    </div>
                    <div className="bg-white rounded-xl rounded-tl-sm px-3 py-2 mr-6">
                      <p className="text-xs text-gray-700 leading-relaxed line-clamp-3">
                        Sure — Big-O describes how runtime grows with input size. Think of searching a name in a phonebook: scanning every entry is O(n), but jumping to the middle repeatedly is O(log n).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-white rounded-xl p-1 pr-1">
                    <input
                      placeholder="Ask anything about your classes…"
                      className="flex-1 bg-transparent text-xs text-gray-900 placeholder-gray-400 px-2 py-1.5 focus:outline-none"
                      readOnly
                    />
                    <button className="bg-[#023e8a] hover:bg-[#03045E] text-white w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors">
                      <IconSend />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ── Progress trio ──────────────────────────────────────── */}
          <section className="grid grid-cols-3 gap-5 mb-6">
            {/* Score trend */}
            <ScoreTrendCard />

            {/* Weak topics */}
            <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">Revisit these</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">Topics where you've been under 70%</p>
                </div>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-50 text-amber-600">
                  <IconTarget />
                </div>
              </div>
              <div className="space-y-2.5">
                {WEAK_TOPICS.map(t => (
                  <div key={t.topic} className="flex items-center gap-3">
                    <span className="w-1 h-8 rounded-full flex-shrink-0" style={{ background: t.color }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{t.topic}</p>
                      <p className="text-[11px] text-gray-400">{t.cls} · {t.accuracy}% avg</p>
                    </div>
                    <button className="text-[11px] font-semibold text-[#023e8a] hover:underline flex-shrink-0">Practice →</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Deadlines */}
            <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-gray-900">Upcoming</p>
                <a className="text-[11px] font-semibold text-[#023e8a] hover:underline cursor-pointer">Calendar →</a>
              </div>
              <div className="space-y-2.5">
                {DEADLINES.map(d => (
                  <div key={d.title} className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg flex flex-col items-center justify-center flex-shrink-0" style={{ background: d.color + '15' }}>
                      <span className="text-[9px] font-bold uppercase" style={{ color: d.color }}>{d.month}</span>
                      <span className="text-sm font-extrabold leading-none" style={{ color: d.color }}>{d.when.split(' ')[1]}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{d.title}</p>
                      <p className="text-[11px] text-gray-400">{d.cls}</p>
                    </div>
                    <span className="text-[11px] font-semibold flex-shrink-0 px-2 py-0.5 rounded-full"
                      style={{ background: d.color + '15', color: d.color }}>{d.days}d</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── Goals checklist ───────────────────────────────────── */}
          <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-gray-900">This week's study goals</p>
                <p className="text-xs text-gray-400">3 of 5 complete · auto-generated from your deadlines</p>
              </div>
              <button className="text-[11px] font-semibold text-[#023e8a] hover:underline">Edit goals</button>
            </div>
            <div className="grid grid-cols-5 gap-3">
              {GOALS.map((g, i) => (
                <div key={i} className={`rounded-xl p-3 border ${g.done ? 'bg-green-50/50 border-green-100' : 'bg-gray-50 border-gray-100'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center ${g.done ? 'bg-green-500 text-white' : 'border-2 border-gray-300'}`}>
                      {g.done && <IconCheck />}
                    </div>
                    <span className="text-[10px] font-bold" style={{ color: g.color }}>{g.cls}</span>
                  </div>
                  <p className={`text-xs ${g.done ? 'text-gray-400 line-through' : 'text-gray-800 font-medium'}`}>{g.text}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
