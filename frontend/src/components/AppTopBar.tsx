import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface Props {
  activePage?: 'Dashboard' | 'Classes' | 'Library' | 'AI Tutor' | 'Settings' | 'Calendar' | 'Mark' | 'Quiz' | 'Practice';
}

const TABS: { label: string; route: string }[] = [
  { label: 'Dashboard', route: '/dashboard' },
  { label: 'Classes',   route: '/classes' },
  { label: 'Library',   route: '/library' },
  { label: 'AI Tutor',  route: '/ai-tutor' },
  { label: 'Mark',      route: '/mark-assignments' },
  { label: 'Quiz',      route: '/quizzes' },
  { label: 'Practice',  route: '/practice' },
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');
}

export default function AppTopBar({ activePage = 'Dashboard' }: Props) {
  const { user } = useAuth();
  const initials = user ? getInitials(user.name) : '?';

  return (
    <div className="sticky top-0 z-30 bg-white border-b border-gray-100" style={{ height: 64 }}>
      <div className="h-full px-6 flex items-center justify-between">
        {/* Left: logo + tabs */}
        <div className="flex items-center gap-8">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center shadow-sm flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}
            >
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </div>
            <span className="font-bold text-gray-900 text-lg tracking-tight">UniPulse</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm">
            {TABS.map(tab => (
              <Link
                key={tab.label}
                to={tab.route}
                className={`px-3 py-2 rounded-lg transition-colors ${
                  tab.label === activePage
                    ? 'text-[#023e8a] font-semibold bg-[#023e8a]/5'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Right: search + bell + avatar */}
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 border border-gray-100 text-sm text-gray-400 w-72">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m20 20-3.5-3.5" />
            </svg>
            <span>Search materials, classes, notes…</span>
            <span className="ml-auto text-[10px] font-mono bg-white border border-gray-200 rounded px-1.5 py-0.5">⌘K</span>
          </div>

          <button className="relative w-9 h-9 rounded-lg hover:bg-gray-50 text-gray-600 flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
            </svg>
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
          </button>

          <div
            className="w-9 h-9 rounded-full text-white text-xs font-semibold flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}
          >
            {initials}
          </div>
        </div>
      </div>
    </div>
  );
}
