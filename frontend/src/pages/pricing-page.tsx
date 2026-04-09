import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';

// ─── Viewport hook ────────────────────────────────────────────────────────────

function useInView(threshold = 0.08) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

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
function IconX({ className = 'w-4 h-4' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;
}

// ─── Navbar data ──────────────────────────────────────────────────────────────

const iconColor = 'text-white bg-[#023e8a]';

const PRODUCT_ITEMS = [
  { icon: <IconDocument className="w-5 h-5" />, color: iconColor, label: 'AI Assignment Marker', desc: 'AI feedback on written work'    },
  { icon: <IconQuiz     className="w-5 h-5" />, color: iconColor, label: 'Live Quiz Mode',        desc: 'Real-time competitive quizzes' },
  { icon: <IconChat     className="w-5 h-5" />, color: iconColor, label: '24/7 AI Tutor',         desc: 'Ask anything, anytime'         },
  { icon: <IconChart    className="w-5 h-5" />, color: iconColor, label: 'Smart Study Planner',   desc: 'Plan your study schedule'      },
];

const RESOURCES_ITEMS = [
  { icon: <IconGraduate className="w-5 h-5" />, color: iconColor, label: 'About Us',         desc: 'Our story and mission'  },
  { icon: <IconUsers    className="w-5 h-5" />, color: iconColor, label: 'Contact Us',        desc: 'Get in touch with us'   },
  { icon: <IconCheck    className="w-5 h-5" />, color: iconColor, label: 'Terms of Service',  desc: 'Our terms and policies' },
];

// ─── Navbar components ────────────────────────────────────────────────────────

function Chevron({ open }: { open: boolean }) {
  return (
    <svg className={`w-4 h-4 ml-1 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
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

function Navbar() {
  const [mobileOpen,    setMobileOpen]    = useState(false);
  const [productOpen,   setProductOpen]   = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);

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
            <button onClick={() => { setProductOpen(v => !v); setResourcesOpen(false); }} className={`${navLinkClass} px-3 py-2 rounded-lg hover:bg-gray-50`}>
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
            <button onClick={() => { setResourcesOpen(v => !v); setProductOpen(false); }} className={`${navLinkClass} px-3 py-2 rounded-lg hover:bg-gray-50`}>
              Resources <Chevron open={resourcesOpen} />
            </button>
            {resourcesOpen && (
              <div className="dropdown-menu absolute left-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 p-2">
                {RESOURCES_ITEMS.map(item => <DropdownItem key={item.label} {...item} />)}
              </div>
            )}
          </div>

          {/* Pricing — active highlight since we're on this page */}
          <Link to="/pricing" className={`${navLinkClass} px-3 py-2 rounded-lg text-[#023e8a] font-semibold`}>
            Pricing
          </Link>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <Link to="/auth" className="btn-pulse bg-[#023e8a] hover:bg-[#03045E] active:scale-[0.97] text-white text-base font-medium px-4 py-2 rounded-lg transition-all duration-150 shadow-sm hover:shadow-md">
            Get Started
          </Link>
          <button className="md:hidden p-1 text-gray-600 hover:text-gray-900 transition-colors" onClick={() => setMobileOpen(v => !v)} aria-label="Toggle menu">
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
          <div className="pt-3 border-t border-gray-100">
            <Link to="/pricing" className="block px-2 py-2 text-sm font-semibold text-[#023e8a]" onClick={() => setMobileOpen(false)}>Pricing</Link>
          </div>
        </div>
      )}
    </nav>
  );
}

// ─── Pricing data ─────────────────────────────────────────────────────────────

const PLANS = [
  {
    name: 'Free',
    badge: null,
    badgeStyle: '',
    desc: 'Get started with AI-powered study tools at no cost.',
    price: '$0',
    pricePeriod: '',
    priceSub: 'Free forever. No credit card required.',
    cta: 'Get Started',
    ctaLink: '/auth',
    ctaStyle: 'border border-gray-300 hover:border-[#023e8a] hover:text-[#023e8a] hover:bg-blue-50 text-gray-800',
    cardStyle: 'border-gray-200',
    features: [
      { label: '3 practice submissions per day',         included: true  },
      { label: 'Basic AI feedback',                      included: true  },
      { label: 'Access to 100 practice questions',       included: true  },
      { label: 'Subject coverage: 1 unit',               included: true  },
      { label: 'Full question bank (10,000+ questions)', included: false },
      { label: 'Unlimited AI submissions',               included: false },
      { label: 'AI Assignment Marker',                   included: false },
      { label: '24/7 AI Tutor',                          included: false },
      { label: 'Smart Study Planner',                    included: false },
      { label: 'Live Quiz Mode',                         included: false },
      { label: 'Priority support',                       included: false },
    ],
  },
  {
    name: 'Premium Monthly',
    badge: 'Most Popular',
    badgeStyle: 'bg-[#023e8a] text-white',
    desc: 'Full access for students serious about their results.',
    price: '$20',
    pricePeriod: '/month',
    priceSub: 'Billed monthly. Cancel anytime.',
    cta: 'Start Premium',
    ctaLink: '/auth',
    ctaStyle: 'bg-[#023e8a] hover:bg-[#03045E] text-white shadow-md hover:shadow-lg',
    cardStyle: 'border-[#023e8a]/30 ring-2 ring-[#023e8a]/10',
    features: [
      { label: '1,000 practice submissions per day',     included: true  },
      { label: 'Full question bank (10,000+ questions)', included: true  },
      { label: 'AI Assignment Marker',                   included: true  },
      { label: '24/7 AI Tutor',                          included: true  },
      { label: 'Smart Study Planner',                    included: true  },
      { label: 'Live Quiz Mode',                         included: true  },
      { label: 'Unlimited subject coverage',             included: true  },
      { label: 'Detailed progress analytics',            included: true  },
      { label: 'Upload lecture materials',               included: true  },
      { label: 'Priority support',                       included: true  },
      { label: '4 months free vs annual',                included: false },
    ],
  },
  {
    name: 'Premium Annual',
    badge: 'Best Value',
    badgeStyle: 'text-white',
    desc: 'Everything in Premium Monthly, at a huge discount.',
    price: '$160',
    pricePeriod: '/year',
    priceSub: '~$13.33/month. 4 months free. Save $80/year.',
    cta: 'Start Annual Plan',
    ctaLink: '/auth',
    ctaStyle: 'text-white shadow-md hover:shadow-lg',
    cardStyle: 'border-[#023e8a]/30 ring-2 ring-[#023e8a]/10',
    features: [
      { label: '1,000 practice submissions per day',     included: true },
      { label: 'Full question bank (10,000+ questions)', included: true },
      { label: 'AI Assignment Marker',                   included: true },
      { label: '24/7 AI Tutor',                          included: true },
      { label: 'Smart Study Planner',                    included: true },
      { label: 'Live Quiz Mode',                         included: true },
      { label: 'Unlimited subject coverage',             included: true },
      { label: 'Detailed progress analytics',            included: true },
      { label: 'Upload lecture materials',               included: true },
      { label: 'Priority support',                       included: true },
      { label: '4 months free vs monthly',               included: true },
    ],
  },
];

const FAQS = [
  { q: 'Can I cancel my subscription anytime?',        a: 'Yes. Premium Monthly can be cancelled at any time with no lock-in. Premium Annual is billed once per year, and you retain access for the full year after cancellation.' },
  { q: 'What counts as a practice submission?',        a: 'A practice submission is any written response you submit for AI feedback — including assignment drafts, short-answer practice, and tutorial questions. Quiz attempts do not count toward your submission limit.' },
  { q: 'Do I need a credit card to sign up for Free?', a: 'No. The Free plan requires no credit card and no commitment. You can upgrade to Premium at any time from your account settings.' },
  { q: 'Is UniPulse available for all university subjects?', a: 'Free users can access one unit at a time. Premium users get unlimited subject coverage across all faculties including Business, Law, Engineering, Science, Medicine, Education, and more.' },
  { q: 'Does Premium Annual auto-renew?',              a: 'Yes, Premium Annual renews automatically each year. You will receive an email reminder 7 days before renewal, and you can cancel at any time before the renewal date.' },
  { q: 'Can I switch from Monthly to Annual?',         a: 'Yes. You can upgrade from Premium Monthly to Premium Annual at any time. The remaining days on your monthly plan will be credited toward your annual subscription.' },
];

// ─── FAQ accordion ────────────────────────────────────────────────────────────

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button onClick={() => setOpen(v => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left bg-white hover:bg-gray-50 transition-colors duration-150">
        <span className="font-semibold text-gray-900 text-sm pr-4">{q}</span>
        <svg className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="px-6 pb-5 bg-white">
          <p className="text-sm text-gray-500 leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PricingPage() {
  const headRef  = useInView(0.05);
  const cardsRef = useInView(0.05);
  const faqRef   = useInView(0.08);
  const ctaRef   = useInView(0.08);

  const v = (r: ReturnType<typeof useInView>) => r.inView ? 'visible' : '';

  return (
    <div className="min-h-screen w-full text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <Navbar />

      {/* ── Header ───────────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6 text-center">
        <div ref={headRef.ref} className="max-w-2xl mx-auto">
          <p className={`reveal ${v(headRef)} text-xs font-semibold tracking-widest text-[#023e8a] uppercase mb-4`}>Pricing</p>
          <h1 className={`reveal delay-1 ${v(headRef)} text-4xl sm:text-5xl font-extrabold text-gray-900 leading-tight mb-4`}>
            Simple, transparent pricing<br />
            <span className="text-[#023e8a]">for students</span>
          </h1>
          <p className={`reveal delay-2 ${v(headRef)} text-lg text-gray-500`}>
            Start for free. Upgrade when you're ready to unlock everything.
          </p>
        </div>
      </section>

      {/* ── Pricing cards ────────────────────────────────────────── */}
      <section className="px-4 sm:px-6 pb-20">
        <div ref={cardsRef.ref} className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            {PLANS.map((plan, i) => (
              <div
                key={plan.name}
                className={`reveal ${['delay-1', 'delay-2', 'delay-3'][i]} ${v(cardsRef)} relative flex flex-col rounded-2xl border bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg ${plan.cardStyle}`}
              >
                {plan.badge && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span
                      className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${plan.badgeStyle}`}
                      style={plan.badge === 'Best Value' ? { background: 'linear-gradient(to right, #03045E, #006AA3)' } : undefined}
                    >{plan.badge}</span>
                  </div>
                )}

                <div className="p-7 pb-5">
                  <h2 className="text-xl font-bold text-gray-900 mb-1">{plan.name}</h2>
                  <p className="text-sm text-gray-500 mb-6">{plan.desc}</p>

                  {/* Price box */}
                  <div className="rounded-xl bg-gray-50 border border-gray-100 px-5 py-5 mb-6">
                    <div className="flex items-end gap-1 mb-1">
                      <span className="text-5xl font-extrabold text-gray-900">{plan.price}</span>
                      {plan.pricePeriod && <span className="text-gray-400 text-base mb-1.5">{plan.pricePeriod}</span>}
                    </div>
                    <p className="text-xs text-gray-400 leading-snug">{plan.priceSub}</p>
                    <Link
                      to={plan.ctaLink}
                      className={`mt-5 block w-full text-center font-semibold text-sm px-4 py-3 rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${plan.ctaStyle}`}
                      style={plan.name === 'Premium Annual' ? { background: 'linear-gradient(to right, #03045E, #006AA3)' } : undefined}
                    >
                      {plan.cta}
                    </Link>
                  </div>

                  {/* Features */}
                  <p className="text-xs font-bold text-gray-900 uppercase tracking-widest mb-3">What's Included</p>
                  <ul className="space-y-2.5">
                    {plan.features.map(f => (
                      <li key={f.label} className="flex items-start gap-2.5">
                        <span className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${f.included ? 'bg-green-500' : 'bg-gray-200'}`}>
                          {f.included
                            ? <IconCheck className="w-3 h-3 text-white" />
                            : <IconX className="w-3 h-3 text-gray-400" />}
                        </span>
                        <span className={`text-sm leading-snug ${f.included ? 'text-gray-700' : 'text-gray-400'}`}>{f.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6">
        <div ref={faqRef.ref} className="max-w-2xl mx-auto">
          <div className={`reveal text-center mb-10 ${v(faqRef)}`}>
            <p className="text-xs font-semibold tracking-widest text-[#023e8a] uppercase mb-3">FAQ</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">Common questions</h2>
          </div>
          <div className={`reveal delay-1 ${v(faqRef)} space-y-3`}>
            {FAQS.map(faq => <FaqItem key={faq.q} {...faq} />)}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6">
        <div ref={ctaRef.ref} className="max-w-3xl mx-auto">
          <div className={`reveal ${v(ctaRef)} rounded-2xl border-2 border-[#023e8a]/10 bg-white p-12 text-center shadow-sm hover:shadow-md transition-shadow duration-300`}>
            <h2 className={`reveal delay-1 ${v(ctaRef)} text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3`}>Ready to study smarter?</h2>
            <p className={`reveal delay-2 ${v(ctaRef)} text-gray-500 mb-8`}>Join thousands of university students using AI-powered feedback to improve their grades.</p>
            <div className={`reveal delay-3 ${v(ctaRef)} flex flex-col sm:flex-row gap-3 justify-center`}>
              <Link to="/auth" className="inline-flex items-center justify-center gap-2 bg-[#023e8a] hover:bg-[#03045E] hover:scale-[1.04] hover:-translate-y-0.5 active:scale-[0.97] text-white font-semibold px-6 py-3 rounded-lg transition-all duration-200 text-sm shadow-sm hover:shadow-lg">
                <IconBolt className="w-4 h-4" /> Start Studying, Free
              </Link>
              <Link to="/" className="inline-flex items-center justify-center gap-2 border border-gray-300 hover:border-[#023e8a] hover:text-[#023e8a] hover:bg-blue-50 hover:scale-[1.04] hover:-translate-y-0.5 active:scale-[0.97] text-gray-700 font-semibold px-6 py-3 rounded-lg transition-all duration-200 text-sm">
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────── */}
      <footer id="contact" className="border-t border-gray-100 bg-white pt-14 pb-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2 sm:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-full flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}>
                  <IconBolt className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="font-bold text-gray-900">UniPulse</span>
              </div>
              <p className="text-sm text-gray-400">The Future of Education</p>
              <p className="text-sm text-gray-400">2026 UniPulse Pty Ltd</p>
            </div>
            {[
              { heading: 'Product',      links: ['Features', 'Pricing', 'AI Tutor', 'Study Planner'] },
              { heading: "Who It's For", links: ['For Students', 'For Educators', 'For Universities'] },
              { heading: 'Company',      links: ['About', 'Blog', 'Partners', 'Contact'] },
              { heading: 'Legal',        links: ['Terms', 'Privacy', 'Data and Security', 'System Status'] },
            ].map(col => (
              <div key={col.heading}>
                <p className="text-sm font-semibold text-gray-900 mb-3">{col.heading}</p>
                <ul className="space-y-2">
                  {col.links.map(l => <li key={l}><a href="#" className="text-sm text-gray-500 hover:text-[#023e8a] transition-colors duration-150">{l}</a></li>)}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-gray-400">UniPulse: AI-powered study support with instant feedback and personalised revision tools for university students.</p>
            <div className="flex items-center gap-4">
              {[
                { label: 'X',         path: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z' },
                { label: 'Instagram', path: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z' },
                { label: 'LinkedIn',  path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' },
                { label: 'TikTok',   path: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' },
              ].map(s => (
                <a key={s.label} href="#" aria-label={s.label} className="text-gray-400 hover:text-[#023e8a] hover:scale-110 transition-all duration-150">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d={s.path} /></svg>
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
