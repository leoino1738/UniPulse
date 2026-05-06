import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AppTopBar from '../components/AppTopBar';

// --- Static data ---

const CLASSES = [
  { code: 'COMP2123', name: 'Data Structures & Algorithms', color: '#023e8a', next: 'Tue 10:00', dueSoon: 'Assignment 2 — Fri' },
  { code: 'INFO1113', name: 'Object-Oriented Programming',  color: '#0099B8', next: 'Wed 14:00', dueSoon: 'Quiz 4 — Thu' },
  { code: 'ECON1001', name: 'Introductory Microeconomics', color: '#7C3AED', next: 'Mon 09:00', dueSoon: null },
  { code: 'STAT2011', name: 'Probability & Estimation',    color: '#D97706', next: 'Thu 11:00', dueSoon: 'Lab report — Sun' },
  { code: 'PHIL1012', name: 'Introductory Logic',          color: '#059669', next: 'Fri 13:00', dueSoon: null },
];

type EventType = 'assignment' | 'quiz';

type CalEvent = {
  id: string;
  date: number;
  start?: string;
  end?: string;
  title: string;
  cls?: string;
  type: EventType;
};

const MONTH_LABEL = 'April 2025';
const DAYS_IN_MONTH = 30;
const FIRST_WEEKDAY = 2;
const TODAY = 16;

const TYPE_COLOR: Record<EventType, string> = {
  assignment: '#023e8a',
  quiz: '#0099B8',
};

const EVENTS: CalEvent[] = [
  { id: 'q1', date: 17, start: '09:00', end: '09:30', title: 'INFO1113 Quiz 4',  cls: 'INFO1113', type: 'quiz' },
  { id: 'a1', date: 18, start: '23:59',               title: 'DSA Assignment 2', cls: 'COMP2123', type: 'assignment' },
  { id: 'q2', date: 24, start: '09:00', end: '09:30', title: 'STAT2011 Quiz 3',  cls: 'STAT2011', type: 'quiz' },
];

// --- Icons ---

