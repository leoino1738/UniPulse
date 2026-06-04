import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AppTopBar from '../components/AppTopBar';
import AppSidebar from '../components/AppSidebar';
import { useCourses } from '../hooks/useCourses';
import { getCourseMaterials } from '../services/course-service';
import type { Course, CourseMaterial } from '../services/course-service';
import {
  generateFlashcards,
  listFlashcardSets,
  getFlashcardSet,
  deleteFlashcardSet,
} from '../services/flashcard-service';
import type { FlashcardSetSummary, FlashcardSetDetail, Flashcard } from '../services/flashcard-service';

const COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626'];

function IconCards() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><rect x="2" y="4" width="16" height="16" rx="2" /><path d="M6 2h12a2 2 0 012 2v12" /></svg>; }
function IconPlus() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconTrash() { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>; }
function IconChevron() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>; }
function IconBack() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>; }
function IconSparkle() { return <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2z" /></svg>; }

// ── Flip Card ────────────────────────────────────────────────────────────────

function FlipCard({ card, flipped, onFlip }: { card: Flashcard; flipped: boolean; onFlip: () => void }) {
  return (
    <div className="perspective-1000 w-full" style={{ height: 280 }} onClick={onFlip}>
      <div
        className="relative w-full h-full transition-transform duration-500 cursor-pointer"
        style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : '' }}
      >
        {/* Front */}
        <div className="absolute inset-0 rounded-2xl bg-white border-2 border-[#023e8a]/20 shadow-sm p-8 flex items-center justify-center"
          style={{ backfaceVisibility: 'hidden' }}>
          <div className="text-center">
            <p className="text-[10px] font-bold tracking-widest text-[#023e8a]/40 uppercase mb-3">Question</p>
            <p className="text-lg font-semibold text-gray-900 leading-relaxed">{card.front}</p>
            <p className="text-[11px] text-gray-400 mt-4">Tap to reveal answer</p>
          </div>
        </div>
        {/* Back */}
        <div className="absolute inset-0 rounded-2xl border-2 border-[#059669]/20 shadow-sm p-8 flex items-center justify-center"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', background: 'linear-gradient(135deg, #f0fdf4, #ecfdf5)' }}>
          <div className="text-center">
            <p className="text-[10px] font-bold tracking-widest text-[#059669]/60 uppercase mb-3">Answer</p>
            <p className="text-base text-gray-800 leading-relaxed">{card.back}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Study Session ────────────────────────────────────────────────────────────

function StudySession({ set, onBack }: { set: FlashcardSetDetail; onBack: () => void }) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<number>>(new Set());
  const total = set.cards.length;
  const card = set.cards[idx];
  const progress = ((idx + 1) / total) * 100;

  function next(wasKnown: boolean) {
    if (wasKnown) setKnown(s => new Set(s).add(idx));
    setFlipped(false);
    if (idx + 1 < total) setIdx(i => i + 1);
  }

  const allDone = idx === total - 1 && flipped;

  return (
    <div className="max-w-xl mx-auto">
      {/* Progress */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={onBack} className="text-[13px] font-semibold text-gray-500 hover:text-gray-700 inline-flex items-center gap-1">
          <IconBack /> Back
        </button>
        <span className="text-[12px] text-gray-500 font-medium">{idx + 1} / {total}</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full mb-6 overflow-hidden">
        <div className="h-full bg-[#023e8a] rounded-full transition-all" style={{ width: `${progress}%` }} />
      </div>

      {/* Card */}
      <FlipCard card={card} flipped={flipped} onFlip={() => setFlipped(f => !f)} />

      {/* Actions */}
      <div className="flex items-center justify-center gap-3 mt-6">
        {flipped ? (
          <>
            <button onClick={() => next(false)}
              className="flex-1 h-12 rounded-xl border-2 border-red-200 text-red-600 font-semibold text-sm hover:bg-red-50 transition-colors">
              Still learning
            </button>
            <button onClick={() => next(true)}
              className="flex-1 h-12 rounded-xl border-2 border-green-200 text-green-600 font-semibold text-sm hover:bg-green-50 transition-colors">
              Got it
            </button>
          </>
        ) : (
          <button onClick={() => setFlipped(true)}
            className="flex-1 h-12 rounded-xl bg-[#023e8a] text-white font-semibold text-sm hover:bg-[#03045E] transition-colors">
            Show answer
          </button>
        )}
      </div>

      {/* Summary when done */}
      {allDone && idx === total - 1 && (
        <div className="mt-6 rounded-2xl bg-white border border-gray-100 p-6 text-center">
          <p className="text-2xl font-extrabold text-gray-900 mb-1">{known.size} / {total} known</p>
          <p className="text-sm text-gray-500 mb-4">
            {known.size === total ? 'Perfect score! You know all the cards.' :
             known.size >= total * 0.7 ? 'Great job! Review the ones you missed.' :
             'Keep practising — you\'ll get there.'}
          </p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => { setIdx(0); setFlipped(false); setKnown(new Set()); }}
              className="px-4 py-2.5 rounded-xl bg-[#023e8a] text-white text-sm font-semibold">
              Study again
            </button>
            <button onClick={onBack}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              Back to sets
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Generate Modal ───────────────────────────────────────────────────────────

function GenerateModal({
  courses,
  onClose,
  onGenerated,
}: {
  courses: Course[];
  onClose: () => void;
  onGenerated: () => void;
}) {
  const [selectedCourse, setSelectedCourse] = useState<number | null>(null);
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<number | null>(null);
  const [count, setCount] = useState(15);
  const [generating, setGenerating] = useState(false);
  const [loadingMaterials, setLoadingMaterials] = useState(false);

  useEffect(() => {
    if (!selectedCourse) { setMaterials([]); return; }
    setLoadingMaterials(true);
    getCourseMaterials(selectedCourse).then(m => {
      setMaterials(m.filter(mat => String(mat.processing_status).toLowerCase() === 'completed'));
    }).finally(() => setLoadingMaterials(false));
  }, [selectedCourse]);

  async function handleGenerate() {
    if (!selectedCourse || !selectedMaterial) return;
    setGenerating(true);
    try {
      await generateFlashcards(selectedCourse, selectedMaterial, count);
      onGenerated();
      onClose();
    } catch { }
    setGenerating(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <p className="text-[10px] font-semibold tracking-widest text-gray-400 uppercase">Create flashcards</p>
            <h2 className="text-lg font-extrabold text-gray-900">Generate from your notes</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-sm font-semibold">Close</button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold tracking-widest text-gray-400 uppercase mb-2">Course</label>
            <select value={selectedCourse ?? ''} onChange={e => { setSelectedCourse(Number(e.target.value) || null); setSelectedMaterial(null); }}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm focus:border-[#023e8a] focus:outline-none">
              <option value="">Select a course</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
            </select>
          </div>
          {selectedCourse && (
            <div>
              <label className="block text-xs font-semibold tracking-widest text-gray-400 uppercase mb-2">Material</label>
              {loadingMaterials ? (
                <p className="text-sm text-gray-400">Loading materials...</p>
              ) : materials.length === 0 ? (
                <p className="text-sm text-gray-400">No processed materials found for this course.</p>
              ) : (
                <select value={selectedMaterial ?? ''} onChange={e => setSelectedMaterial(Number(e.target.value) || null)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm focus:border-[#023e8a] focus:outline-none">
                  <option value="">Select a material</option>
                  {materials.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
                </select>
              )}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold tracking-widest text-gray-400 uppercase mb-2">Number of cards</label>
            <select value={count} onChange={e => setCount(Number(e.target.value))}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm focus:border-[#023e8a] focus:outline-none">
              {[5, 10, 15, 20, 25].map(n => <option key={n} value={n}>{n} cards</option>)}
            </select>
          </div>
          <button onClick={handleGenerate}
            disabled={!selectedMaterial || generating}
            className="w-full h-11 rounded-xl bg-[#023e8a] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#03045E] disabled:opacity-50">
            {generating ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Generating...</> : <><IconSparkle /> Generate flashcards</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function FlashcardsPage() {
  const { courses } = useCourses();
  const [sets, setSets] = useState<FlashcardSetSummary[]>([]);
  const [activeSet, setActiveSet] = useState<FlashcardSetDetail | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  function loadSets() {
    setLoading(true);
    listFlashcardSets().then(setSets).catch(() => {}).finally(() => setLoading(false));
  }

  useEffect(() => { loadSets(); }, []);

  async function openSet(id: number) {
    const detail = await getFlashcardSet(id);
    setActiveSet(detail);
  }

  async function handleDelete(id: number) {
    await deleteFlashcardSet(id);
    loadSets();
  }

  if (activeSet) {
    return (
      <div className="flex h-screen bg-[#f4f6fa]">
        <AppSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AppTopBar />
          <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
            <StudySession set={activeSet} onBack={() => setActiveSet(null)} />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Dashboard" />
      <div className="flex">
        <AppSidebar />
        <main className="flex-1 p-4 md:p-8 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">Flashcards</h1>
              <p className="text-sm text-gray-500 mt-0.5">AI-generated flashcards from your course notes</p>
            </div>
            <button onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#023e8a] text-white text-sm font-semibold hover:bg-[#03045E]">
              <IconPlus /> Create flashcards
            </button>
          </div>

          {/* Sets grid */}
          {loading ? (
            <div className="text-center py-12">
              <div className="w-6 h-6 border-2 border-[#023e8a] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-sm text-gray-400">Loading flashcard sets...</p>
            </div>
          ) : sets.length === 0 ? (
            <div className="rounded-2xl bg-white border border-gray-100 p-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#023e8a]/10 flex items-center justify-center mx-auto mb-4">
                <IconCards />
              </div>
              <h2 className="text-lg font-bold text-gray-900 mb-1">No flashcard sets yet</h2>
              <p className="text-sm text-gray-500 mb-4">Generate flashcards from your course notes to start studying.</p>
              <button onClick={() => setShowModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#023e8a] text-white text-sm font-semibold">
                <IconSparkle /> Create your first set
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sets.map((s, i) => {
                const course = courses.find(c => c.id === s.course_id);
                const color = COLORS[i % COLORS.length];
                return (
                  <div key={s.id} className="rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md hover:border-[#A5E6F3] transition-all overflow-hidden group">
                    <div className="h-2" style={{ background: color }} />
                    <div className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color }}>{course?.code || 'Course'}</span>
                        <button onClick={(e) => { e.stopPropagation(); handleDelete(s.id); }}
                          className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-opacity">
                          <IconTrash />
                        </button>
                      </div>
                      <h3 className="text-sm font-bold text-gray-900 mb-1 line-clamp-2">{s.title}</h3>
                      <p className="text-[11px] text-gray-400 mb-4">
                        {s.card_count} cards · {new Date(s.created_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}
                      </p>
                      <button onClick={() => openSet(s.id)}
                        className="w-full h-10 rounded-xl border-2 border-gray-200 text-sm font-semibold text-[#023e8a] hover:bg-[#023e8a]/5 inline-flex items-center justify-center gap-1.5 transition-colors">
                        Study now <IconChevron />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {showModal && (
            <GenerateModal courses={courses} onClose={() => setShowModal(false)} onGenerated={loadSets} />
          )}
        </main>
      </div>
    </div>
  );
}
