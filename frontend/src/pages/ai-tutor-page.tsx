import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AppTopBar from '../components/AppTopBar';
import { useCourses } from '../hooks/useCourses';

// ─── Constants ────────────────────────────────────────────────────────────────

const CLASS_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#64748b'];

const CHATS = [
  { title: 'Big-O explained with phonebooks', when: '2h ago' },
  { title: 'Dijkstra — why priority queue?',  when: 'yesterday' },
  { title: 'Marginal rate of substitution',   when: 'Mon' },
  { title: 'Bayes rule worked example',       when: 'last week' },
];

const TUTOR_STYLES = [
  { key: 'helpful',  label: 'Helpful Tutor',     desc: 'Thorough explanations that guide your learning', color: '#006AA3', icon: <IconSettings /> },
  { key: 'direct',   label: 'Straight To Point',  desc: 'Direct answers without extra explanation',       color: '#059669', icon: <IconBolt /> },
  { key: 'genz',     label: 'Gen Z Vibe',          desc: 'Fun, relatable, with modern references',         color: '#F59E0B', icon: <IconSparkle /> },
  { key: 'socratic', label: 'Socratic Method',     desc: 'Uses questions to guide your discovery',         color: '#7C3AED', icon: <IconChat /> },
];

const SUGGESTED_PROMPTS = [
  { icon: <IconSparkle />, title: 'Key concepts',      prompt: 'Can you explain the key concepts in Week 9 — Graph Algorithms?',     color: '#006AA3' },
  { icon: <IconQuiz />,    title: 'Practice problems', prompt: "Give me 3 practice problems on Dijkstra's algorithm",                  color: '#7C3AED' },
  { icon: <IconDoc />,     title: 'Assignment prep',   prompt: 'Walk me through what Assignment 2 is asking for',                     color: '#D97706' },
  { icon: <IconTarget />,  title: 'Weak topics',       prompt: 'Revisit recurrence relations — I only got 42% last time',             color: '#DC2626' },
];

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconSparkle() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2zm7 11l.8 2.7L22 16l-2.2.3L19 19l-.8-2.7L16 16l2.2-.3L19 13zM5 14l.6 2 2 .6-2 .6L5 19l-.6-1.8-2-.6 2-.6L5 14z" /></svg>; }
function IconBolt()    { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>; }
function IconChat()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>; }
function IconQuiz()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>; }
function IconDoc()     { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>; }
function IconTarget()  { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg>; }
function IconSearch()  { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="m20 20-3.5-3.5" /></svg>; }
function IconPlus()    { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconCheck()   { return <svg className="w-2.5 h-2.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" /></svg>; }
function IconBook()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" /></svg>; }
function IconChevronDown() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconChevronRight() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>; }
function IconSettings() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function IconMenu()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>; }
function IconSend()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>; }
function IconFile()    { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>; }

// ─── AI Tutor page ────────────────────────────────────────────────────────────