function IconPlus()         { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconChevronDown()  { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconCalendar()     { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconSettings()     { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function IconChevronLeft()  { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>; }
function IconChevronRight() { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>; }

// --- Sidebar (Calendar active) ---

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
          <Link
            to="/calendar"
            className="flex items-center gap-3 px-2 py-2 rounded-lg bg-[#023e8a]/10 text-[#023e8a] text-sm font-semibold cursor-pointer"
          >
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

// --- Helpers ---

function eventChipStyle(ev: CalEvent): { bg: string; color: string } {
  return { bg: TYPE_COLOR[ev.type], color: '#fff' };
}

function eventTypeLabel(t: EventType): string {
  return ({ assignment: 'Assignment', quiz: 'Quiz' } as const)[t];
}

// --- Page ---

export default function CalendarPage() {
  useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');

  const eventsByDay: Record<number, CalEvent[]> = {};
  EVENTS.forEach(e => {
    (eventsByDay[e.date] = eventsByDay[e.date] || []).push(e);
  });
  Object.values(eventsByDay).forEach(list =>
    list.sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''))
  );

  const cells: ({ day: number } | null)[] = [];
  for (let i = 0; i < FIRST_WEEKDAY; i++) cells.push(null);
  for (let d = 1; d <= DAYS_IN_MONTH; d++) cells.push({ day: d });
  while (cells.length % 7 !== 0) cells.push(null);

  const upcoming = EVENTS
    .filter(e => e.date >= TODAY)
    .sort((a, b) => a.date - b.date || (a.start ?? '').localeCompare(b.start ?? ''))
    .slice(0, 7);

  const weekStudyHours = 7;
  const weekGoal = 10;
  const weekPct = Math.min(100, Math.round((weekStudyHours / weekGoal) * 100));
  const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Calendar" />

      <div className="flex">
        <Sidebar />

        <main className="flex-1 p-8 min-w-0 max-w-[1400px]">

          {/* Header */}
          <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Calendar</h1>
              <p className="text-sm text-gray-500 mt-1">
                {MONTH_LABEL} · 5 deadlines this month · 8 study blocks scheduled
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex bg-gray-100 border border-gray-200 rounded-xl p-1 gap-0.5">
                {(['month', 'week', 'day'] as const).map(v => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={`h-8 px-4 text-xs font-semibold rounded-lg capitalize transition-colors ${
                      view === v ? 'bg-white text-[#023e8a] shadow-sm' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <button className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-xs font-semibold">
                <IconPlus /> Add event
              </button>
            </div>
          </div>

          {/* Weekly hours tracker */}
          <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-4 mb-5 flex items-center gap-5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #03045E 0%, #023e8a 60%, #006AA3 100%)' }}
            >
              <IconCalendar />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <p className="text-sm font-semibold text-gray-900">This week's scheduled study</p>
                <p className="text-xs text-gray-500">
                  <span className="text-base font-extrabold text-[#023e8a]">{weekStudyHours.toFixed(1)}</span>
                  <span className="text-gray-400"> / {weekGoal} hrs goal</span>
                </p>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${weekPct}%`, background: 'linear-gradient(90deg, #023e8a, #006AA3)' }} />
              </div>
            </div>
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full flex-shrink-0 ${
              weekPct >= 100 ? 'bg-green-100 text-green-700' : weekPct >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
            }`}>
              {weekPct >= 100 ? 'On target' : weekPct >= 60 ? 'On pace' : 'Behind'}
            </span>
          </div>

          {/* Calendar + Upcoming */}
          <div className="grid grid-cols-3 gap-5">
            <section className="col-span-2 rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
              {/* Month nav */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <button className="w-8 h-8 rounded-lg border border-gray-200 hover:border-gray-300 flex items-center justify-center text-gray-600">
                    <IconChevronLeft />
                  </button>
                  <h2 className="text-base font-extrabold text-gray-900 mx-2">{MONTH_LABEL}</h2>
                  <button className="w-8 h-8 rounded-lg border border-gray-200 hover:border-gray-300 flex items-center justify-center text-gray-600">
                    <IconChevronRight />
                  </button>
                </div>
                <button className="text-xs font-semibold px-3 h-8 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a]">
                  Today
                </button>
              </div>

              {/* Weekday headers */}
              <div className="grid grid-cols-7 mb-2">
                {weekdayLabels.map(d => (
                  <div key={d} className="text-[10px] font-bold tracking-widest text-gray-400 uppercase text-center py-1">
                    {d}
                  </div>
                ))}
              </div>

              {/* Cells */}
              <div className="grid grid-cols-7 gap-1">
                {cells.map((c, i) => {
                  if (!c) return <div key={i} className="h-24 bg-gray-50/40 rounded-lg" />;
                  const isToday = c.day === TODAY;
                  const evs = eventsByDay[c.day] ?? [];
                  return (
                    <div
                      key={i}
                      className={`h-24 rounded-lg border p-1.5 overflow-hidden flex flex-col cursor-pointer transition-colors ${
                        isToday
                          ? 'border-[#023e8a] bg-[#023e8a]/5 ring-1 ring-[#023e8a]/20'
                          : 'border-gray-100 hover:border-gray-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-[11px] font-bold ${
                            isToday
                              ? 'w-5 h-5 rounded-full bg-[#023e8a] text-white flex items-center justify-center'
                              : 'text-gray-700'
                          }`}
                        >
                          {c.day}
                        </span>
                        {evs.length > 2 && (
                          <span className="text-[9px] font-semibold text-gray-400">+{evs.length - 2}</span>
                        )}
                      </div>
                      <div className="space-y-0.5 flex-1 min-h-0">
                        {evs.slice(0, 2).map(ev => {
                          const s = eventChipStyle(ev);
                          return (
                            <div
                              key={ev.id}
                              className="text-[10px] font-semibold rounded px-1.5 py-0.5 truncate flex items-center gap-1"
                              style={{ background: s.bg, color: s.color }}
                              title={`${ev.title}${ev.start ? ' · ' + ev.start : ''}`}
                            >
                              {ev.start && (
                                <span className="opacity-70 font-bold flex-shrink-0">{ev.start.replace(':00', '')}</span>
                              )}
                              <span className="truncate">{ev.title.replace(/^[A-Z0-9]+\s/, '')}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-4 items-center text-[11px] text-gray-500">
                <span className="font-bold tracking-wider text-gray-400 uppercase text-[10px]">Event types</span>
                {(['assignment', 'quiz'] as const).map(t => (
                  <span key={t} className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm" style={{ background: TYPE_COLOR[t] }} />
                    {eventTypeLabel(t)}
                  </span>
                ))}
              </div>
            </section>

            {/* Upcoming */}
            <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-gray-900">Upcoming</p>
                <a className="text-[11px] font-semibold text-[#023e8a] hover:underline cursor-pointer">View all →</a>
              </div>
              <div className="space-y-1">
                {upcoming.map(ev => {
                  const color = TYPE_COLOR[ev.type];
                  return (
                    <div
                      key={ev.id}
                      onClick={() => navigate(ev.cls ? `/classes/${ev.cls}` : '#')}
                      className="flex items-center gap-3 py-2.5 border-b border-gray-100 last:border-b-0 cursor-pointer hover:bg-gray-50/60 -mx-2 px-2 rounded-lg"
                    >
                      <div
                        className="w-11 h-11 rounded-lg flex flex-col items-center justify-center flex-shrink-0"
                        style={{ background: color + '15' }}
                      >
                        <span className="text-[9px] font-bold uppercase" style={{ color }}>APR</span>
                        <span className="text-sm font-extrabold leading-none" style={{ color }}>{ev.date}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{ev.title}</p>
                        <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                          {ev.cls ? `${ev.cls} · ` : ''}{ev.start ?? 'all day'}{ev.end ? `–${ev.end}` : ''} · {eventTypeLabel(ev.type)}
                        </p>
                      </div>
                      <span
                        className="text-[10px] font-bold flex-shrink-0 px-2 py-0.5 rounded-full"
                        style={{ background: color + '15', color }}
                      >
                        {ev.date - TODAY === 0 ? 'today' : `${ev.date - TODAY}d`}
                      </span>
                    </div>
                  );
                })}
              </div>

              <button className="mt-4 w-full inline-flex items-center justify-center gap-2 h-10 rounded-lg border border-dashed border-gray-300 text-xs font-semibold text-gray-600 hover:border-[#023e8a] hover:text-[#023e8a]">
                <IconPlus /> Add personal study block
              </button>
            </section>
          </div>

        </main>
      </div>
    </div>
  );
}
