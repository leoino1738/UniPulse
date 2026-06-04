import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AppTopBar from '../components/AppTopBar';
import AppSidebar from '../components/AppSidebar';
import ProcessingStatusBadge from '../components/ProcessingStatusBadge';
import FileUpload from '../components/FileUpload';
import { useState, useEffect, useMemo } from 'react';
import { useCourses, useCourseMaterials, useCalendarEvents } from '../hooks/useCourses';
import { getCourseMaterials, getDashboardStats, listGoals, createGoal, updateGoal, deleteGoal } from '../services/course-service';
import type { Course, StudyGoal, DashboardStats } from '../services/course-service';







const FILE_TYPE_COLORS: Record<string, string> = {
  pdf:               'bg-red-100 text-red-700',
  pptx:              'bg-orange-100 text-orange-700',
  lecture_recording: 'bg-purple-100 text-purple-700',
};

const EVENT_TYPE_COLORS: Record<string, string> = {
  assignment: '#023e8a',
  quiz:       '#0099B8',
  lecture:    '#7C3AED',
  study:      '#059669',
  other:      '#D97706',
};

const COURSE_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#0891B2'];

function IconUpload() { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>; }
function IconChat()   { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>; }
function IconQuiz()   { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>; }
function IconDoc()    { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>; }
function IconCards()  { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><rect x="3" y="5" width="13" height="16" rx="2" /><path d="M7 2l12 3-2 14" /></svg>; }
function IconChart()  { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>; }
function IconTarget() { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg>; }
function IconCheck()  { return <svg className="w-2.5 h-2.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" /></svg>; }
function IconPlus()   { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconSparkle() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2zm7 11l.8 2.7L22 16l-2.2.3L19 19l-.8-2.7L16 16l2.2-.3L19 13zM5 14l.6 2 2 .6-2 .6L5 19l-.6-1.8-2-.6 2-.6L5 14z" /></svg>; }
function IconSend()   { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>; }
function IconCalendar() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconSettings() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }

function ScoreTrendCard({ scoreTrend, avgScore }: { scoreTrend: number[]; avgScore: number | null }) {
  const data = scoreTrend.length >= 2 ? scoreTrend : [];
  const last = data.length > 0 ? data[data.length - 1] : null;
  const prev = data.length > 1 ? data[data.length - 2] : null;
  const delta = last != null && prev != null ? last - prev : null;
  const w = 220, h = 64, pad = 4;
  const max = data.length > 0 ? Math.max(...data) : 100;
  const min = data.length > 0 ? Math.min(...data) : 0;
  const pts = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2);
    return [x, y] as [number, number];
  });
  const line = pts.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
  const area = pts.length > 1 ? line + ` L ${w - pad} ${h} L ${pad} ${h} Z` : '';
  return (
    <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">AI-marked average</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-gray-900">{avgScore != null ? `${avgScore}%` : "—"}</span>
            {delta != null && <span className={`text-xs font-semibold ${delta >= 0 ? "text-green-600" : "text-red-500"}`}>{delta >= 0 ? "↑" : "↓"} {Math.abs(delta)}% vs. last</span>}
          </div>
        </div>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-green-50 text-green-600"><IconChart /></div>
      </div>
      {data.length >= 2 ? (
        <>
          <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-16">
            <defs>
              <linearGradient id="scoreGrad" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#006AA3" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#006AA3" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill="url(#scoreGrad)" />
            <path d={line} fill="none" stroke="#023e8a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            {pts.map(([x, y], i) => i === pts.length - 1 ? <circle key={i} cx={x} cy={y} r="3.5" fill="#023e8a" stroke="#fff" strokeWidth="2" /> : null)}
          </svg>
          <div className="flex justify-between text-[10px] text-gray-400 font-medium mt-1"><span>{data.length} submissions ago</span><span>this week</span></div>
        </>
      ) : (
        <p className="text-xs text-gray-400 text-center py-4">Submit assignments to see your trend.</p>
      )}
    </div>
  );
}

