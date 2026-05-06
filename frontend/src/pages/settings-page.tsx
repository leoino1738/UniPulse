import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AppTopBar from '../components/AppTopBar';

// --- Static data shared with Dashboard look-and-feel ---

const CLASSES = [
  { code: 'COMP2123', name: 'Data Structures & Algorithms', color: '#023e8a', next: 'Tue 10:00', dueSoon: 'Assignment 2 — Fri' },
  { code: 'INFO1113', name: 'Object-Oriented Programming',  color: '#0099B8', next: 'Wed 14:00', dueSoon: 'Quiz 4 — Thu' },
  { code: 'ECON1001', name: 'Introductory Microeconomics', color: '#7C3AED', next: 'Mon 09:00', dueSoon: null },
  { code: 'STAT2011', name: 'Probability & Estimation',    color: '#D97706', next: 'Thu 11:00', dueSoon: 'Lab report — Sun' },
  { code: 'PHIL1012', name: 'Introductory Logic',          color: '#059669', next: 'Fri 13:00', dueSoon: null },
];

// --- Icons ---

function IconPlus()        { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconChevronDown() { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconCalendar()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconSettings()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function IconUser()        { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 7.5a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.25a7.5 7.5 0 1115 0" /></svg>; }
function IconBell()        { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>; }
function IconTarget()      { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg>; }
function IconSparkle()     { return <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2zm7 11l.8 2.7L22 16l-2.2.3L19 19l-.8-2.7L16 16l2.2-.3L19 13zM5 14l.6 2 2 .6-2 .6L5 19l-.6-1.8-2-.6 2-.6L5 14z" /></svg>; }
function IconPalette()     { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 110-18 9 9 0 016 15.708A1.5 1.5 0 0117 21h-1.5a1.5 1.5 0 010-3h.75a.75.75 0 00.75-.75v-.75a3 3 0 00-3-3H10.5a3 3 0 00-3 3 3 3 0 01-3 3" /><circle cx="7.5" cy="10.5" r="1" fill="currentColor" /><circle cx="11" cy="7" r="1" fill="currentColor" /><circle cx="15" cy="8.5" r="1" fill="currentColor" /></svg>; }
function IconShield()      { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 5-4 8.5-9 9-5-.5-9-4-9-9V5l9-3 9 3v7z" /></svg>; }
function IconUpload()      { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>; }
function IconChat()        { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.76c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>; }
function IconClock()       { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" d="M12 7v5l3 2" /></svg>; }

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

        <button className="mt-4 w-full flex items-center justify-between px-2 py-2 text-xs font-semibold tracking-widest text-gray-400 uppercase hover:text-gray-600">
          <span>Semester 1 · 2025</span>
          <IconChevronDown />
        </button>

        <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
          <Link to="/calendar" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm cursor-pointer">
            <IconCalendar /> Calendar
          </Link>
          <Link
            to="/settings"
            className="flex items-center gap-3 px-2 py-2 rounded-lg bg-[#023e8a]/10 text-[#023e8a] text-sm font-semibold cursor-pointer"
          >
            <IconSettings /> Settings
          </Link>
        </div>
      </div>
    </aside>
  );
}

// --- Reusable components ---

function SectionCard({
  icon, title, subtitle, children,
}: { icon: React.ReactNode; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-6 mb-5">
      <div className="flex items-center gap-3 mb-5">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #03045E 0%, #023e8a 60%, #006AA3 100%)' }}
        >
          {icon}
        </div>
        <div>
          <h2 className="text-base font-bold text-gray-900 leading-tight">{title}</h2>
          <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${on ? 'bg-[#023e8a]' : 'bg-gray-300'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${on ? 'translate-x-5' : ''}`}
      />
    </button>
  );
}

function ToggleRow({
  icon, title, sub, value, onChange,
}: { icon: React.ReactNode; title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-4 py-4 border-t border-gray-100 first:border-t-0 first:pt-1">
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center text-white flex-shrink-0"
        style={{ background: 'linear-gradient(135deg, #03045E 0%, #023e8a 60%, #006AA3 100%)' }}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900">{title}</p>
        <p className="text-xs text-gray-500 mt-0.5">{sub}</p>
      </div>
      <Toggle on={value} onChange={onChange} />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] font-bold tracking-wider text-gray-500 uppercase mb-1.5">{label}</label>
      {children}
    </div>
  );
}

// --- Page ---

export default function SettingsPage() {
  const { user } = useAuth();
  const initial = (user?.name?.[0] ?? 'A').toUpperCase();
  const fullName = user?.name ?? 'Alit Tanaka';
  const email = user?.email ?? 'alit.tanaka@sydney.edu.au';

  const [displayName, setDisplayName] = useState(fullName);
  const [emailVal, setEmailVal] = useState(email);
  const [university, setUniversity] = useState('University of Sydney');
  const [studentId, setStudentId] = useState('510 442 778');

  const [notifTutor, setNotifTutor] = useState(true);
  const [notifWeekly, setNotifWeekly] = useState(true);

  const [hours, setHours] = useState(10);
  const [session, setSession] = useState<'25' | '45' | '60' | '90'>('45');
  const [autoGoals, setAutoGoals] = useState(true);
  const [quietFrom, setQuietFrom] = useState('22:00');
  const [quietTo, setQuietTo] = useState('07:30');

  const [style, setStyle] = useState<'concise' | 'detailed' | 'socratic'>('detailed');
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('light');

  const location = useLocation();
  const activeSection = location.hash.replace('#', '') || 'profile';

  const sliderPct = ((hours - 2) / (40 - 2)) * 100;

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Settings" />

      <div className="flex">
        <Sidebar />

        <main className="flex-1 p-8 min-w-0 max-w-[1180px]">

          <nav className="flex gap-2 overflow-x-auto pb-4 mb-2">
            {[
              ['profile', 'Profile'],
              ['notifications', 'Notifications'],
              ['study', 'Study preferences'],
              ['tutor', 'AI Tutor'],
              ['appearance', 'Appearance'],
              ['account', 'Delete profile'],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors flex-shrink-0 ${
                  activeSection === id
                    ? 'bg-[#023e8a] text-white border-[#023e8a]'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a]'
                }`}
              >
                {label}
              </a>
            ))}
          </nav>

          {/* Profile */}
          <div id="profile">
            <SectionCard icon={<IconUser />} title="Profile" subtitle="How you appear in UniPulse and to your study groups.">
              <div className="flex items-center gap-5 pb-5 border-b border-gray-100 mb-5">
                <div
                  className="w-22 h-22 rounded-full flex items-center justify-center text-white text-3xl font-extrabold flex-shrink-0 shadow-md"
                  style={{
                    width: 88, height: 88,
                    background: 'radial-gradient(circle at 32% 30%, #2a5cc8 0%, #143b96 45%, #0b2a72 100%)',
                  }}
                >
                  {initial}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base font-bold text-gray-900">{fullName}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{email} · {university}</p>
                  <span
                    className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                    style={{ background: '#023e8a15', color: '#023e8a' }}
                  >
                    🔥 5-day streak
                  </span>
                </div>
                <div className="flex gap-2">
                  <button className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 h-9 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a]">
                    <IconUpload /> Upload
                  </button>
                  <button className="text-xs font-semibold px-3 h-9 rounded-lg text-gray-500 hover:text-gray-800">
                    Remove
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Display name">
                  <input
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    className="w-full h-10 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/15"
                  />
                </Field>
                <Field label="Email">
                  <input
                    value={emailVal}
                    onChange={e => setEmailVal(e.target.value)}
                    className="w-full h-10 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/15"
                  />
                </Field>
                <Field label="University">
                  <select
                    value={university}
                    onChange={e => setUniversity(e.target.value)}
                    className="w-full h-10 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/15"
                  >
                    <option>University of Sydney</option>
                    <option>University of New South Wales</option>
                    <option>University of Melbourne</option>
                    <option>Monash University</option>
                  </select>
                </Field>
                <Field label="Student ID">
                  <input
                    value={studentId}
                    onChange={e => setStudentId(e.target.value)}
                    className="w-full h-10 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/15"
                  />
                </Field>
              </div>

              <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-100">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Password</p>
                  <p className="text-xs text-gray-500 mt-0.5">Last changed 3 months ago</p>
                </div>
                <button className="text-xs font-semibold px-4 h-9 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a]">
                  Change password
                </button>
              </div>
            </SectionCard>
          </div>

          {/* Notifications */}
          <div id="notifications">
            <SectionCard icon={<IconBell />} title="Notifications" subtitle="We'll only ping you when it matters. Customize what reaches your inbox and devices.">
              <ToggleRow
                icon={<IconChat />}
                title="AI Tutor responses"
                sub="Get notified when long-running answers finish processing"
                value={notifTutor}
                onChange={setNotifTutor}
              />
              <ToggleRow
                icon={<IconClock />}
                title="Weekly goal summary"
                sub="Sunday 6pm recap of completed goals, hours and streak"
                value={notifWeekly}
                onChange={setNotifWeekly}
              />
            </SectionCard>
          </div>

          {/* Study Preferences */}
          <div id="study">
            <SectionCard icon={<IconTarget />} title="Study preferences" subtitle="UniPulse uses these to plan your week and pace your AI tutor.">
              <Field label="Weekly study hour goal">
                <div className="flex items-center gap-5 bg-gray-50 border border-gray-100 rounded-xl px-4 py-4">
                  <div className="text-3xl font-extrabold text-[#023e8a] min-w-[96px]">
                    {hours}
                    <span className="text-xs font-semibold text-gray-500 ml-1">hrs / wk</span>
                  </div>
                  <div className="flex-1">
                    <input
                      type="range"
                      min={2} max={40} step={1}
                      value={hours}
                      onChange={e => setHours(+e.target.value)}
                      className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                      style={{
                        background: `linear-gradient(to right, #023e8a 0%, #023e8a ${sliderPct}%, #d6dae7 ${sliderPct}%, #d6dae7 100%)`,
                      }}
                    />
                    <div className="flex justify-between text-[10px] text-gray-400 mt-2">
                      <span>2 hrs</span><span>10</span><span>20</span><span>30</span><span>40 hrs</span>
                    </div>
                  </div>
                </div>
              </Field>

              <div className="flex items-center justify-between py-4 mt-2 border-t border-gray-100">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Preferred session length</p>
                  <p className="text-xs text-gray-500 mt-0.5">Used when generating focused study blocks</p>
                </div>
                <div className="inline-flex bg-gray-100 border border-gray-200 rounded-xl p-1 gap-0.5">
                  {(['25', '45', '60', '90'] as const).map(s => (
                    <button
                      key={s}
                      onClick={() => setSession(s)}
                      className={`h-8 px-4 text-xs font-semibold rounded-lg transition-colors ${
                        session === s ? 'bg-white text-[#023e8a] shadow-sm' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {s} min
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between py-4 border-t border-gray-100">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Auto-generate weekly goals</p>
                  <p className="text-xs text-gray-500 mt-0.5">Build your goal list from upcoming deadlines every Sunday</p>
                </div>
                <Toggle on={autoGoals} onChange={setAutoGoals} />
              </div>

              <div className="flex items-center justify-between py-4 border-t border-gray-100">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Quiet hours</p>
                  <p className="text-xs text-gray-500 mt-0.5">No notifications during these hours</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    value={quietFrom}
                    onChange={e => setQuietFrom(e.target.value)}
                    className="w-24 h-9 border border-gray-200 rounded-lg px-3 text-sm text-center focus:outline-none focus:border-[#023e8a]"
                  />
                  <span className="text-xs text-gray-400">to</span>
                  <input
                    value={quietTo}
                    onChange={e => setQuietTo(e.target.value)}
                    className="w-24 h-9 border border-gray-200 rounded-lg px-3 text-sm text-center focus:outline-none focus:border-[#023e8a]"
                  />
                </div>
              </div>
            </SectionCard>
          </div>

          {/* AI Tutor */}
          <div id="tutor">
            <SectionCard icon={<IconSparkle />} title="AI Tutor" subtitle="Customize how your 24/7 tutor explains things.">
              <Field label="Response style">
                <div className="grid grid-cols-3 gap-3">
                  {([
                    ['concise', 'Concise', 'Short, direct answers. Good for revision and quick check-ins.'],
                    ['detailed', 'Detailed', 'Step-by-step explanations with worked examples and references.'],
                    ['socratic', 'Socratic', 'Answers with guiding questions so you arrive at the answer yourself.'],
                  ] as const).map(([id, name, desc]) => {
                    const on = style === id;
                    return (
                      <button
                        key={id}
                        onClick={() => setStyle(id)}
                        className={`text-left p-4 rounded-xl border transition-all ${
                          on
                            ? 'border-[#023e8a] bg-[#023e8a]/5 ring-2 ring-[#023e8a]/15'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-sm text-gray-900 mb-1">
                          <span className={`w-2 h-2 rounded-full ${on ? 'bg-[#023e8a] ring-2 ring-[#023e8a]/30' : 'bg-gray-300'}`} />
                          {name}
                        </div>
                        <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
                      </button>
                    );
                  })}
                </div>
              </Field>
            </SectionCard>
          </div>

          {/* Appearance */}
          <div id="appearance">
            <SectionCard icon={<IconPalette />} title="Appearance" subtitle="Theme and accent. The whole UniPulse palette adapts.">
              <Field label="Theme">
                <div className="grid grid-cols-3 gap-3">
                  {(['light', 'dark', 'system'] as const).map(t => {
                    const on = theme === t;
                    const bg =
                      t === 'light'  ? '#ffffff' :
                      t === 'dark'   ? '#0c1426' :
                                       'linear-gradient(90deg, #ffffff 50%, #0c1426 50%)';
                    const inner =
                      t === 'light'  ? '#eaf0fb' :
                      t === 'dark'   ? '#1a2547' :
                                       'linear-gradient(90deg, #eaf0fb 50%, #1a2547 50%)';
                    return (
                      <button
                        key={t}
                        onClick={() => setTheme(t)}
                        className={`p-3 rounded-xl border transition-all ${
                          on ? 'border-[#023e8a] ring-2 ring-[#023e8a]/15' : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div
                          className="h-24 rounded-lg border border-gray-100 mb-2 relative overflow-hidden"
                          style={{ background: bg }}
                        >
                          <span className="absolute top-2.5 left-2.5 w-9 h-1.5 rounded-full bg-[#023e8a]" />
                          <span
                            className="absolute top-6 left-2.5 right-2.5 h-9 rounded"
                            style={{ background: inner }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs font-semibold capitalize text-gray-900">
                          {t}
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center ${
                              on ? 'bg-[#023e8a]' : 'border-2 border-gray-300'
                            }`}
                          >
                            {on && (
                              <svg className="w-2.5 h-2.5" viewBox="0 0 20 20" fill="white">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Field>
            </SectionCard>
          </div>

          {/* Delete Profile */}
          <div id="account">
            <SectionCard icon={<IconShield />} title="Delete profile" subtitle="Permanently close your UniPulse account and remove all your data.">
              <div className="flex items-center gap-4 border border-red-100 bg-red-50/40 rounded-xl p-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-red-100 text-red-600 flex-shrink-0">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-red-800">Delete account</p>
                  <p className="text-xs text-red-700/70 mt-0.5">
                    Permanently removes your profile, classes, uploads and AI history. This cannot be undone.
                  </p>
                </div>
                <button className="text-xs font-semibold px-4 h-9 rounded-lg bg-red-600 hover:bg-red-700 text-white flex-shrink-0">
                  Delete account
                </button>
              </div>
            </SectionCard>
          </div>

          {/* Save changes */}
          <SectionCard
            icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
            title="Save changes"
            subtitle="Review your changes and save when you're ready."
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Changes won't take effect until you save.</p>
              <div className="flex gap-3">
                <button className="text-sm font-semibold px-5 h-10 rounded-lg border border-gray-200 text-gray-600 hover:border-gray-400 hover:text-gray-900 transition-colors">
                  Discard
                </button>
                <button className="text-sm font-semibold px-5 h-10 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white transition-colors">
                  Save changes
                </button>
              </div>
            </div>
          </SectionCard>

        </main>
      </div>
    </div>
  );
}
