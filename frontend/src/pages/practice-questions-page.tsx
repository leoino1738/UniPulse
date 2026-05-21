import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppTopBar from '../components/AppTopBar';
import { useCourses } from '../hooks/useCourses';
import {
  generateQuestions,
  getAttemptHistory,
  getCourseMaterials,
  submitAttempt,
} from '../services/course-service';
import type {
  AttemptHistoryItem,
  AttemptResponse,
  Course,
  CourseMaterial,
  GeneratedQuestion,
} from '../services/course-service';

const CLASS_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#64748b'];

type Status = 'not' | 'prog' | 'done';
type Format = 'short' | 'long' | 'mix';

interface PracticeSet {
  id: string;
  title: string;
  classCode: string;
  classColor: string;
  classBg: string;
  format: Format;
  source: string;
  minutes: number;
  questionCount: number;
  status: Status;
  questions: GeneratedQuestion[];
}

const IconPlus = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>;
const IconChevronDown = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>;
const IconCalendar = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>;
const IconSettings = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="12" cy="12" r="3" /><path strokeLinecap="round" d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" /></svg>;
const IconClock = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" d="M12 7v5l3 2" /></svg>;
const IconList = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h10" /></svg>;
const IconFile = () => <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path strokeLinecap="round" d="M14 2v6h6" /></svg>;
const IconSparkle = () => <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l2.5 7.5L22 11l-7.5 2.5L12 21l-2.5-7.5L2 11l7.5-2.5z" /></svg>;
const IconArrowRight = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" d="M5 12h14M13 6l6 6-6 6" /></svg>;
const IconRetry = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M3 12a9 9 0 1 0 3-6.7" /><path strokeLinecap="round" d="M3 4v5h5" /></svg>;
const IconClose = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" /></svg>;
const IconUploadLg = () => <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>;

