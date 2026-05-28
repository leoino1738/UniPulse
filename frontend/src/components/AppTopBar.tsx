import { useRef, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSidebarDrawer } from '../contexts/SidebarDrawerContext';

interface Props {
  activePage?: 'Dashboard' | 'Classes' | 'Library' | 'AI Tutor' | 'Profile' | 'Calendar' | 'Mark' | 'Quiz' | 'Practice' | 'Notes' | 'Exam';
}

const TABS: { label: string; route: string }[] = [
  { label: 'Dashboard', route: '/dashboard' },
  { label: 'Classes',   route: '/classes' },
  { label: 'Library',   route: '/library' },
  { label: 'AI Tutor',  route: '/ai-tutor' },
  { label: 'Notes',     route: '/notes' },
  { label: 'Mark',      route: '/mark-assignments' },
  { label: 'Quiz',      route: '/quizzes' },
  { label: 'Practice',  route: '/practice' },
  { label: 'Exam',      route: '/exam-practice' },
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');
}

function IconUser() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 7.5a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.25a7.5 7.5 0 1115 0" />
    </svg>
  );
}

function IconFiles() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
    </svg>
  );
}

function IconSignOut() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
    </svg>
  );
}

export default function AppTopBar({ activePage = 'Dashboard' }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { toggle: toggleSidebar, hasSidebar, registerOverlay, closeOthers } = useSidebarDrawer();
  const initials = user ? getInitials(user.name) : '?';

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [isMenuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Overlay coordinator registration (Round 6, Step 15b): mutual exclusion
  // across all overlays. Each registration only closes its own state.
  useEffect(() => registerOverlay('topbar-menu', () => setMenuOpen(false)), [registerOverlay]);
  useEffect(() => registerOverlay('topbar-avatar', () => setIsOpen(false)), [registerOverlay]);

  async function handleSignOut() {
    setIsOpen(false);
    await logout();
    navigate('/auth');
  }

  return (
    <div className="sticky top-0 z-30 bg-white border-b border-gray-100" style={{ height: 64 }}>
      <div className="h-full px-4 md:px-6 flex items-center justify-between">
        {/* Left: hamburger (mobile) + logo + tabs */}
        <div className="flex items-center gap-2 md:gap-8">
          {hasSidebar && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="md:hidden min-h-[44px] min-w-[44px] rounded-lg text-gray-600 hover:bg-gray-50 flex items-center justify-center"
              aria-label="Open sidebar"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}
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

          {/* Menu dropdown (mobile/tablet replacement for inline tabs) */}
          <div className="relative lg:hidden" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen(prev => {
                if (!prev) closeOthers('topbar-menu');
                return !prev;
              })}
              className="min-h-[44px] min-w-[44px] px-3 rounded-lg text-gray-600 hover:bg-gray-50 inline-flex items-center gap-1 text-sm font-semibold"
              aria-label="Open page menu"
              aria-expanded={isMenuOpen}
              aria-haspopup="menu"
            >
              Menu
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <div
              className={`absolute top-12 left-0 w-60 bg-white rounded-2xl border border-gray-100 shadow-sm z-50 overflow-hidden transition-all duration-150 ease-out origin-top-left ${
                isMenuOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
              }`}
            >
              <div className="py-1">
                {TABS.map(tab => (
                  <Link
                    key={tab.label}
                    to={tab.route}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center px-4 py-2.5 text-sm transition-colors ${
                      tab.label === activePage
                        ? 'text-[#023e8a] font-semibold bg-[#023e8a]/5'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {tab.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-1 text-sm">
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

          {/* Avatar + dropdown */}
          {user && (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsOpen(prev => {
                  if (!prev) closeOthers('topbar-avatar');
                  return !prev;
                })}
                className="w-9 h-9 rounded-full text-white text-xs font-semibold flex items-center justify-center flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-[#023e8a]/40 focus:ring-offset-2"
                style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}
                aria-label="Open profile menu"
                aria-expanded={isOpen}
              >
                {initials}
              </button>

              {/* Dropdown */}
              <div
                className={`absolute top-12 right-0 w-60 bg-white rounded-2xl border border-gray-100 shadow-sm z-50 overflow-hidden transition-all duration-150 ease-out origin-top-right ${
                  isOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
                }`}
              >
                {/* Header */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">{user.name}</p>
                    <p className="text-xs text-gray-500 truncate">{user.email}</p>
                  </div>
                </div>

                {/* Menu items */}
                <div className="py-1">
                  <Link
                    to="/profile"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <span className="text-gray-400"><IconUser /></span>
                    Your Profile
                  </Link>
                  <Link
                    to="/library"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <span className="text-gray-400"><IconFiles /></span>
                    My Files
                  </Link>
                </div>

                <div className="border-t border-gray-100 py-1">
                  <button
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <IconSignOut />
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
