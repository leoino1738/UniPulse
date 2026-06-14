import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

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

function IconCheck({ className = 'w-4 h-4' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" /></svg>;
}
function IconX({ className = 'w-4 h-4' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;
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
      <Navbar activePage="pricing" />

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

      <Footer />
    </div>
  );
}