function Sidebar({ courses, isLoading, onSelect }: { courses: Course[]; isLoading: boolean; onSelect: (id: number) => void }) {
  return (
    <aside className="w-72 flex-shrink-0 border-r border-gray-100 bg-white">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">My Classes</p>
          <button className="text-[#023e8a] hover:bg-[#023e8a]/10 px-2 py-1 rounded text-xs font-semibold flex items-center gap-1"><IconPlus /> Add</button>
        </div>
        <div className="space-y-1.5">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-14 rounded-lg bg-gray-100 animate-pulse" />)
          ) : courses.length === 0 ? (
            <p className="text-xs text-gray-400 px-2 py-3">No classes yet</p>
          ) : (
            courses.map((c, i) => {
              const color = CLASS_COLORS[i % CLASS_COLORS.length];
              return (
                <button key={c.id} onClick={() => onSelect(c.id)} className="w-full flex items-stretch rounded-lg overflow-hidden hover:bg-gray-50 text-left group transition-colors">
                  <span className="w-1 flex-shrink-0" style={{ background: color }} />
                  <div className="flex-1 py-2 pl-3 pr-2 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{c.code}</p>
                    <p className="text-xs text-gray-500 truncate">{c.name}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
        <button className="mt-4 w-full flex items-center justify-between px-2 py-2 text-xs font-semibold tracking-widest text-gray-400 uppercase hover:text-gray-600">
          <span>Semester 1 · 2025</span><IconChevronDown />
        </button>
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
          <Link to="/calendar" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm"><IconCalendar /> Calendar</Link>
          <Link to="/settings" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-gray-600 text-sm"><IconSettings /> Settings</Link>
        </div>
      </div>
    </aside>
  );
}

function FormatPill({ format, size = 'md' }: { format: Format; size?: 'sm' | 'md' }) {
  const cls = format === 'short' ? 'bg-sky-100 text-sky-700' : format === 'long' ? 'bg-violet-100 text-violet-700' : 'bg-emerald-100 text-emerald-700';
  const txt = format === 'short' ? 'Short answer' : format === 'long' ? 'Long answer' : 'Mix';
  const label = size === 'md' ? `${txt} answer` : txt;
  const padding = size === 'md' ? 'px-2.5 py-0.5' : 'px-1.5 py-px';
  const fs = size === 'md' ? 'text-[10.5px]' : 'text-[9.5px]';
  return <span className={`inline-flex items-center font-bold uppercase tracking-wider rounded-full ${padding} ${fs} ${cls}`}>{label}</span>;
}

function ChipRow<T extends string>({ label, options, value, onChange }: { label: string; options: { v: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400">{label}</span>
      <div className="flex gap-1.5">
        {options.map(o => (
          <button key={o.v} onClick={() => onChange(o.v)} className={`px-3 py-1.5 rounded-full text-[12.5px] font-semibold border transition-colors ${value === o.v ? 'bg-[#023e8a] text-white border-[#023e8a]' : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'}`}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

function PracticeCard({ set, onStart }: { set: PracticeSet; onStart: () => void }) {
  return (
    <article onClick={onStart} className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5 flex flex-col gap-3 hover:shadow-md transition-shadow cursor-pointer">
      <div className="flex items-center gap-2">
        <span className="text-[10.5px] font-bold tracking-wider px-2 py-0.5 rounded-full" style={{ background: set.classBg, color: set.classColor }}>{set.classCode}</span>
        <FormatPill format={set.format} />
      </div>
      <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-400 font-medium"><IconFile /> From {set.source}</span>
      <h3 className="text-[15.5px] font-bold text-gray-900 leading-snug">{set.title}</h3>
      <div className="flex items-center gap-4 text-[12px] text-gray-500 font-medium mt-auto pt-1">
        <span className="inline-flex items-center gap-1.5"><IconClock /> {set.minutes} min</span>
        <span className="inline-flex items-center gap-1.5"><IconList /> {set.questionCount} questions</span>
      </div>
    </article>
  );
}

// ─── Active Session (wired to real API) ──────────────────────────────────────

function ActiveSession({
  questions,
  onFinish,
}: {
  questions: GeneratedQuestion[];
  onFinish: (score: number) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [feedback, setFeedback] = useState<AttemptResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scores, setScores] = useState<number[]>([]);

  const q = questions[idx];
  const isMC = q.question_type === 'multiple_choice' && Array.isArray(q.options) && q.options.length > 0;
  const isEssay = q.question_type === 'essay';
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const wordCount = answer.trim() === '' ? 0 : answer.trim().split(/\s+/).length;
  const progress = ((idx + 1) / questions.length) * 100;
  const wordStatus = isEssay
    ? wordCount > 350 ? { txt: 'Getting long', cls: 'text-amber-700' } :
      wordCount >= 100 ? { txt: 'Good length',  cls: 'text-green-600' } :
      wordCount > 0   ? { txt: 'Keep writing',  cls: 'text-sky-600' } :
                        { txt: 'Aim for 150–300 words', cls: 'text-gray-400' }
    : wordCount > 60 ? { txt: 'Trim it down', cls: 'text-amber-700' } :
      wordCount > 0  ? { txt: 'On track',     cls: 'text-green-600' } :
                       { txt: 'Keep it brief', cls: 'text-gray-400' };

  async function handleSubmit() {
    const submitAnswer = isMC ? (selectedOption ?? '') : answer;
    if (!submitAnswer.trim() || isSubmitting) return;
    setIsSubmitting(true);

    if (isMC) {
      const answerLetter = submitAnswer.trim().charAt(0).toUpperCase();
      const correctLetter = q.correct_answer.trim().charAt(0).toUpperCase();
      const isCorrect = answerLetter === correctLetter;
      const localFeedback: AttemptResponse = {
        id: 0,
        score: isCorrect ? 1.0 : 0.0,
        feedback: isCorrect ? 'Correct!' : `Incorrect. The correct answer is ${q.correct_answer}.`,
        correct_answer: q.correct_answer,
        explanation: q.explanation ?? null,
      };
      setFeedback(localFeedback);
      setScores(prev => [...prev, isCorrect ? 1.0 : 0.0]);
      setSubmitted(true);
      setIsSubmitting(false);
      submitAttempt({ question_id: q.id, answer_text: submitAnswer }).catch(() => {});
      return;
    }

    try {
      const result = await submitAttempt({ question_id: q.id, answer_text: submitAnswer });
      setFeedback(result);
      setScores(prev => [...prev, result.score ?? 0]);
    } catch {
      setFeedback({
        id: 0,
        score: null,
        feedback: null,
        correct_answer: q.correct_answer,
        explanation: q.explanation ?? null,
      });
    }
    setSubmitted(true);
    setIsSubmitting(false);
  }

  function handleNext() {
    if (idx + 1 >= questions.length) {
      const avg = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      onFinish(Math.round(avg * 100));
    } else {
      setIdx(i => i + 1);
      setAnswer('');
      setSelectedOption(null);
      setSubmitted(false);
      setFeedback(null);
    }
  }

  function handleSkip() {
    if (idx + 1 >= questions.length) {
      const avg = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      onFinish(Math.round(avg * 100));
    } else {
      setIdx(i => i + 1);
      setAnswer('');
      setSelectedOption(null);
      setSubmitted(false);
      setFeedback(null);
    }
  }

  const scoreColor =
    (feedback?.score ?? 0) >= 0.8 ? 'bg-green-100 text-green-700' :
    (feedback?.score ?? 0) >= 0.5 ? 'bg-amber-100 text-amber-700' :
                                     'bg-red-100 text-red-700';

  function getOptionStyle(opt: string, optIdx: number) {
    if (!submitted) {
      return selectedOption === opt
        ? 'border-[#023e8a] bg-[#023e8a]/5 text-[#023e8a]'
        : 'border-gray-200 bg-white text-gray-800 hover:border-[#023e8a]/40';
    }
    const optLetter = String.fromCharCode(65 + optIdx);
    const isCorrect = feedback?.correct_answer?.trim().toUpperCase() === optLetter;
    const wasSelected = selectedOption === opt;
    if (isCorrect) return 'border-green-500 bg-green-50 text-green-800';
    if (wasSelected && !isCorrect) return 'border-red-400 bg-red-50 text-red-700';
    return 'border-gray-200 bg-white text-gray-400';
  }

  return (
    <section className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden">
      <div className="h-1 bg-gray-100">
        <div className="h-full bg-[#023e8a] transition-all" style={{ width: `${progress}%` }} />
      </div>
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-bold tracking-wider px-2 py-0.5 rounded-full" style={{ background: 'rgba(2,62,138,0.10)', color: '#023e8a' }}>
              {q.source_material_title}
            </span>
            <span className="text-[12px] text-gray-500 font-medium">Question {idx + 1} of {questions.length}</span>
          </div>
          <span className={`inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full ${isMC ? 'bg-purple-100 text-purple-700' : isEssay ? 'bg-violet-100 text-violet-700' : 'bg-sky-100 text-sky-700'}`}>
            {isMC ? 'Multiple choice' : isEssay ? 'Long answer' : 'Short answer'}
          </span>
        </div>

        <p className="text-[16px] text-gray-900 leading-relaxed mb-4">{q.question_text}</p>

        {!submitted ? (
          <>
            {isMC ? (
              <div className="space-y-2.5 mb-5">
                {q.options!.map((opt, i) => (
                  <button key={i} onClick={() => setSelectedOption(opt)}
                    className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${getOptionStyle(opt, i)}`}>
                    <span className="font-bold mr-2">{String.fromCharCode(65 + i)}.</span>{opt.replace(/^[A-D]\.\s*/, '')}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-3">
                  {isEssay ? 'Suggested length · 150–300 words' : 'Suggested length · 1–3 sentences'}
                </p>
                <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
                  <textarea
                    value={answer}
                    onChange={e => setAnswer(e.target.value)}
                    placeholder={isEssay ? 'Write a detailed response covering all key points. The AI Tutor will score and give structured feedback…' : 'Type your answer here. The AI Tutor will score it and give specific feedback…'}
                    className="w-full px-4 py-3 outline-none resize-none text-sm leading-relaxed text-gray-900"
                    style={{ minHeight: isEssay ? 200 : 100 }}
                  />
                  <div className="flex items-center px-4 py-2 border-t border-gray-100 bg-gray-50/60">
                    <div className="flex items-center gap-3 text-[11px] font-semibold text-gray-500">
                      <span><b className="text-gray-900 font-bold">{wordCount}</b> words</span>
                      <span className="w-px h-3 bg-gray-300" />
                      <span className={wordStatus.cls}>{wordStatus.txt}</span>
                    </div>
                  </div>
                </div>
              </>
            )}
            <div className="flex items-center justify-between mt-5 pt-5 border-t border-gray-100">
              <button onClick={handleSkip} className="text-[13px] font-semibold text-gray-500 hover:text-gray-700 inline-flex items-center gap-1.5">
                Skip <IconArrowRight />
              </button>
              <button
                onClick={handleSubmit}
                disabled={isMC ? !selectedOption || isSubmitting : !answer.trim() || isSubmitting}
                className="bg-[#023e8a] hover:bg-[#03045E] text-white font-semibold text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Scoring…' : 'Submit answer'} <IconArrowRight />
              </button>
            </div>
          </>
        ) : (
          <>
            {isMC && (
              <div className="space-y-2.5 mb-4">
                {q.options!.map((opt, i) => {
                  const optLetter = String.fromCharCode(65 + i);
                  const correctLetter = feedback?.correct_answer?.trim().toUpperCase() ?? '';
                  return (
                    <div key={i} className={`w-full px-4 py-3 rounded-xl border-2 text-sm font-medium ${getOptionStyle(opt, i)}`}>
                      <span className="font-bold mr-2">{optLetter}.</span>{opt.replace(/^[A-D]\.\s*/, '')}
                      {correctLetter === optLetter && (
                        <span className="ml-2 text-[11px] font-bold text-green-600">✓ Correct</span>
                      )}
                      {selectedOption === opt && correctLetter !== optLetter && (
                        <span className="ml-2 text-[11px] font-bold text-red-500">✗ Your answer</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {feedback && (
              <div className="rounded-xl p-4 border border-[#023e8a]/15 mb-4" style={{ background: 'linear-gradient(135deg,rgba(3,4,94,0.04),rgba(0,106,163,0.04))' }}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-6 h-6 rounded-md bg-gradient-to-br from-[#03045E] to-[#006AA3] text-white flex items-center justify-center">
                    <IconSparkle />
                  </span>
                  <p className="text-[13px] font-bold text-[#023e8a]">AI Tutor feedback</p>
                  {feedback.score !== null && (
                    <span className={`ml-auto text-[12px] font-bold px-2 py-0.5 rounded-full ${scoreColor}`}>
                      {Math.round((feedback.score ?? 0) * 100)}%
                    </span>
                  )}
                </div>
                <p className="text-[13.5px] leading-relaxed text-slate-600">{feedback.feedback}</p>
                {!isMC && (
                  <p className="text-[12px] text-gray-500 mt-2 pt-2 border-t border-[#023e8a]/10">
                    <span className="font-semibold">Model answer:</span> {feedback.correct_answer}
                  </p>
                )}
                {q.explanation && (
                  <p className="text-[12px] text-gray-500 mt-2 pt-2 border-t border-[#023e8a]/10">
                    <span className="font-semibold">Explanation:</span> {q.explanation}
                  </p>
                )}
              </div>
            )}
            <div className="flex items-center justify-end mt-4 pt-4 border-t border-gray-100">
              <button
                onClick={handleNext}
                className="bg-[#023e8a] hover:bg-[#03045E] text-white font-semibold text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                {idx + 1 >= questions.length ? 'See results' : 'Next question'} <IconArrowRight />
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}



function PastSets({ sets, onRetake }: { sets: PracticeSet[]; onRetake: (s: PracticeSet) => void }) {
  const completed = sets.filter(s => s.status === 'done');
  return (
    <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[15px] font-bold text-gray-900">Past practice sets</h3>
      </div>
      {completed.length === 0 ? (
        <p className="text-xs text-gray-400 text-center py-6">No completed sets yet — finish a session to see your history.</p>
      ) : (
        <div className="space-y-2.5">
          {completed.map((p, i) => {
            const tone = { bg: 'bg-green-50', fg: 'text-green-700' };
            return (
              <div key={i} className="flex items-center gap-3">
                <div className={"w-12 h-12 rounded-lg flex flex-col items-center justify-center flex-shrink-0 " + tone.bg + " " + tone.fg}>
                  <span className="text-sm font-extrabold leading-none">{p.questionCount}q</span>
                  <span className="text-[8px] font-bold tracking-wider mt-0.5 opacity-80">DONE</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-semibold text-gray-900 truncate">{p.title}</p>
                  <p className="text-[11px] text-gray-500 inline-flex items-center gap-1.5 mt-0.5">
                    <span className="font-semibold text-gray-600">{p.classCode}</span>
                    <FormatPill format={p.format} size="sm" />
                  </p>
                </div>
                <button onClick={() => onRetake(p)} title="Retake" className="w-8 h-8 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a] text-gray-500 flex items-center justify-center flex-shrink-0 transition-colors"><IconRetry /></button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ─── Results Modal (wired to real score) ─────────────────────────────────────

function ResultsModal({
  score,
  onClose,
  onRetry,
}: {
  score: number;
  onClose: () => void;
  onRetry: () => void;
}) {
  const headline =
    score >= 80 ? 'Great work!' :
    score >= 60 ? 'Solid attempt — a few gaps' :
                  'Keep practising!';

  return (
    <div onClick={onClose} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="relative px-5 pt-5 pb-4 text-white text-center" style={{ background: 'linear-gradient(135deg,#03045E 0%,#023e8a 60%,#006AA3 100%)' }}>
          <button onClick={onClose} className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center"><IconClose /></button>
          <div className="relative w-24 h-24 mx-auto">
            <svg width="96" height="96" viewBox="0 0 96 96" className="-rotate-90">
              <circle cx="48" cy="48" r="40" stroke="rgba(255,255,255,0.18)" strokeWidth="8" fill="none" />
              <circle cx="48" cy="48" r="40" stroke="#A5E6F3" strokeWidth="8" fill="none" strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 40}
                strokeDashoffset={2 * Math.PI * 40 * (1 - score / 100)} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold">{score}%</span>
              <span className="text-[9px] font-semibold tracking-widest opacity-70 uppercase">Score</span>
            </div>
          </div>
          <h2 className="text-lg font-extrabold mt-2">{headline}</h2>
          <p className="text-[12px] opacity-80 mt-0.5">Short answer practice session</p>
        </div>
        <div className="px-5 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-200 text-[13px] font-semibold text-gray-700 hover:bg-white">Done</button>
          <button onClick={onRetry} className="px-4 py-2 rounded-xl bg-[#023e8a] hover:bg-[#03045E] text-white text-[13px] font-semibold inline-flex items-center gap-1.5">
            Retry <IconArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Create Modal (wired to real API) ────────────────────────────────────────

function CreateModal({
  courses,
  onClose,
  onGenerated,
}: {
  courses: Course[];
  onClose: () => void;
  onGenerated: (questions: GeneratedQuestion[], meta: { courseId: number; materialTitle: string; format: 'short' | 'long' | 'mix' }) => void;
}) {
  const [courseId, setCourseId] = useState<number | ''>(courses[0]?.id ?? '');
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [materialId, setMaterialId] = useState<number | ''>('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [format, setFormat] = useState<'short' | 'long' | 'mix'>('short');
  const [modalTab, setModalTab] = useState<'generate' | 'upload'>('generate');
  const [examFile, setExamFile] = useState<File | null>(null);
  const [examTitle, setExamTitle] = useState('');
  const [count, setCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const selectedMaterial = typeof materialId === 'number'
    ? materials.find((m: CourseMaterial) => m.id === materialId)
    : undefined;
  const selectedIsReady = selectedMaterial?.processing_status === 'completed';

  useEffect(() => {
    if (!courseId) return;
    setError('');
    getCourseMaterials(Number(courseId))
      .then(mats => {
        setMaterials(mats);
        const firstCompleted = mats.find(m => m.processing_status === 'completed');
        setMaterialId(firstCompleted?.id ?? '');
      })
      .catch(() => setError('Failed to load course materials. Please try again.'));
  }, [courseId]);

  async function handleGenerate() {
    if (!courseId || !materialId) {
      setError('Please select a course and material.');
      return;
    }
    setGenerating(true);
    setError('');
    try {
      const res = await generateQuestions({
        course_id: Number(courseId),
        source_material_id: Number(materialId),
        count,
        difficulty,
        question_types: format === 'short' ? ['short_answer'] : format === 'long' ? ['essay'] : ['short_answer', 'essay'],
      });
      onGenerated(res.questions, { courseId: Number(courseId), materialTitle: selectedMaterial?.title ?? 'Uploaded file', format });
      onClose();
    } catch {
      setError('Failed to generate questions. Make sure the material has been processed.');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div onClick={onClose} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-start justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-xl font-extrabold text-gray-900">Create a practice set</h2>
            <div className="flex gap-1 mt-3 bg-gray-100 rounded-lg p-1 w-fit">
              <button onClick={() => setModalTab('generate')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${modalTab === 'generate' ? 'bg-white text-[#023e8a] shadow-sm' : 'text-gray-500'}`}>
                AI Generate
              </button>
              <button onClick={() => setModalTab('upload')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${modalTab === 'upload' ? 'bg-white text-[#023e8a] shadow-sm' : 'text-gray-500'}`}>
                Upload past exam
              </button>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-gray-500 flex-shrink-0"><IconClose /></button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {modalTab === 'upload' ? (
            <div className="space-y-4">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Exam title</p>
                <input value={examTitle} onChange={e => setExamTitle(e.target.value)} placeholder="e.g. COMP2123 Mid-semester exam 2024"
                  className="w-full h-10 px-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/20" />
              </div>
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Exam file</p>
                <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${examFile ? 'border-[#023e8a] bg-[#023e8a]/5' : 'border-gray-200 hover:border-[#023e8a]/50 bg-gray-50'}`}>
                  <input type="file" accept=".pdf,.docx" className="hidden" onChange={e => setExamFile(e.target.files?.[0] ?? null)} />
                  {examFile ? (
                    <div className="text-center"><p className="text-sm font-semibold text-[#023e8a]">{examFile.name}</p><p className="text-xs text-gray-400 mt-1">{(examFile.size/1024).toFixed(0)} KB · click to change</p></div>
                  ) : (
                    <div className="text-center"><p className="text-sm font-semibold text-gray-700">Drop exam PDF here or click to upload</p><p className="text-xs text-gray-400 mt-1">PDF or DOCX</p></div>
                  )}
                </label>
              </div>
              <p className="text-xs text-gray-400">The AI will analyse the exam structure and generate similar practice questions tailored to your exam style.</p>
            </div>
          ) : (<>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Class</p>
              <select
                value={courseId}
                onChange={e => setCourseId(Number(e.target.value))}
                className="w-full h-10 px-3 border border-gray-200 rounded-xl text-sm text-gray-900 bg-white"
              >
                {courses.length === 0
                  ? <option>No classes yet</option>
                  : courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
              </select>
            </div>
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Difficulty</p>
              <select
                value={difficulty}
                onChange={e => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="w-full h-10 px-3 border border-gray-200 rounded-xl text-sm text-gray-900 bg-white"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Source material</p>
            {materials.length === 0 ? (
              <p className="text-sm text-gray-400 border border-gray-200 rounded-xl px-3 py-2.5">
                {courseId ? 'No materials found for this course. Upload a file first.' : 'Select a class first.'}
              </p>
            ) : (
              <select
                value={materialId}
                onChange={e => setMaterialId(Number(e.target.value))}
                className="w-full h-10 px-3 border border-gray-200 rounded-xl text-sm text-gray-900 bg-white"
              >
                {materialId === '' && <option value="">— select a material —</option>}
                {materials.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.title}{m.processing_status !== 'completed' ? ` (${m.processing_status})` : ''}
                  </option>
                ))}
              </select>
            )}
            {materialId !== '' && !selectedIsReady && (
              <p className="text-[11.5px] text-amber-600 mt-1.5">This file is still being processed — generation will be available once complete.</p>
            )}
          </div>

          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Question count</p>
            <div className="flex gap-2">
              {[3, 5, 8, 10].map(n => (
                <button key={n} onClick={() => setCount(n)} className={`flex-1 h-10 rounded-xl text-sm font-bold border transition-colors ${count === n ? 'bg-[#023e8a]/10 border-[#023e8a] text-[#023e8a]' : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'}`}>{n}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-widest text-gray-400 mb-2">Format</p>
            <div className="flex gap-2">
              {([['short', 'Short answer'], ['long', 'Long answer'], ['mix', 'Mix']] as const).map(([v, label]) => (
                <button key={v} onClick={() => setFormat(v)} className={`flex-1 h-10 rounded-xl text-sm font-bold border transition-colors ${format === v ? 'bg-[#023e8a]/10 border-[#023e8a] text-[#023e8a]' : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'}`}>{label}</button>
              ))}
            </div>
          </div>

          </>)}
          {error && <p className="text-sm text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#023e8a]"><IconSparkle /> Generated by AI Tutor · ~30s</span>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-200 text-[13px] font-semibold text-gray-700 hover:bg-white">Cancel</button>
            <button
              onClick={modalTab === 'upload' ? () => alert('Past exam upload coming soon — your exam will be processed and used to generate targeted practice questions.') : handleGenerate}
              disabled={modalTab === 'upload' ? !examFile || !examTitle : generating || !materialId || !selectedIsReady}
              className="px-4 py-2 rounded-xl bg-[#023e8a] hover:bg-[#03045E] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {generating ? 'Generating…' : <><IconSparkle /> Generate set</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PracticeQuestionsPage() {
  const navigate = useNavigate();
  const { courses, isLoading: coursesLoading } = useCourses();
  const [statusFilter, setStatusFilter] = useState<'all' | Status>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | Format>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [showEmpty, setShowEmpty] = useState(false);

  // Live session state — persisted to sessionStorage so navigation doesn't wipe them
  const [generatedQuestions, setGeneratedQuestions] = useState<GeneratedQuestion[]>(() => {
    try { const s = sessionStorage.getItem('practice_questions'); return s ? JSON.parse(s) : []; } catch { return []; }
  });
  const [generatedSets, setGeneratedSets] = useState<PracticeSet[]>(() => {
    try { const s = sessionStorage.getItem('practice_sets'); return s ? JSON.parse(s) : []; } catch { return []; }
  });
  const [sessionKey, setSessionKey] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [finalScore, setFinalScore] = useState(0);

  useEffect(() => { sessionStorage.setItem('practice_questions', JSON.stringify(generatedQuestions)); }, [generatedQuestions]);
  useEffect(() => { sessionStorage.setItem('practice_sets', JSON.stringify(generatedSets)); }, [generatedSets]);

  const visibleSets = useMemo(() => generatedSets.filter(s =>
    (statusFilter === 'all' || s.status === statusFilter) &&
    (formatFilter === 'all' || s.format === formatFilter) &&
    (classFilter === 'all' || s.classCode === classFilter)
  ), [generatedSets, statusFilter, formatFilter, classFilter]);

  function handleGenerated(questions: GeneratedQuestion[], meta: { courseId: number; materialTitle: string; format: 'short' | 'long' | 'mix' }) {
    const courseIdx = courses.findIndex((c: Course) => c.id === meta.courseId);
    const course = courses[courseIdx];
    const color = CLASS_COLORS[(courseIdx >= 0 ? courseIdx : 0) % CLASS_COLORS.length];
    const newSet: PracticeSet = {
      id: String(Date.now()),
      title: meta.materialTitle,
      classCode: course?.code ?? '—',
      classColor: color,
      classBg: color + '1a',
      format: meta.format,
      source: meta.materialTitle,
      minutes: Math.ceil(questions.length * 3),
      questionCount: questions.length,
      status: 'not',
      questions,
    };
    setGeneratedSets((prev: PracticeSet[]) => [newSet, ...prev]);
    setGeneratedQuestions(questions);
    setSessionKey(k => k + 1);
    setShowResults(false);
  }

  function handleFinish(score: number) {
    setFinalScore(score);
    setShowResults(true);
    // Mark the most recent set as done
    setGeneratedSets(prev => {
      const updated = [...prev];
      if (updated.length > 0) updated[0] = { ...updated[0], status: 'done' };
      return updated;
    });
  }

  function handleRetry() {
    setShowResults(false);
    setSessionKey(k => k + 1);
  }

  const hasSession = generatedQuestions.length > 0;

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Practice" />
      <div className="flex">
        <Sidebar courses={courses} isLoading={coursesLoading} onSelect={(id) => navigate('/classes', { state: { courseId: id } })} />
        <main className="flex-1 p-8 min-w-0">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900 leading-tight">Practice Questions</h1>
              <p className="text-[13.5px] text-gray-500 mt-1">Generate AI practice questions from your materials · get scored feedback on every answer</p>
            </div>
            <button onClick={() => setShowCreate(true)} className="bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold px-5 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors flex-shrink-0">
              <IconPlus /> Create Practice Set
            </button>
          </div>

          <div className="flex items-end justify-between mb-3">
            <h2 className="text-[17px] font-bold text-gray-900 inline-flex items-center gap-2">
              Your practice sets
              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-widest text-[#023e8a] bg-[#023e8a]/10 px-2 py-0.5 rounded-full"><IconSparkle /> Generated by AI Tutor</span>
            </h2>
            <span className="text-[12px] text-gray-500 font-medium">{visibleSets.length} ready to practice</span>
          </div>

          {showEmpty || visibleSets.length === 0 ? (
            <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#023e8a]/10 text-[#023e8a] flex items-center justify-center mx-auto mb-4"><IconUploadLg /></div>
              <h3 className="text-[18px] font-extrabold text-gray-900">No practice sets yet</h3>
              <p className="text-[13.5px] text-gray-500 mt-1.5 max-w-md mx-auto">Upload and process your lecture slides or PDF, then click "Create Practice Set" to generate questions.</p>
              <button onClick={() => { setShowEmpty(false); setShowCreate(true); }} className="mt-5 bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold px-5 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors"><IconPlus /> Create your first practice set</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
              {visibleSets.map((s: PracticeSet) => (
                <PracticeCard
                  key={s.id}
                  set={s}
                  onStart={() => {
                    setGeneratedQuestions(s.questions);
                    setSessionKey((k: number) => k + 1);
                    setShowResults(false);
                  }}
                />
              ))}
            </div>
          )}

          {hasSession && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-[17px] font-bold text-gray-900">
                    Active session · {generatedQuestions.length} questions
                  </h2>
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-widest text-[#023e8a] bg-[#023e8a]/10 px-2 py-0.5 rounded-full">
                    <IconSparkle /> AI generated
                  </span>
                </div>
                <ActiveSession
                  key={sessionKey}
                  questions={generatedQuestions}
                  onFinish={handleFinish}
                />
              </div>
              <PastSets sets={generatedSets} onRetake={(s) => { setGeneratedQuestions(s.questions); setSessionKey(k => k + 1); setShowResults(false); }} />
            </div>
          )}

          <p className="text-[12px] text-gray-400 mt-6">
            Showing {visibleSets.length} active set · 7 completed.{' '}
            <button onClick={() => setShowEmpty(v => !v)} className="text-[#023e8a] hover:underline font-semibold">{showEmpty ? '← Back to list' : 'Preview empty state →'}</button>
          </p>
        </main>
      </div>

      {showResults && (
        <ResultsModal
          score={finalScore}
          onClose={() => setShowResults(false)}
          onRetry={handleRetry}
        />
      )}
      {showCreate && (
        <CreateModal
          courses={courses}
          onClose={() => setShowCreate(false)}
          onGenerated={handleGenerated}
        />
      )}
    </div>
  );
}
