import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCourses, useCalendarEvents } from '../hooks/useCourses';
import { createCourse } from '../services/course-service';
import type { Course } from '../services/course-service';
import { useSidebarDrawer } from '../contexts/SidebarDrawerContext';

const COURSE_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#0891B2'];

const EVENT_TYPE_COLORS: Record<string, string> = {
  assignment: '#023e8a',
  quiz:       '#0099B8',
  lecture:    '#7C3AED',
  study:      '#059669',
  other:      '#D97706',
};

function IconPlus()     { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconChevronDown() { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconCalendar() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconSettings() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }

interface AppSidebarProps {
  selectedCourseId?: number | null;
  onSelectCourse?: (id: number) => void;
  onCourseCreated?: (course: Course) => void;
}

export default function AppSidebar({ selectedCourseId = null, onSelectCourse, onCourseCreated }: AppSidebarProps) {
  const { courses } = useCourses();
  const { events } = useCalendarEvents();
  const { isOpen, close, registerSidebar } = useSidebarDrawer();

  // Register presence so AppTopBar knows whether to show the hamburger.
  useEffect(() => registerSidebar(), [registerSidebar]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', university: 'RMIT', semester: '' });
  const [submitting, setSubmitting] = useState(false);

  const nextEventByCourse = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const map: Record<number, { title: string; date: Date; color: string }> = {};
    events.forEach(ev => {
      const d = new Date(ev.date);
      if (!ev.course_id || d < now) return;
      if (!map[ev.course_id] || d < map[ev.course_id].date) {
        map[ev.course_id] = { title: ev.title, date: d, color: EVENT_TYPE_COLORS[ev.event_type] ?? '#6B7280' };
      }
    });
    return map;
  }, [events]);

  function formatDueLabel(date: Date): string {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const diff = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    if (diff <= 6) return days[date.getDay()];
    return date.toLocaleDateString('default', { month: 'short', day: 'numeric' });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const course = await createCourse(form);
      onCourseCreated?.(course);
      setShowForm(false);
      setForm({ name: '', code: '', university: 'RMIT', semester: '' });
    } catch { } finally { setSubmitting(false); }
  }

  const content = (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">My Classes</p>
        <button onClick={() => setShowForm(v => !v)} className="text-[#023e8a] hover:bg-[#023e8a]/10 px-3 py-2 md:px-2 md:py-1 min-h-[44px] md:min-h-0 rounded text-xs font-semibold flex items-center gap-1">
          <IconPlus /> Add
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-3 space-y-2 bg-gray-50 rounded-lg p-3">
          <input required placeholder="Course code e.g. COMP2123" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#023e8a]" />
          <input required placeholder="Course name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#023e8a]" />
          <input required placeholder="Semester e.g. 1" value={form.semester} onChange={e => setForm(f => ({ ...f, semester: e.target.value }))} className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#023e8a]" />
          <button type="submit" disabled={submitting} className="w-full text-xs bg-[#023e8a] text-white rounded py-1.5 font-semibold disabled:opacity-50">
            {submitting ? 'Creating...' : 'Create Course'}
          </button>
        </form>
      )}

      <div className="space-y-1.5">
        {courses.length === 0 && <p className="text-xs text-gray-400 px-2 py-4 text-center">No courses yet. Add one above.</p>}
        {courses.map((c, idx) => {
          const color = COURSE_COLORS[idx % COURSE_COLORS.length];
          const next = nextEventByCourse[c.id];
          return (
            <button
              key={c.id}
              onClick={() => { onSelectCourse?.(c.id); close(); }}
              className={`w-full flex items-stretch rounded-lg overflow-hidden text-left transition-colors hover:bg-gray-50 ${
                selectedCourseId === c.id ? 'bg-gray-50 ring-1 ring-[#023e8a]/20' : ''
              }`}
            >
              <span className="w-1 flex-shrink-0" style={{ background: color }} />
              <div className="flex-1 py-2 pl-3 pr-2 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{c.code}</p>
                <p className="text-xs text-gray-500 truncate">{c.name}</p>
                {next ? (
                  <p className="text-[11px] mt-1 inline-flex items-center gap-1 font-medium" style={{ color: next.color }}>
                    <span className="w-1 h-1 rounded-full" style={{ background: next.color }} />
                    {next.title} — {formatDueLabel(next.date)}
                  </p>
                ) : (
                  <p className="text-xs text-gray-400 truncate">Semester {c.semester}</p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <button className="mt-4 w-full flex items-center justify-between px-2 py-2 text-xs font-semibold tracking-widest text-gray-400 uppercase hover:text-gray-600">
        <span>Semester 1 · 2025</span>
        <IconChevronDown />
      </button>

      <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
        <Link to="/calendar" onClick={close} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm cursor-pointer">
          <IconCalendar /> Calendar
        </Link>
        <Link to="/settings" onClick={close} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm cursor-pointer">
          <IconSettings /> Settings
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar — md and up */}
      <aside className="hidden md:block w-72 flex-shrink-0 border-r border-gray-100 bg-white">
        {content}
      </aside>

      {/* Mobile drawer — below md. Backdrop + slide-in panel. */}
      <div className={`md:hidden fixed inset-0 z-40 ${isOpen ? '' : 'pointer-events-none'}`} aria-hidden={!isOpen}>
        {/* Backdrop */}
        <div
          onClick={close}
          className={`absolute inset-0 bg-gray-900/40 transition-opacity duration-150 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        />
        {/* Panel */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Sidebar navigation"
          className={`absolute top-0 left-0 h-full w-72 max-w-[85%] bg-white border-r border-gray-100 rounded-r-2xl shadow-xl overflow-y-auto transition-transform duration-200 ease-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          {content}
        </aside>
      </div>
    </>
  );
}