function WeakTopicsCard({ weakTopics }: { weakTopics: DashboardStats["weak_topics"] }) {
  const colors = ["#023e8a", "#0099B8", "#7C3AED", "#D97706", "#059669"];
  return (
    <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">Revisit these</p>
          <p className="text-sm font-semibold text-gray-900 mt-0.5">Topics where you've been under 70%</p>
        </div>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-50 text-amber-600"><IconTarget /></div>
      </div>
      {weakTopics.length === 0 ? (
        <p className="text-xs text-gray-400 text-center py-4">No weak topics yet — keep practising!</p>
      ) : (
        <div className="space-y-2.5">
          {weakTopics.map((t, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-1 h-8 rounded-full flex-shrink-0" style={{ background: colors[i % colors.length] }} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{t.topic}</p>
                <p className="text-[11px] text-gray-400">{t.course_code} · {t.accuracy}% avg</p>
              </div>
              <Link to="/quizzes" className="text-[11px] font-semibold text-[#023e8a] hover:underline flex-shrink-0 inline-flex items-center min-h-[44px] md:min-h-0 px-2 md:px-0">Practice →</Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function IconTrash() { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>; }

function StudyGoalsSection({ goals, courses, onToggle, onDelete, onAdd }: {
  goals: StudyGoal[]; courses: Course[];
  onToggle: (id: number, done: boolean) => void;
  onDelete: (id: number) => void;
  onAdd: (text: string, courseId?: number) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState("");
  const [newCourseId, setNewCourseId] = useState<number | undefined>();
  const doneCount = goals.filter(g => g.done).length;
  function handleAdd() {
    if (!newText.trim()) return;
    onAdd(newText.trim(), newCourseId);
    setNewText(""); setNewCourseId(undefined); setAdding(false);
  }
  return (
    <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm font-semibold text-gray-900">This week's study goals</p>
          <p className="text-xs text-gray-400">{doneCount} of {goals.length} complete{goals.length === 0 ? " · add your first goal below" : ""}</p>
        </div>
        <button onClick={() => setAdding(a => !a)} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#023e8a] hover:underline min-h-[44px] md:min-h-0 px-2 md:px-0"><IconPlus /> Add goal</button>
      </div>
      {adding && (
        <div className="flex items-center gap-2 mb-4 p-3 rounded-xl bg-gray-50 border border-gray-100">
          <select value={newCourseId ?? ""} onChange={e => setNewCourseId(e.target.value ? Number(e.target.value) : undefined)}
            className="h-8 px-2 border border-gray-200 rounded-lg text-xs focus:outline-none bg-white">
            <option value="">No course</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
          </select>
          <input value={newText} onChange={e => setNewText(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAdd()}
            placeholder="e.g. Review Week 9 slides"
            className="flex-1 h-8 px-3 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#023e8a]/20" />
          <button onClick={handleAdd} className="h-8 px-3 rounded-lg bg-[#023e8a] text-white text-xs font-semibold">Add</button>
          <button onClick={() => setAdding(false)} className="h-8 px-2 text-gray-400 text-xs">Cancel</button>
        </div>
      )}
      {goals.length === 0 && !adding ? (
        <p className="text-xs text-gray-400 text-center py-6">No goals yet. Add one to track your week.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {goals.map(g => {
            const course = courses.find(c => c.id === g.course_id);
            const color = course ? COURSE_COLORS[courses.indexOf(course) % COURSE_COLORS.length] : "#64748b";
            return (
              <div key={g.id} className={`rounded-xl p-3 border group relative ${g.done ? "bg-green-50/50 border-green-100" : "bg-gray-50 border-gray-100"}`}>
                <button onClick={() => onDelete(g.id)} className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-gray-300 hover:text-red-400"><IconTrash /></button>
                <div className="flex items-center gap-2 mb-2">
                  <button onClick={() => onToggle(g.id, !g.done)}
                    className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${g.done ? "bg-green-500 text-white" : "border-2 border-gray-300"}`}>
                    {g.done && <IconCheck />}
                  </button>
                  {course && <span className="text-[10px] font-bold" style={{ color }}>{course.code}</span>}
                </div>
                <p className={`text-xs ${g.done ? "text-gray-400 line-through" : "text-gray-800 font-medium"}`}>{g.text}</p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const firstName = user?.name?.split(' ')[0] ?? 'there';
  const { courses, setCourses } = useCourses();
  const { events } = useCalendarEvents();
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const { materials, setMaterials } = useCourseMaterials(selectedCourseId);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const streakCount = stats?.streak ?? 0;
  const [goals, setGoals] = useState<StudyGoal[]>([]);

  useEffect(() => {
    if (courses.length > 0 && !selectedCourseId) setSelectedCourseId(courses[0].id);
  }, [courses]);

  useEffect(() => {
    getDashboardStats().then(setStats).catch(() => {});
    listGoals().then(setGoals).catch(() => {});
  }, []);

  async function handleToggleGoal(id: number, done: boolean) {
    const updated = await updateGoal(id, { done });
    setGoals(gs => gs.map(g => g.id === id ? updated : g));
  }
  async function handleDeleteGoal(id: number) {
    await deleteGoal(id);
    setGoals(gs => gs.filter(g => g.id !== id));
  }
  async function handleAddGoal(text: string, courseId?: number) {
    const goal = await createGoal(text, courseId);
    setGoals(gs => [...gs, goal]);
  }

  const upcomingDeadlines = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return [...events].filter(ev => new Date(ev.date) >= today).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).slice(0, 3);
  }, [events]);

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Dashboard" />
      <div className="flex">
        <AppSidebar selectedCourseId={selectedCourseId} onSelectCourse={setSelectedCourseId}
          onCourseCreated={(course: Course) => { setCourses(prev => [...prev, course]); setSelectedCourseId(course.id); }} />
        <main className="flex-1 p-4 md:p-8 min-w-0">
          <section className="rounded-3xl p-7 mb-6 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #03045E 0%, #023e8a 55%, #006AA3 100%)' }}>
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full opacity-20" style={{ background: 'radial-gradient(circle, #A5E6F3, transparent 70%)' }} />
            <div className="absolute right-20 bottom-4 w-32 h-32 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #fff, transparent 70%)' }} />
            <div className="relative flex items-center justify-between gap-6">
              <div>
                <p className="text-xs font-semibold tracking-widest opacity-70 uppercase mb-2">{(() => { const h = new Date().getHours(); return h < 12 ? `Good morning, ${firstName} ☀️` : h < 17 ? `Good afternoon, ${firstName} ☀️` : h < 21 ? `Good evening, ${firstName} 🌙` : `Good night, ${firstName} 🌝`; })()}</p>
                <h1 className="text-2xl md:text-3xl font-extrabold leading-tight">Let's keep the {streakCount}-day streak going.</h1>
                <p className="text-sm opacity-80 mt-2 max-w-md">You've completed {goals.filter(g => g.done).length} of {goals.length} study goals this week.</p>
                <div className="flex items-center gap-5 mt-5">
                  <div><p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Today</p><p className="text-xl font-extrabold mt-0.5">{courses.length} classes</p></div>
                  <div className="w-px h-8 bg-white/20" />
                  <div><p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Due</p><p className="text-xl font-extrabold mt-0.5">{upcomingDeadlines.length} this week</p></div>
                  <div className="w-px h-8 bg-white/20" />
                  <div><p className="text-[10px] font-semibold tracking-widest opacity-60 uppercase">Streak</p><p className="text-xl font-extrabold mt-0.5">{streakCount} 🔥</p></div>
                </div>
              </div>
              <div className="relative w-40 h-40 flex-shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.15)" strokeWidth="8" fill="none" />
                  <circle cx="50" cy="50" r="44" stroke="#A5E6F3" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={2 * Math.PI * 44} strokeDashoffset={2 * Math.PI * 44 * (1 - (goals.length > 0 ? goals.filter(g => g.done).length / goals.length : 0))} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-[10px] font-semibold tracking-widest opacity-70 uppercase">Weekly goal</p>
                  <p className="text-3xl font-extrabold">{goals.length > 0 ? `${Math.round(goals.filter(g => g.done).length / goals.length * 100)}%` : "—"}</p>
                  <p className="text-[10px] opacity-70">{goals.filter(g => g.done).length} / {goals.length} done</p>
                </div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
            {[
              { icon: <IconUpload />, label: 'Upload file',       desc: 'PDF, slides, video',  color: '#023e8a', to: '/library' },
              { icon: <IconChat />,   label: 'Ask AI tutor',      desc: '24/7 context-aware',  color: '#006AA3', to: '/ai-tutor'  },
              { icon: <IconQuiz />,   label: 'Start quiz',        desc: 'Spaced repetition',   color: '#7C3AED', to: '/quizzes'   },
              { icon: <IconDoc />,    label: 'Mark assignment',   desc: 'Instant AI feedback', color: '#D97706', to: '/mark-assignments' },
              { icon: <IconCards />,  label: 'Create flashcards', desc: 'From your notes',     color: '#059669', to: '/flashcards'     },
            ].map(a => (
              <Link key={a.label} to={a.to} className="card-hover flex items-center gap-3 p-3 rounded-xl bg-white border border-gray-100 shadow-sm text-left w-full">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white flex-shrink-0" style={{ background: a.color }}>{a.icon}</div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{a.label}</p>
                  <p className="text-xs text-gray-400 truncate">{a.desc}</p>
                </div>
              </Link>
            ))}
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-6">
            <div className="lg:col-span-3 rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
              <div className="mb-3">
                <p className="text-sm font-semibold text-gray-900">Today's upload</p>
                <p className="text-xs text-gray-400">Drop lecture slides or recordings — we'll process them while you study</p>
              </div>
              <FileUpload courseId={selectedCourseId ?? 1} onUploadComplete={() => { if (selectedCourseId) getCourseMaterials(selectedCourseId).then(setMaterials); }} />
              <div className="mt-4">
                {materials.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-4">No materials yet. Upload a file above.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {materials.map(m => (
                      <div key={m.id} className="card-hover bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 text-sm truncate">{m.title}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{new Date(m.created_at).toLocaleDateString()}</p>
                          </div>
                          <span className={`flex-shrink-0 text-xs font-bold px-2 py-0.5 rounded-md ${FILE_TYPE_COLORS[m.file_type] ?? 'bg-gray-100 text-gray-600'}`}>{m.file_type.toUpperCase()}</span>
                        </div>
                        <ProcessingStatusBadge status={m.processing_status} size="lg" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="lg:col-span-2">
              <div onClick={() => navigate('/ai-tutor')} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && navigate('/ai-tutor')}
                className="rounded-2xl overflow-hidden relative cursor-pointer hover:shadow-xl hover:-translate-y-0.5 transition-all h-full"
                style={{ background: 'linear-gradient(135deg, #03045E 0%, #006AA3 60%, #0099B8 100%)' }}>
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 90% 10%, rgba(255,255,255,0.5), transparent 40%), radial-gradient(circle at 10% 90%, rgba(165,230,243,0.4), transparent 40%)' }} />
                <div className="relative p-5 text-white h-full flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center backdrop-blur-sm"><IconSparkle /></div>
                      <div><p className="font-bold text-sm">24/7 AI Tutor</p><p className="text-[11px] opacity-70">Context-aware to your materials</p></div>
                    </div>
                    <span className="text-[10px] font-semibold bg-white/15 px-2 py-0.5 rounded-full">Online</span>
                  </div>
                  <div className="space-y-2 mb-3 flex-1">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl rounded-tr-sm px-3 py-2 ml-6"><p className="text-xs opacity-90">Can you explain Big-O notation with a real example?</p></div>
                    <div className="bg-white rounded-xl rounded-tl-sm px-3 py-2 mr-6"><p className="text-xs text-gray-700 leading-relaxed line-clamp-3">Sure — Big-O describes how runtime grows with input size. Think of searching a name in a phonebook: scanning every entry is O(n), but jumping to the middle repeatedly is O(log n).</p></div>
                  </div>
                  <div className="flex items-center gap-2 bg-white rounded-xl p-1 pr-1">
                    <input placeholder="Ask anything about your classes…" className="flex-1 bg-transparent text-xs text-gray-900 placeholder-gray-400 px-2 py-1.5 focus:outline-none" readOnly />
                    <button className="bg-[#023e8a] hover:bg-[#03045E] text-white w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors"><IconSend /></button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
            <ScoreTrendCard scoreTrend={stats?.score_trend ?? []} avgScore={stats?.avg_score ?? null} />
            <WeakTopicsCard weakTopics={stats?.weak_topics ?? []} />
            <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-gray-900">Upcoming</p>
                <Link to="/calendar" className="text-[11px] font-semibold text-[#023e8a] hover:underline">Calendar →</Link>
              </div>
              {upcomingDeadlines.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">No upcoming events. Add some in the calendar.</p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingDeadlines.map(ev => {
                    const color = EVENT_TYPE_COLORS[ev.event_type] ?? '#6B7280';
                    const d = new Date(ev.date);
                    const daysFromNow = Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                    const course = courses.find(c => c.id === ev.course_id);
                    return (
                      <div key={ev.id} className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg flex flex-col items-center justify-center flex-shrink-0" style={{ background: color + '15' }}>
                          <span className="text-[9px] font-bold uppercase" style={{ color }}>{d.toLocaleString('default', { month: 'short' }).toUpperCase()}</span>
                          <span className="text-sm font-extrabold leading-none" style={{ color }}>{d.getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{ev.title}</p>
                          <p className="text-[11px] text-gray-400">{course?.code ?? 'No course'}</p>
                        </div>
                        <span className="text-[11px] font-semibold flex-shrink-0 px-2 py-0.5 rounded-full" style={{ background: color + '15', color }}>
                          {daysFromNow <= 0 ? 'today' : `${daysFromNow}d`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          <StudyGoalsSection goals={goals} courses={courses} onToggle={handleToggleGoal} onDelete={handleDeleteGoal} onAdd={handleAddGoal} />
        </main>
      </div>
    </div>
  );
}