export default function AITutorPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const incomingPrompt = (location.state as { prompt?: string } | null)?.prompt ?? '';
  const [activeStyle, setActiveStyle] = useState('helpful');
  const [inputValue, setInputValue] = useState(incomingPrompt);
  const inputRef = useRef<HTMLInputElement>(null);
  const { courses, isLoading: coursesLoading } = useCourses();
  const [activeSubjectId, setActiveSubjectId] = useState<number | null>(null);

  useEffect(() => {
    if (courses.length > 0 && activeSubjectId === null) setActiveSubjectId(courses[0].id);
  }, [courses, activeSubjectId]);

  useEffect(() => {
    if (incomingPrompt) inputRef.current?.focus();
  }, [incomingPrompt]);

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="AI Tutor" />

      <div className="flex" style={{ height: 'calc(100vh - 64px)' }}>
        {/* ── Sidebar ─────────────────────────────────────────────── */}
        <aside className="w-72 flex-shrink-0 border-r border-gray-100 bg-white flex flex-col overflow-y-auto">
          {/* Subjects */}
          <div className="p-4 border-b border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-gray-500"><IconBook /></span>
                <p className="text-sm font-bold text-gray-900">Subjects</p>
                <span className="text-[11px] font-semibold text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full">{courses.length}</span>
              </div>
              <span className="text-gray-400"><IconChevronDown /></span>
            </div>
            <div className="space-y-1">
              {coursesLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-9 rounded-lg bg-gray-100 animate-pulse" />
                ))
              ) : courses.length === 0 ? (
                <p className="text-xs text-gray-400 px-2 py-3">No subjects yet</p>
              ) : (
                courses.map((c, i) => {
                  const color = CLASS_COLORS[i % CLASS_COLORS.length];
                  const isActive = activeSubjectId === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setActiveSubjectId(c.id)}
                      className={`w-full flex items-stretch rounded-lg overflow-hidden text-left transition-colors ${isActive ? 'bg-[#023e8a]/5' : 'hover:bg-gray-50'}`}
                    >
                      <span className="w-1 flex-shrink-0" style={{ background: color }} />
                      <div className="flex-1 py-1.5 pl-2.5 pr-2 min-w-0 flex items-center justify-between gap-2">
                        <p className={`text-sm truncate ${isActive ? 'font-semibold text-[#023e8a]' : 'text-gray-700'}`}>{c.name}</p>
                        {isActive && (
                          <span className="w-4 h-4 rounded-full bg-[#023e8a] text-white flex items-center justify-center flex-shrink-0">
                            <IconCheck />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
            <button className="mt-3 text-xs text-[#023e8a] hover:underline font-medium">Manage subjects</button>
          </div>

          {/* Chats */}
          <div className="p-4 flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-bold text-gray-900">Chats</p>
              <button className="text-[11px] font-semibold bg-[#023e8a]/10 text-[#023e8a] hover:bg-[#023e8a]/15 px-2 py-1 rounded-md flex items-center gap-1 transition-colors">
                <IconPlus /> New
              </button>
            </div>
            <div className="relative mb-3">
              <span className="absolute inset-y-0 left-2.5 flex items-center text-gray-400">
                <IconSearch />
              </span>
              <input
                readOnly
                placeholder="Search chats…"
                className="w-full bg-gray-50 border border-gray-100 rounded-lg pl-8 pr-3 py-2 text-xs text-gray-700 placeholder-gray-400 focus:outline-none"
              />
            </div>
            <div className="space-y-0.5">
              {CHATS.map((c, i) => (
                <button key={i} className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-gray-50 group">
                  <p className="text-xs font-medium text-gray-800 truncate group-hover:text-[#023e8a]">{c.title}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">{c.when}</p>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* ── Main ────────────────────────────────────────────────── */}
        <main className="flex-1 flex flex-col min-w-0">
          {/* Chat header */}
          <div className="flex items-center justify-between px-6 py-3 border-b border-gray-100 bg-white flex-shrink-0">
            <div className="flex items-center gap-3">
              <button className="w-8 h-8 rounded-lg hover:bg-gray-50 text-gray-500 flex items-center justify-center">
                <IconMenu />
              </button>
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}
              >
                <IconSparkle />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Data Structures &amp; Algorithms Tutor</p>
                <p className="text-[11px] text-gray-400">AI study assistant · grounded in your COMP2123 materials</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-gray-500 bg-gray-50 border border-gray-100 px-2.5 py-1 rounded-full flex items-center gap-1">
                <IconChat /> 15 / 15
              </span>
              <button
                onClick={() => navigate('/dashboard')}
                className="text-[11px] font-semibold text-gray-600 hover:text-gray-900 px-2.5 py-1 rounded-md hover:bg-gray-50 flex items-center gap-1 transition-colors"
              >
                ← Back
              </button>
            </div>
          </div>

          {/* Scroll area */}
          <div className="flex-1 overflow-auto px-8 py-8">
            <div className="max-w-2xl mx-auto">
              {/* Brand */}
              <div className="flex items-center justify-center gap-2 mb-5">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white shadow-sm flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}
                >
                  <IconBolt />
                </div>
                <span className="font-bold text-xl text-gray-900 tracking-tight">UniPulse</span>
              </div>

              <h1 className="text-2xl font-extrabold text-center text-gray-900 leading-tight mb-2">
                Welcome to your Data Structures<br />&amp; Algorithms AI Tutor
              </h1>
              <p className="text-center text-sm text-gray-500 mb-7">
                I can help you understand concepts, solve problems, and prepare for assignments or exams.
              </p>

              {/* Tutor style picker */}
              <p className="text-center text-sm font-semibold text-gray-700 mb-3">Choose your tutor style:</p>
              <div className="grid grid-cols-2 gap-3 mb-7">
                {TUTOR_STYLES.map(s => (
                  <button
                    key={s.key}
                    onClick={() => setActiveStyle(s.key)}
                    className={`rounded-xl p-4 text-left border-2 transition-all ${
                      activeStyle === s.key
                        ? 'border-[#023e8a] bg-[#023e8a]/[0.03] shadow-sm'
                        : 'border-gray-100 bg-white hover:border-gray-200 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex flex-col items-center text-center">
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white mb-2"
                        style={{ background: s.color }}
                      >
                        <span className="w-5 h-5">{s.icon}</span>
                      </div>
                      <p className="font-bold text-sm text-gray-900">{s.label}</p>
                      <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{s.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Suggested prompts */}
              <p className="text-center text-sm font-semibold text-gray-700 mb-3">Or start with…</p>
              <div className="space-y-2">
                {SUGGESTED_PROMPTS.map((p, i) => (
                  <button
                    key={i}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-white border border-gray-100 hover:border-[#023e8a]/40 hover:shadow-sm transition-all text-left"
                  >
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: p.color + '15', color: p.color }}
                    >
                      {p.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900">{p.title}</p>
                      <p className="text-xs text-gray-500 truncate">{p.prompt}</p>
                    </div>
                    <span className="text-gray-300 flex-shrink-0"><IconChevronRight /></span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Composer */}
          <div className="border-t border-gray-100 bg-white px-6 py-4 flex-shrink-0">
            <div className="max-w-2xl mx-auto">
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-2xl p-1.5 pl-2">
                <button className="w-8 h-8 rounded-lg text-gray-400 hover:bg-white hover:text-[#023e8a] flex items-center justify-center flex-shrink-0 transition-colors">
                  <IconPlus />
                </button>
                <button className="w-8 h-8 rounded-lg text-gray-400 hover:bg-white hover:text-[#023e8a] flex items-center justify-center flex-shrink-0 transition-colors">
                  <IconFile />
                </button>
                <input
                  ref={inputRef}
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  placeholder="Message your DSA tutor…"
                  className="flex-1 bg-transparent text-sm text-gray-900 placeholder-gray-400 px-2 py-2 focus:outline-none"
                />
                <button
                  className="w-9 h-9 rounded-xl text-white flex items-center justify-center flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}
                >
                  <IconSend />
                </button>
              </div>
              <p className="text-[10px] text-gray-400 text-center mt-2">
                Answers are grounded in your uploaded COMP2123 materials · may occasionally be wrong, verify with your slides.
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
