import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconBolt({ className = 'w-5 h-5' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>;
}
function IconDocument({ className = 'w-5 h-5' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>;
}
function IconChat({ className = 'w-5 h-5' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>;
}
function IconQuiz({ className = 'w-5 h-5' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>;
}
function IconChart({ className = 'w-5 h-5' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>;
}
function IconGraduate({ className = 'w-5 h-5' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" /></svg>;
}
function IconUsers({ className = 'w-5 h-5' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" /></svg>;
}
function IconCheck({ className = 'w-4 h-4' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" /></svg>;
}

// ─── Nav data ─────────────────────────────────────────────────────────────────

const iconColor = 'text-white bg-[#023e8a]';

const PRODUCT_ITEMS = [
  { icon: <IconDocument className="w-5 h-5" />, color: iconColor, label: 'AI Assignment Marker', desc: 'AI feedback on written work'    },
  { icon: <IconQuiz     className="w-5 h-5" />, color: iconColor, label: 'Live Quiz Mode',        desc: 'Real-time competitive quizzes' },
  { icon: <IconChat     className="w-5 h-5" />, color: iconColor, label: '24/7 AI Tutor',         desc: 'Ask anything, anytime'         },
  { icon: <IconChart    className="w-5 h-5" />, color: iconColor, label: 'Smart Study Planner',   desc: 'Plan your study schedule'      },
];

const RESOURCES_ITEMS = [
  { icon: <IconGraduate className="w-5 h-5" />, color: iconColor, label: 'About Us',        desc: 'Our story and mission'  },
  { icon: <IconUsers    className="w-5 h-5" />, color: iconColor, label: 'Contact Us',       desc: 'Get in touch with us'   },
  { icon: <IconCheck    className="w-5 h-5" />, color: iconColor, label: 'Terms of Service', desc: 'Our terms and policies' },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`w-4 h-4 ml-1 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

function DropdownItem({ icon, color, label, desc }: { icon: React.ReactNode; color: string; label: string; desc: string }) {
  return (
    <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-50 transition-all duration-150 group">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${color} group-hover:scale-110 transition-transform duration-150`}>
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900 group-hover:text-[#023e8a] transition-colors duration-150">{label}</p>
        <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
      </div>
    </a>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────

// activePage: pass 'pricing' when on the pricing page to highlight that nav link
export default function Navbar({ activePage }: { activePage?: string }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen,    setMobileOpen]    = useState(false);
  const [productOpen,   setProductOpen]   = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/auth');
  }

  const productRef   = useRef<HTMLDivElement>(null);
  const resourcesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (productRef.current   && !productRef.current.contains(e.target as Node))   setProductOpen(false);
      if (resourcesRef.current && !resourcesRef.current.contains(e.target as Node)) setResourcesOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const navLinkClass = 'flex items-center text-base text-gray-600 hover:text-gray-900 transition-colors duration-150 select-none cursor-pointer';
  const pricingClass = activePage === 'pricing'
    ? `${navLinkClass} px-3 py-2 rounded-lg text-[#023e8a] font-semibold`
    : `${navLinkClass} px-3 py-2 rounded-lg hover:bg-gray-50`;
  const pricingMobileClass = activePage === 'pricing'
    ? 'block px-2 py-2 text-sm font-semibold text-[#023e8a]'
    : 'block px-2 py-2 text-sm text-gray-700 hover:text-blue-600 transition-colors';

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
          <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}>
            <IconBolt className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-gray-900 text-xl tracking-tight">UniPulse</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1">

          {/* Product dropdown */}
          <div ref={productRef} className="relative">
            <button
              onClick={() => { setProductOpen(v => !v); setResourcesOpen(false); }}
              className={`${navLinkClass} px-3 py-2 rounded-lg hover:bg-gray-50`}
            >
              Product <Chevron open={productOpen} />
            </button>
            {productOpen && (
              <div className="dropdown-menu absolute left-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-xl border border-gray-100 p-2">
                {PRODUCT_ITEMS.map(item => <DropdownItem key={item.label} {...item} />)}
              </div>
            )}
          </div>

          {/* Resources dropdown */}
          <div ref={resourcesRef} className="relative">
            <button
              onClick={() => { setResourcesOpen(v => !v); setProductOpen(false); }}
              className={`${navLinkClass} px-3 py-2 rounded-lg hover:bg-gray-50`}
            >
              Resources <Chevron open={resourcesOpen} />
            </button>
            {resourcesOpen && (
              <div className="dropdown-menu absolute left-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 p-2">
                {RESOURCES_ITEMS.map(item => <DropdownItem key={item.label} {...item} />)}
              </div>
            )}
          </div>

          {/* Pricing */}
          <Link to="/pricing" className={pricingClass}>
            Pricing
          </Link>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link to="/dashboard" className="text-base text-gray-600 hover:text-gray-900 font-medium transition-colors duration-150 hidden md:block">
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="bg-[#023e8a] hover:bg-[#03045E] active:scale-[0.97] text-white text-base font-medium px-4 py-2 rounded-lg transition-all duration-150 shadow-sm hover:shadow-md hidden md:block"
              >
                Log out
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn-pulse bg-[#023e8a] hover:bg-[#03045E] active:scale-[0.97] text-white text-base font-medium px-4 py-2 rounded-lg transition-all duration-150 shadow-sm hover:shadow-md hidden md:block">
              Get Started
            </Link>
          )}
          <button
            className="md:hidden p-1 text-gray-600 hover:text-gray-900 transition-colors"
            onClick={() => setMobileOpen(v => !v)}
            aria-label="Toggle menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {mobileOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-1">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-2 pb-1">Product</p>
          {PRODUCT_ITEMS.map(item => (
            <a key={item.label} href="#" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 transition-colors group" onClick={() => setMobileOpen(false)}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${item.color}`}>{item.icon}</div>
              <span className="text-sm text-gray-700 group-hover:text-[#023e8a] transition-colors">{item.label}</span>
            </a>
          ))}
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-2 pt-3 pb-1">Resources</p>
          {RESOURCES_ITEMS.map(item => (
            <a key={item.label} href="#" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 transition-colors group" onClick={() => setMobileOpen(false)}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${item.color}`}>{item.icon}</div>
              <span className="text-sm text-gray-700 group-hover:text-[#023e8a] transition-colors">{item.label}</span>
            </a>
          ))}
          <div className="pt-3 border-t border-gray-100 space-y-1">
            <Link to="/pricing" className={pricingMobileClass} onClick={() => setMobileOpen(false)}>Pricing</Link>
            {user ? (
              <>
                <Link to="/dashboard" className="block px-2 py-2 text-sm text-gray-700 hover:text-[#023e8a] transition-colors" onClick={() => setMobileOpen(false)}>Dashboard</Link>
                <button onClick={() => { setMobileOpen(false); handleLogout(); }} className="block w-full text-left px-2 py-2 text-sm text-gray-700 hover:text-[#023e8a] transition-colors">Log out</button>
              </>
            ) : (
              <Link to="/auth" className="block px-2 py-2 text-sm font-semibold text-[#023e8a]" onClick={() => setMobileOpen(false)}>Get Started</Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
