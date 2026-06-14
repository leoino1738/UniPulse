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
function IconDocument({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>;
}
function IconChat({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>;
}
function IconQuiz({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>;
}
function IconChart({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>;
}
function IconCheck({ className = 'w-4 h-4' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" /></svg>;
}
function IconXMark({ className = 'w-4 h-4' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;
}
function IconUpload({ className = 'w-5 h-5' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>;
}
function IconTarget({ className = 'w-5 h-5' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M7.864 4.243A7.5 7.5 0 0119.5 10.5c0 2.92-.556 5.709-1.568 8.268M5.742 6.364A7.465 7.465 0 004.5 10.5a7.464 7.464 0 01-1.15 3.993m1.989 3.559A11.209 11.209 0 008.25 10.5a3.75 3.75 0 117.5 0c0 .527-.021 1.049-.064 1.565M12 10.5a14.94 14.94 0 01-3.6 9.75m6.633-4.596a18.666 18.666 0 01-2.485 5.33" /></svg>;
}
function IconTrophy({ className = 'w-5 h-5' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 002.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 012.916.52 6.003 6.003 0 01-5.395 4.972m0 0a6.726 6.726 0 01-2.749 1.35m0 0a6.772 6.772 0 01-3.044 0" /></svg>;
}
function IconGraduate({ className = 'w-7 h-7' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" /></svg>;
}
function IconUsers({ className = 'w-7 h-7' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" /></svg>;
}
function IconPlay({ className = 'w-8 h-8' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>;
}

// ─── Typewriter ───────────────────────────────────────────────────────────────

const TYPEWRITER_WORDS = [
  'Upload Your Notes.',
  'Upload Your Recordings.',
  'Upload Your Slides.',
  'Upload Your Readings.',
];

function Typewriter({ words, speed = 80, delayBetweenWords = 2000 }: { words: string[]; speed?: number; delayBetweenWords?: number }) {
  const [displayText, setDisplayText]   = useState('');
  const [isDeleting,  setIsDeleting]    = useState(false);
  const [wordIndex,   setWordIndex]     = useState(0);
  const [charIndex,   setCharIndex]     = useState(0);
  const [showCursor,  setShowCursor]    = useState(true);

  const currentWord = words[wordIndex];

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!isDeleting) {
        if (charIndex < currentWord.length) {
          setDisplayText(currentWord.substring(0, charIndex + 1));
          setCharIndex(charIndex + 1);
        } else {
          setTimeout(() => setIsDeleting(true), delayBetweenWords);
        }
      } else {
        if (charIndex > 0) {
          setDisplayText(currentWord.substring(0, charIndex - 1));
          setCharIndex(charIndex - 1);
        } else {
          setIsDeleting(false);
          setWordIndex(prev => (prev + 1) % words.length);
        }
      }
    }, isDeleting ? speed / 2 : speed);
    return () => clearTimeout(timeout);
  }, [charIndex, currentWord, isDeleting, speed, delayBetweenWords, words]);

  useEffect(() => {
    const id = setInterval(() => setShowCursor(prev => !prev), 500);
    return () => clearInterval(id);
  }, []);

  return (
    <span>
      {displayText}
      <span className="ml-0.5 transition-opacity duration-75" style={{ opacity: showCursor ? 1 : 0 }}>|</span>
    </span>
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────

const btnPrimary =
  'inline-flex items-center justify-center gap-2 bg-[#023e8a] hover:bg-[#03045E] hover:scale-[1.04] hover:-translate-y-0.5 active:scale-[0.97] active:translate-y-0 text-white font-semibold px-6 py-3 rounded-lg transition-all duration-200 text-sm shadow-sm hover:shadow-lg';

const btnOutline =
  'inline-flex items-center justify-center gap-2 border border-gray-300 hover:border-[#0099B8] hover:text-[#023e8a] hover:bg-[#A5E6F3]/10 hover:scale-[1.04] hover:-translate-y-0.5 active:scale-[0.97] active:translate-y-0 text-gray-700 font-semibold px-6 py-3 rounded-lg transition-all duration-200 text-sm';

const cardBase =
  'card-hover rounded-xl border border-gray-100 bg-white p-6 shadow-sm';

// ─── Data ─────────────────────────────────────────────────────────────────────

const FEATURES = [
  { icon: <IconDocument className="w-6 h-6" />, color: 'text-[#FFFFFF] bg-[#023e8a]', title: 'AI Assignment Marker',  desc: 'Upload or type your written response and get detailed AI feedback on argument structure, evidence use, and academic writing. Like having a tutor read every draft.' },
  { icon: <IconQuiz     className="w-6 h-6" />, color: 'text-[#FFFFFF] bg-[#023e8a]', title: 'Live Quiz Mode',         desc: 'Challenge classmates to real-time quiz sessions on any topic. Live leaderboard, instant results, and competitive fun that makes revision addictive.' },
  { icon: <IconChat     className="w-6 h-6" />, color: 'text-[#FFFFFF] bg-[#023e8a]', title: '24/7 AI Tutor',          desc: 'Stuck at midnight before an exam? Ask the AI tutor anything about your course. It knows your subject material and gives contextual, accurate answers.' },
  { icon: <IconChart    className="w-6 h-6" />, color: 'text-[#FFFFFF] bg-[#023e8a]', title: 'Smart Study Planner',    desc: 'UniPulse tracks your upcoming assignments and exams, analyses your weak areas, and tells you exactly which topics to study next to improve your grades.' },
];

const FEATURE_LIST = [
  { icon: <IconBolt    className="w-5 h-5" />, color: 'text-[#FFFFFF] bg-[#023e8a]', title: 'Instant AI Feedback',      desc: 'Get examiner-quality feedback on written responses in seconds. See which marking criteria you hit and what to improve.' },
  { icon: <IconUpload  className="w-5 h-5" />, color: 'text-[#FFFFFF] bg-[#023e8a]', title: 'Upload Lecture Materials',  desc: 'Upload lecture slides, readings, notes, and recordings. UniPulse turns them into practice questions and study summaries.' },
  { icon: <IconTarget  className="w-5 h-5" />, color: 'text-[#FFFFFF] bg-[#023e8a]', title: 'Track Your Progress',      desc: 'See your grades improve over time with detailed analytics and predicted performance across all your units.' },
  { icon: <IconTrophy  className="w-5 h-5" />, color: 'text-[#FFFFFF] bg-[#023e8a]', title: 'Compete and Motivate',     desc: 'Climb leaderboards, earn study streaks, and challenge friends. Studying is better with a bit of competition.' },
];

const SUBJECTS = ['Computer Science', 'Business', 'Law', 'Psychology', 'Engineering', 'Medicine', 'Education'];
const DELAYS   = ['delay-1', 'delay-2', 'delay-3', 'delay-4'] as const;

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const heroRef         = useInView(0.05);
  const pillsRef        = useInView();
  const statsRef        = useInView();
  const resultsRef      = useInView();
  const demoHeadRef     = useInView();
  const demoCardRef     = useInView();
  const featuresRef     = useInView();
  const watchRef        = useInView();
  const featureListRef  = useInView();
  const audienceRef     = useInView();
  const ctaRef          = useInView();

  const v = (r: ReturnType<typeof useInView>) => r.inView ? 'visible' : '';

  return (
    <div
      className="min-h-screen w-full text-gray-900"
      style={{ backgroundColor: '#f8f9fa' }}
    >
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6 text-center">
        <div ref={heroRef.ref} className="max-w-3xl mx-auto">
          <p className={`reveal ${v(heroRef)} text-xs font-semibold tracking-widest text-[#023e8a] uppercase mb-4`}>
            AI-Powered University Study
          </p>
          <h1 className={`reveal delay-1 ${v(heroRef)} text-5xl sm:text-6xl font-extrabold text-gray-900 leading-tight mb-4`}>
            <Typewriter words={TYPEWRITER_WORDS} /><br />
            <span className="text-[#023e8a]">Get Instant AI Support.</span>
          </h1>
          <p className={`reveal delay-2 ${v(heroRef)} text-lg text-gray-500 max-w-xl mx-auto mb-8`}>
            Submit written responses, get AI feedback on your assignments, and let UniPulse guide your revision, calibrated to your specific university course.
          </p>
          <div className={`reveal delay-3 ${v(heroRef)} flex flex-col sm:flex-row gap-3 justify-center mb-8`}>
            <Link to="/auth" className={btnPrimary}><IconBolt className="w-4 h-4" /> Start Studying, Free</Link>
            <a href="#demo" className={btnOutline}>Watch Demo</a>
          </div>
        </div>
      </section>

      {/* ── Subject pills ────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6 text-center">
        <div ref={pillsRef.ref}>
          <p className={`reveal ${v(pillsRef)} text-base font-semibold text-gray-900 mb-4`}>
            Study smarter across every faculty
          </p>
          <div className={`reveal delay-1 ${v(pillsRef)} flex flex-wrap justify-center gap-2 mb-3`}>
            {SUBJECTS.map(s => (
              <span key={s} className="px-4 py-1.5 rounded-full border border-gray-300 text-sm text-gray-700 hover:border-[#0099B8] hover:text-[#023e8a] hover:bg-[#A5E6F3]/10 hover:scale-105 hover:-translate-y-0.5 hover:shadow-sm cursor-pointer transition-all duration-200 inline-block">{s}</span>
            ))}
          </div>
          <p className={`reveal delay-2 ${v(pillsRef)} text-xs text-gray-400`}>
            Not seeing your faculty? UniPulse supports all university disciplines.
          </p>
        </div>
      </section>

      {/* ── Stats bar ────────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6">
        <div ref={statsRef.ref} className="max-w-4xl mx-auto">
          <div className={`reveal ${v(statsRef)} rounded-2xl p-10 grid grid-cols-1 sm:grid-cols-3 gap-8 text-white text-center shadow-lg`} style={{ background: 'linear-gradient(to right, #03045E, #006AA3)' }}>
            {[
              { value: '50,000+', label: 'Practice Questions' },
              { value: '200+',    label: 'University Units Covered' },
              { value: '1,000+',  label: 'Students' },
            ].map((stat, i) => (
              <div key={stat.label} className={`reveal ${DELAYS[i]} ${v(statsRef)}`}>
                <p className="text-4xl font-extrabold">{stat.value}</p>
                <p className="text-sm mt-1 opacity-80">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Results callout ──────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6 text-center">
        <div ref={resultsRef.ref} className="max-w-2xl mx-auto">
          <p className={`reveal ${v(resultsRef)} text-xs font-semibold tracking-widest text-[#006AA3] uppercase mb-3`}>Results</p>
          <h2 className={`reveal delay-1 ${v(resultsRef)} text-3xl sm:text-4xl font-extrabold text-gray-900 leading-tight`}>
            Students using UniPulse are{' '}
            <span className="text-[#023e8a]">3x more likely</span>{' '}
            to achieve a distinction or higher.
          </h2>
          <a href="#" className={`reveal delay-2 ${v(resultsRef)} inline-block mt-4 text-sm text-[#006AA3] hover:underline font-medium`}>
            Read the research
          </a>
        </div>
      </section>

      {/* ── Demo ─────────────────────────────────────────────────── */}
      <section id="demo" className="py-16 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <div ref={demoHeadRef.ref} className="text-center mb-10">
            <p className={`reveal ${v(demoHeadRef)} text-xs font-semibold tracking-widest text-[#006AA3] uppercase mb-3`}>See It In Action</p>
            <h2 className={`reveal delay-1 ${v(demoHeadRef)} text-3xl sm:text-4xl font-extrabold text-gray-900`}>From response to feedback in seconds</h2>
            <p className={`reveal delay-2 ${v(demoHeadRef)} text-gray-500 mt-3`}>Each mark is awarded based on real assessment rubrics and academic criteria.</p>
          </div>

          <div ref={demoCardRef.ref} className={`reveal ${v(demoCardRef)} bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden`}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <p className="font-bold text-lg text-gray-900">Score: 7/10</p>
                <p className="text-xs text-gray-400 mt-0.5">ECON2001, Microeconomics, Week 5 Tutorial</p>
              </div>
              <span className="text-xs text-gray-400 font-medium">10 marks</span>
            </div>

            <div className="px-6 py-4 border-b border-gray-100">
              <p className="text-xs text-gray-400 font-medium mb-1">Question</p>
              <p className="text-sm text-gray-700">Explain the concept of price elasticity of demand and discuss two factors that influence it. Provide a real-world example to support your answer.</p>
            </div>

            <div className="px-6 py-4 border-b border-gray-100">
              <p className="text-xs text-gray-400 font-medium mb-1">Your Answer</p>
              <p className="text-sm text-gray-700 leading-relaxed">Price elasticity of demand measures how sensitive the quantity demanded of a good is to a change in its price. A higher elasticity means consumers are more responsive to price changes. Two key factors include the availability of substitutes (goods with close substitutes tend to be more elastic) and the proportion of income spent on the good. For example, petrol has relatively inelastic demand because there are few substitutes and it is essential for daily transport.</p>
            </div>

            <div className="px-6 py-5">
              <div className="flex items-center gap-2 mb-4">
                <p className="text-sm font-semibold text-gray-900">Feedback:</p>
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Mark Breakdown</span>
              </div>
              <div className="space-y-2">
                {[
                  { ok: true,  text: 'Clear and accurate definition of price elasticity of demand.',                                                mark: '2 marks' },
                  { ok: true,  text: 'Correctly identified substitutes as a factor with good explanation.',                                         mark: '2 marks' },
                  { ok: true,  text: 'Income proportion factor identified and linked to consumer behaviour.',                                       mark: '2 marks' },
                  { ok: true,  text: 'Real-world example of petrol is relevant and well-applied.',                                                  mark: '1 mark'  },
                  { ok: false, text: 'Missing a quantitative explanation of the elasticity coefficient (e.g. PED < 1 = inelastic).', mark: '0 marks' },
                ].map((item, i) => (
                  <div key={i} className={`flex items-start gap-3 rounded-lg p-3 ${item.ok ? 'bg-green-50' : 'bg-red-50'}`}>
                    <span className={`mt-0.5 flex-shrink-0 rounded-full p-0.5 ${item.ok ? 'bg-green-500 text-white' : 'bg-red-400 text-white'}`}>
                      {item.ok ? <IconCheck className="w-3 h-3" /> : <IconXMark className="w-3 h-3" />}
                    </span>
                    <p className="text-xs text-gray-700 flex-1">{item.text}</p>
                    <span className={`text-xs font-medium flex-shrink-0 ${item.ok ? 'text-green-600' : 'text-red-400'}`}>{item.mark}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features grid ────────────────────────────────────────── */}
      <section id="features" className="py-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div ref={featuresRef.ref}>
            <div className={`reveal text-center mb-12 ${v(featuresRef)}`}>
              <p className="text-xs font-semibold tracking-widest text-[#006AA3] uppercase mb-3">More Than Just Marking</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">Everything you need in one platform</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {FEATURES.map((f, i) => (
                <div key={f.title} className={`reveal ${DELAYS[i]} ${v(featuresRef)}`}>
                  <div className={cardBase}>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-4 ${f.color}`}>{f.icon}</div>
                    <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
                    <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Watch section ─────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6">
        <div ref={watchRef.ref} className="max-w-3xl mx-auto text-center">
          <p className={`reveal ${v(watchRef)} text-xs font-semibold tracking-widest text-[#006AA3] uppercase mb-3`}>See It In Action</p>
          <h2 className={`reveal delay-1 ${v(watchRef)} text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3`}>Watch UniPulse Work</h2>
          <p className={`reveal delay-2 ${v(watchRef)} text-gray-500 mb-8`}>
            See AI marking a student's written assignment against real assessment criteria in real time.
          </p>
          <div className={`reveal delay-3 ${v(watchRef)} rounded-2xl border border-gray-200 shadow-lg overflow-hidden bg-gray-50 hover:shadow-xl transition-shadow duration-300`}>
            <div className="bg-gray-100 border-b border-gray-200 px-4 py-2.5 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-yellow-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <div className="flex-1 mx-4 bg-white rounded text-xs text-gray-400 text-center py-0.5 px-2">unipulse.education</div>
            </div>
            <div className="py-16 flex flex-col items-center justify-center gap-4">
              <span className="text-xs font-medium bg-green-100 text-green-700 px-3 py-1 rounded-full">Demo: AI Marking</span>
              <button className="w-16 h-16 rounded-full bg-[#023e8a] hover:bg-[#03045E] hover:scale-110 active:scale-95 text-white flex items-center justify-center shadow-lg transition-all duration-150">
                <IconPlay className="w-8 h-8 ml-1" />
              </button>
              <p className="text-xs text-gray-400">Click to preview: AI marking in real time</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Feature list ─────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6">
        <div ref={featureListRef.ref} className="max-w-5xl mx-auto">
          <div className={`reveal text-center mb-12 ${v(featureListRef)}`}>
            <p className="text-xs font-semibold tracking-widest text-[#006AA3] uppercase mb-3">Features</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">Built to help you get better grades</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {FEATURE_LIST.map((f, i) => (
              <div key={f.title} className={`reveal ${DELAYS[i]} ${v(featureListRef)}`}>
                <div className="card-hover flex gap-4 p-4 rounded-xl bg-white border border-gray-100 shadow-sm">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${f.color}`}>{f.icon}</div>
                  <div>
                    <h3 className="font-bold text-gray-900 mb-1">{f.title}</h3>
                    <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className={`reveal delay-4 ${v(featureListRef)} text-center mt-10`}>
            <a href="#" className="text-sm text-[#006AA3] hover:underline font-medium">See all features</a>
          </div>
        </div>
      </section>

      {/* ── Audience cards ────────────────────────────────────────── */}
      <section id="audience" className="py-16 px-4 sm:px-6">
        <div ref={audienceRef.ref} className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-6">
          {[
            { icon: <IconGraduate className="w-7 h-7 text-[#FFFFFF]" />, iconBg: 'bg-[#023e8a]', title: 'For Students',  desc: 'Get AI feedback on assignments, practice exam questions, track your progress, and get the grades you deserve.', link: '/auth', label: 'Start Studying Free', delay: 'delay-1' },
            { icon: <IconUsers    className="w-7 h-7 text-[#FFFFFF]" />, iconBg: 'bg-[#023e8a]', title: 'For Educators', desc: 'Save hours on marking. Get curriculum-aligned analytics, AI feedback tools, and insights that improve student outcomes.', link: '#contact', label: 'Learn More', delay: 'delay-2' },
          ].map(c => (
            <div key={c.title} className={`reveal ${c.delay} ${v(audienceRef)}`}>
              <div className={`${cardBase} text-center`}>
                <div className={`w-14 h-14 rounded-full ${c.iconBg} flex items-center justify-center mx-auto mb-4`}>{c.icon}</div>
                <h3 className="font-bold text-xl text-gray-900 mb-2">{c.title}</h3>
                <p className="text-sm text-gray-500 mb-6 leading-relaxed">{c.desc}</p>
                {c.link.startsWith('/')
                  ? <Link to={c.link} className="text-sm font-semibold text-[#006AA3] hover:underline">{c.label}</Link>
                  : <a href={c.link}  className="text-sm font-semibold text-[#006AA3] hover:underline">{c.label}</a>}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6">
        <div ref={ctaRef.ref} className="max-w-3xl mx-auto">
          <div className={`reveal ${v(ctaRef)} rounded-2xl border-2 border-[#006AA3]/30 bg-white p-12 text-center shadow-sm hover:shadow-md transition-shadow duration-300`}>
            <h2 className={`reveal delay-1 ${v(ctaRef)} text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3`}>Ready to study smarter?</h2>
            <p className={`reveal delay-2 ${v(ctaRef)} text-gray-500 mb-8`}>Join thousands of university students using AI-powered feedback to improve their grades.</p>
            <div className={`reveal delay-3 ${v(ctaRef)} flex flex-col sm:flex-row gap-3 justify-center`}>
              <Link to="/auth" className={btnPrimary}><IconBolt className="w-4 h-4" /> Start Studying, Free</Link>
              <Link to="/pricing" className={btnOutline}>See Pricing</Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}