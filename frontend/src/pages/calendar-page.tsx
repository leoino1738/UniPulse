import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AppTopBar from '../components/AppTopBar';
import { useCourses, useCalendarEvents } from '../hooks/useCourses';
import { createCalendarEvent, deleteCalendarEvent, listCalendarEvents } from '../services/course-service';
import type { Course } from '../services/course-service';

const EVENT_TYPE_COLORS: Record<string, string> = {
  assignment: '#023e8a',
  quiz:       '#0099B8',
  lecture:    '#7C3AED',
  study:      '#059669',
  other:      '#D97706',
};

const EVENT_TYPE_LABELS: Record<string, string> = {
  assignment: 'Assignment',
  quiz:       'Quiz',
  lecture:    'Lecture',
  study:      'Study block',
  other:      'Other',
};

const COURSE_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#0891B2'];

function IconPlus()         { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconCalendar()     { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconSettings()     { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function IconChevronLeft()  { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>; }
function IconChevronRight() { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>; }
function IconX()            { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>; }

function Sidebar({
  courses,
  events,
}: {
  courses: Course[];
  events: ReturnType<typeof useCalendarEvents>['events'];
}) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  // Find next upcoming event per course
  const nextEventByCourse = useMemo(() => {
    const map: Record<number, { title: string; date: Date; color: string }> = {};
    events.forEach(ev => {
      const d = new Date(ev.date);
      if (!ev.course_id || d < now) return;
      if (!map[ev.course_id] || d < map[ev.course_id].date) {
        map[ev.course_id] = {
          title: ev.title,
          date: d,
          color: EVENT_TYPE_COLORS[ev.event_type] ?? '#6B7280',
        };
      }
    });
    return map;
  }, [events]);

  function formatDueLabel(date: Date): string {
    const diff = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    if (diff <= 6) return days[date.getDay()];
    return date.toLocaleDateString('default', { month: 'short', day: 'numeric' });
  }

  return (
    <aside className="w-72 flex-shrink-0 border-r border-gray-100 bg-white">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">My Classes</p>
        </div>
        <div className="space-y-1.5">
          {courses.map((c, idx) => {
            const color = COURSE_COLORS[idx % COURSE_COLORS.length];
            const next = nextEventByCourse[c.id];
            return (
              <button key={c.id} className="w-full flex items-stretch rounded-lg overflow-hidden hover:bg-gray-50 text-left transition-colors">
                <span className="w-1 flex-shrink-0" style={{ background: color }} />
                <div className="flex-1 py-2 pl-3 pr-2 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900 truncate">{c.code}</p>
                  </div>
                  <p className="text-xs text-gray-500 truncate">{c.name}</p>
                  {next && (
                    <p className="text-[11px] mt-1 inline-flex items-center gap-1 font-medium" style={{ color: next.color }}>
                      <span className="w-1 h-1 rounded-full" style={{ background: next.color }} />
                      {next.title} — {formatDueLabel(next.date)}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
          <Link to="/calendar" className="flex items-center gap-3 px-2 py-2 rounded-lg bg-[#023e8a]/10 text-[#023e8a] text-sm font-semibold cursor-pointer">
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

function AddEventModal({
  courses,
  onClose,
  onSaved,
}: {
  courses: Course[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    title: '', event_type: 'assignment', date: '', end_date: '',
    all_day: false, course_id: '', notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await createCalendarEvent({
        title: form.title,
        event_type: form.event_type,
        date: new Date(form.date).toISOString(),
        end_date: form.end_date ? new Date(form.end_date).toISOString() : undefined,
        all_day: form.all_day,
        course_id: form.course_id ? parseInt(form.course_id) : undefined,
        notes: form.notes || undefined,
      });
      onSaved();
      onClose();
    } catch {
      setError('Failed to create event. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900">Add event</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><IconX /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Title</label>
            <input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Assignment 2 due"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/30" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Type</label>
              <select value={form.event_type} onChange={e => setForm(f => ({ ...f, event_type: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/30">
                {Object.entries(EVENT_TYPE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Course</label>
              <select value={form.course_id} onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/30">
                <option value="">None</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Date and time</label>
              <input required type="datetime-local" value={form.date}
                onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/30" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">End time (optional)</label>
              <input type="datetime-local" value={form.end_date}
                onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/30" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Notes (optional)</label>
            <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              rows={2} placeholder="Any additional notes..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/30 resize-none" />
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 h-10 rounded-lg border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={submitting}
              className="flex-1 h-10 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold disabled:opacity-50">
              {submitting ? 'Saving...' : 'Save event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CalendarPage() {
  useAuth();
  const [showModal, setShowModal] = useState(false);
  const { courses } = useCourses();
  const { events, setEvents, isLoading } = useCalendarEvents();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const monthLabel = new Date(year, month, 1).toLocaleString('default', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();
  const todayDay = now.getFullYear() === year && now.getMonth() === month ? now.getDate() : -1;

  function prevMonth() { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); }
  function nextMonth() { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); }
  function goToday()   { setYear(now.getFullYear()); setMonth(now.getMonth()); }

  const eventsByDay = useMemo(() => {
    const map: Record<number, typeof events> = {};
    events.forEach(ev => {
      const d = new Date(ev.date);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        (map[day] = map[day] || []).push(ev);
      }
    });
    return map;
  }, [events, year, month]);

  const cells: ({ day: number } | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d });
  while (cells.length % 7 !== 0) cells.push(null);

  const upcoming = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return [...events]
      .filter(ev => new Date(ev.date) >= today)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 7);
  }, [events]);

  async function handleDelete(eventId: number) {
    await deleteCalendarEvent(eventId);
    setEvents(prev => prev.filter(e => e.id !== eventId));
  }

  const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Calendar" />

      {showModal && (
        <AddEventModal
          courses={courses}
          onClose={() => setShowModal(false)}
          onSaved={async () => {
            const updated = await listCalendarEvents();
            setEvents(updated);
          }}
        />
      )}

      <div className="flex">
        <Sidebar courses={courses} events={events} />

        <main className="flex-1 p-8 min-w-0 max-w-[1400px]">
          <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Calendar</h1>
              <p className="text-sm text-gray-500 mt-1">{monthLabel} · {events.length} events total</p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-xs font-semibold">
              <IconPlus /> Add event
            </button>
          </div>

          <div className="grid grid-cols-3 gap-5">
            <section className="col-span-2 rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <button onClick={prevMonth} className="w-8 h-8 rounded-lg border border-gray-200 hover:border-gray-300 flex items-center justify-center text-gray-600">
                    <IconChevronLeft />
                  </button>
                  <h2 className="text-base font-extrabold text-gray-900 mx-2">{monthLabel}</h2>
                  <button onClick={nextMonth} className="w-8 h-8 rounded-lg border border-gray-200 hover:border-gray-300 flex items-center justify-center text-gray-600">
                    <IconChevronRight />
                  </button>
                </div>
                <button onClick={goToday} className="text-xs font-semibold px-3 h-8 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a]">
                  Today
                </button>
              </div>

              <div className="grid grid-cols-7 mb-2">
                {weekdayLabels.map(d => (
                  <div key={d} className="text-[10px] font-bold tracking-widest text-gray-400 uppercase text-center py-1">{d}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {cells.map((c, i) => {
                  if (!c) return <div key={i} className="h-24 bg-gray-50/40 rounded-lg" />;
                  const isToday = c.day === todayDay;
                  const evs = eventsByDay[c.day] ?? [];
                  return (
                    <div key={i}
                      className={`h-24 rounded-lg border p-1.5 overflow-hidden flex flex-col cursor-pointer transition-colors ${
                        isToday ? 'border-[#023e8a] bg-[#023e8a]/5 ring-1 ring-[#023e8a]/20' : 'border-gray-100 hover:border-gray-200 bg-white'
                      }`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[11px] font-bold ${isToday ? 'w-5 h-5 rounded-full bg-[#023e8a] text-white flex items-center justify-center' : 'text-gray-700'}`}>
                          {c.day}
                        </span>
                        {evs.length > 2 && <span className="text-[9px] font-semibold text-gray-400">+{evs.length - 2}</span>}
                      </div>
                      <div className="space-y-0.5 flex-1 min-h-0">
                        {evs.slice(0, 2).map(ev => {
                          const color = EVENT_TYPE_COLORS[ev.event_type] ?? '#6B7280';
                          const time = new Date(ev.date).toLocaleTimeString('default', { hour: '2-digit', minute: '2-digit', hour12: false });
                          return (
                            <div key={ev.id}
                              className="text-[10px] font-semibold rounded px-1.5 py-0.5 truncate flex items-center gap-1"
                              style={{ background: color, color: '#fff' }}
                              title={ev.title}>
                              {!ev.all_day && <span className="opacity-70 font-bold flex-shrink-0">{time}</span>}
                              <span className="truncate">{ev.title}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-4 items-center text-[11px] text-gray-500">
                <span className="font-bold tracking-wider text-gray-400 uppercase text-[10px]">Event types</span>
                {Object.entries(EVENT_TYPE_LABELS).map(([t, l]) => (
                  <span key={t} className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm" style={{ background: EVENT_TYPE_COLORS[t] }} />
                    {l}
                  </span>
                ))}
              </div>
            </section>

            <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-gray-900">Upcoming</p>
              </div>
              {isLoading ? (
                <p className="text-xs text-gray-400 text-center py-4">Loading...</p>
              ) : upcoming.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">No upcoming events.</p>
              ) : (
                <div className="space-y-1">
                  {upcoming.map(ev => {
                    const color = EVENT_TYPE_COLORS[ev.event_type] ?? '#6B7280';
                    const d = new Date(ev.date);
                    const course = courses.find(c => c.id === ev.course_id);
                    const daysFromNow = Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                    return (
                      <div key={ev.id} className="flex items-center gap-3 py-2.5 border-b border-gray-100 last:border-b-0 group">
                        <div className="w-11 h-11 rounded-lg flex flex-col items-center justify-center flex-shrink-0"
                          style={{ background: color + '15' }}>
                          <span className="text-[9px] font-bold uppercase" style={{ color }}>
                            {d.toLocaleString('default', { month: 'short' }).toUpperCase()}
                          </span>
                          <span className="text-sm font-extrabold leading-none" style={{ color }}>{d.getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{ev.title}</p>
                          <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                            {course ? `${course.code} · ` : ''}{EVENT_TYPE_LABELS[ev.event_type] ?? ev.event_type}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold flex-shrink-0 px-2 py-0.5 rounded-full"
                            style={{ background: color + '15', color }}>
                            {daysFromNow <= 0 ? 'today' : `${daysFromNow}d`}
                          </span>
                          <button onClick={() => handleDelete(ev.id)}
                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all">
                            <IconX />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}