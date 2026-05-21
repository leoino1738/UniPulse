import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AppTopBar from '../components/AppTopBar';
import AppSidebar from '../components/AppSidebar';
import { useCourses, useCourseMaterials } from '../hooks/useCourses';
import { generateNotesForMaterial } from '../services/notes-service';

// ─── Static demo data ─────────────────────────────────────────────────────────

interface Note {
  id: string;
  title: string;
  classCode: string;
  classColor: string;
  classBg: string;
  preview: string;
  body: string;
  edited: string;
  createdLabel: string;
  linkedMaterial?: string;
  summary: string;
  keyPoints: string[];
}

const NOTES: Note[] = [
  {
    id: '1',
    title: "Dijkstra's shortest paths — walkthrough",
    classCode: 'COMP2123',
    classColor: '#023e8a',
    classBg: 'rgba(2,62,138,0.10)',
    preview:
      'Worked through SSSP on the example graph from class. Initialise distances to ∞, source = 0, repeatedly extract the min-distance vertex and relax its edges. Key invariant: once popped, distance is final…',
    edited: '2h ago',
    createdLabel: 'Apr 30, 2025',
    linkedMaterial: 'Lecture 8 — Graph algorithms.pdf',
    summary:
      "A walkthrough of Dijkstra's algorithm for single-source shortest paths on graphs with non-negative weights — covering the greedy invariant, the priority-queue based implementation, and complexity with binary vs. Fibonacci heaps. Includes a worked example tracing distance updates step-by-step.",
    keyPoints: [
      'Dijkstra requires non-negative edge weights — use Bellman-Ford otherwise.',
      'Greedy invariant: the vertex with the smallest tentative distance is finalised on pop.',
      'Complexity with a binary heap is O((V+E) log V).',
      'Worked example demonstrates relaxation order A → C → B → D with edge weights 4, 2, 1, 8, 3.',
      'Common mistake on the assignment: scanning instead of using a priority queue.',
    ],
    body: `<p><strong>Single-source shortest paths (SSSP)</strong> on a weighted graph with non-negative edges. Worked example uses the graph from <em>Lecture 8</em>.</p>
<h2>The algorithm in plain words</h2>
<p>Maintain a tentative distance from the source <code>s</code> to every other vertex. Repeatedly pick the unvisited vertex with the <strong>smallest</strong> tentative distance, mark it visited, and relax all its outgoing edges.</p>
<h3>Steps</h3>
<ol>
  <li>Initialise <code>dist[s] = 0</code> and <code>dist[v] = ∞</code> for every other v.</li>
  <li>Push all vertices into a min-priority queue keyed by <code>dist</code>.</li>
  <li>Pop the vertex <code>u</code> with smallest dist.</li>
  <li>For each edge <code>(u, v, w)</code>, if <code>dist[u] + w &lt; dist[v]</code>, update <code>dist[v]</code> and store predecessor.</li>
  <li>Repeat until the queue is empty.</li>
</ol>
<h3>Why it works</h3>
<ul>
  <li>Edges are <strong>non-negative</strong>, so once we pop <code>u</code> with the smallest known distance, no future relaxation can do better.</li>
  <li>This is the same invariant as the greedy proof we did in tute 7.</li>
  <li>For negative edges, use <em>Bellman-Ford</em> instead.</li>
</ul>
<h3>Complexity</h3>
<p>Using a binary heap PQ: <code>O((V + E) log V)</code>. With a Fibonacci heap: <code>O(E + V log V)</code>.</p>
<pre><code>dist[A] = 0
relax A→B (w=4): dist[B] = 4
relax A→C (w=2): dist[C] = 2
pop C  →  relax C→B (w=1): dist[B] = 3
                relax C→D (w=8): dist[D] = 10
pop B  →  relax B→D (w=3): dist[D] = 6
pop D  →  done.</code></pre>
<blockquote>Watch out: a wrong answer in the assignment usually comes from <strong>not</strong> using a min-priority queue (just scanning instead) — you'll still get the right answer but the complexity bound is off.</blockquote>`,
  },
  {
    id: '2',
    title: 'Polymorphism — overriding vs overloading',
    classCode: 'INFO1113',
    classColor: '#0099B8',
    classBg: 'rgba(0,153,184,0.12)',
    preview:
      "Override = same signature, runtime dispatch. Overload = same name, different params, resolved at compile time. Don't confuse with shadowing. Java uses dynamic dispatch on instance methods only…",
    edited: 'yesterday',
    createdLabel: 'Apr 29, 2025',
    linkedMaterial: 'Tute 5 starter code.docx',
    summary: 'Side-by-side of Java method overriding vs. overloading with a focus on dispatch semantics, common pitfalls with static methods, and worked tute examples.',
    keyPoints: [
      'Overriding = same signature, dynamic dispatch on instance methods.',
      'Overloading = same name, different parameter list, compile-time resolution.',
      'Static methods are hidden, not overridden — be careful.',
      'Use @Override to catch signature mistakes at compile time.',
    ],
    body: `<p><strong>Overriding</strong> and <strong>overloading</strong> are easy to mix up. Quick rules:</p>
<ul>
  <li><strong>Override:</strong> child class redefines a parent's method with the <em>same</em> signature. Resolved at runtime (dynamic dispatch).</li>
  <li><strong>Overload:</strong> same name, different parameter list, same class or subclass. Resolved at compile time.</li>
</ul>
<h3>Gotchas</h3>
<ul>
  <li>Static methods are <em>hidden</em>, not overridden.</li>
  <li>Use <code>@Override</code> to catch signature typos.</li>
</ul>`,
  },
  {
    id: '3',
    title: 'Indifference curves & MRS',
    classCode: 'ECON1001',
    classColor: '#7C3AED',
    classBg: 'rgba(124,58,237,0.12)',
    preview:
      'MRS = slope of the indifference curve = MUx / MUy. Convex curves → diminishing MRS. Budget line tangent to highest IC = consumer optimum…',
    edited: '2 days ago',
    createdLabel: 'Apr 27, 2025',
    summary: 'Consumer theory recap: indifference curves, MRS as the slope, and the tangency condition for the optimal bundle along the budget line.',
    keyPoints: [
      'MRS = MUx / MUy = slope of the indifference curve.',
      'Convex curves imply diminishing MRS.',
      'Optimum: budget line tangent to highest reachable IC.',
    ],
    body: `<p>Recap of consumer theory.</p>
<h3>MRS</h3>
<p>The marginal rate of substitution is the slope of the indifference curve: <code>MRS = MUx / MUy</code>. Convex curves give a diminishing MRS as x increases.</p>
<h3>Optimum</h3>
<p>Where the budget line is tangent to the highest reachable indifference curve.</p>`,
  },
  {
    id: '4',
    title: 'Lab 4 — Maximum likelihood estimators',
    classCode: 'STAT2011',
    classColor: '#D97706',
    classBg: 'rgba(217,119,6,0.12)',
    preview:
      'Set up the likelihood, take log, differentiate, set to zero. Worked example for Poisson(λ): MLE = sample mean. Checked second derivative for max. Variance via Fisher info next session…',
    edited: '3 days ago',
    createdLabel: 'Apr 26, 2025',
    linkedMaterial: 'Lab 4 brief.pdf',
    summary: 'Step-by-step MLE derivation with a Poisson worked example, including the second-derivative check and a forward pointer to Fisher information.',
    keyPoints: [
      'MLE recipe: write likelihood → log → differentiate → solve.',
      'Poisson(λ) MLE is the sample mean.',
      'Second derivative confirms a maximum.',
      'Variance via Fisher information (next session).',
    ],
    body: `<p>Standard MLE workflow with a Poisson example.</p>
<ol>
  <li>Write the likelihood <code>L(λ; x)</code>.</li>
  <li>Take <code>log L</code> for a cleaner derivative.</li>
  <li>Differentiate and set to zero.</li>
  <li>Check the second derivative for a maximum.</li>
</ol>
<p>For <code>X ~ Poisson(λ)</code>, the MLE is the sample mean <code>x̄</code>.</p>`,
  },
  {
    id: '5',
    title: 'Soundness vs validity',
    classCode: 'PHIL1012',
    classColor: '#059669',
    classBg: 'rgba(5,150,105,0.12)',
    preview:
      'Valid: if premises true then conclusion must be true. Sound: valid AND premises actually true. All sound arguments are valid; not vice versa. Counterexamples target validity, not soundness…',
    edited: 'Apr 28',
    createdLabel: 'Apr 25, 2025',
    summary: 'Distinction between validity and soundness, with the rule that counterexamples target validity (truth-preservation) and not soundness.',
    keyPoints: [
      'Valid = premises true → conclusion must be true.',
      'Sound = valid AND premises true.',
      'Counterexamples falsify validity, not soundness directly.',
    ],
    body: `<h3>Validity</h3>
<p>An argument is <strong>valid</strong> if it's impossible for all premises to be true and the conclusion false.</p>
<h3>Soundness</h3>
<p>A sound argument is valid <em>and</em> has all true premises.</p>`,
  },
];

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconPlus = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 5v14M5 12h14" /></svg>;
const IconSearch = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>;
const IconSparkle = () => <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l2.5 7.5L22 11l-7.5 2.5L12 21l-2.5-7.5L2 11l7.5-2.5z" /></svg>;
const IconChevronRight = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M9 5l7 7-7 7" /></svg>;
const IconChevronLeft = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M15 19l-7-7 7-7" /></svg>;
const IconCalendar = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>;
const IconFile = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>;
const IconShare = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /><path d="M16 6l-4-4-4 4" /><path d="M12 2v14" /></svg>;
const IconTrash = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14" /></svg>;
const IconArrowRight = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M5 12h14M13 5l7 7-7 7" /></svg>;
const IconRefresh = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>;
const IconExport = () => <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M7 10l5 5 5-5" /><path d="M12 15V3" /></svg>;
const IconNotesLg = () => <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></svg>;

const TBBold = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M7 5h7a3.5 3.5 0 0 1 0 7H7zM7 12h8.5a3.5 3.5 0 0 1 0 7H7z" /></svg>;
const TBItalic = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M19 4h-9M14 20H5M15 4L9 20" /></svg>;
const TBUnderline = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M6 4v8a6 6 0 0 0 12 0V4M4 20h16" /></svg>;
const TBStrike = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M4 12h16M16 6a4 4 0 0 0-4-2c-3 0-4 2-4 3.5C8 9 9 10 12 11M8 17a4 4 0 0 0 4 3c3 0 4-2 4-3.5 0-1-.5-2-1.5-2.5" /></svg>;
const TBBullet = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M9 6h12M9 12h12M9 18h12" /><circle cx="4" cy="6" r="1.2" fill="currentColor" /><circle cx="4" cy="12" r="1.2" fill="currentColor" /><circle cx="4" cy="18" r="1.2" fill="currentColor" /></svg>;
const TBNumbered = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M9 6h12M9 12h12M9 18h12M3 6h2M3 12h2M3 18h2" /></svg>;
const TBCode = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M9 18l-6-6 6-6M15 6l6 6-6 6" /></svg>;
const TBQuote = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M7 7h4v6H7zM13 7h4v6h-4zM7 17h4M13 17h4" /></svg>;
const TBLink = () => <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>;

// ─── Components ───────────────────────────────────────────────────────────────

function NoteRow({ note, active, onSelect }: { note: Note; active: boolean; onSelect: () => void }) {
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left p-3 rounded-xl border-l-[3px] transition-colors mb-0.5 flex flex-col gap-1.5 ${
        active ? 'border-[#023e8a] bg-[#023e8a]/[0.06]' : 'border-transparent hover:bg-gray-50'
      }`}
    >
      <div className="flex justify-between items-baseline gap-2">
        <span className="text-[13px] font-bold text-gray-900 truncate tracking-tight">{note.title}</span>
        <span className="text-[10.5px] text-gray-400 font-medium flex-shrink-0">{note.edited}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded-full" style={{ background: note.classBg, color: note.classColor }}>
          {note.classCode}
        </span>
        {note.linkedMaterial && <span className="text-[10.5px] text-gray-400">· {note.linkedMaterial.length > 22 ? 'Linked' : 'Linked to material'}</span>}
      </div>
      <p className="text-[11.5px] text-gray-500 leading-snug line-clamp-2">{note.preview}</p>
    </button>
  );
}

function FormatToolbar({ onCmd }: { onCmd: (cmd: string, arg?: string) => void }) {
  const btnClass = 'w-8 h-8 rounded-md text-gray-600 hover:bg-gray-100 hover:text-gray-900 flex items-center justify-center transition-colors';
  return (
    <div className="flex items-center gap-0.5 px-7 py-2 border-y border-gray-100 bg-gray-50/40 flex-wrap">
      <select
        onChange={e => {
          const map: Record<string, string> = { Paragraph: 'p', 'Heading 1': 'h1', 'Heading 2': 'h2', 'Heading 3': 'h3' };
          onCmd('formatBlock', map[e.target.value]);
          e.target.value = 'Paragraph';
        }}
        className="h-7 px-2 pr-6 text-[12.5px] font-semibold text-gray-600 bg-transparent rounded-md hover:bg-gray-100 outline-none cursor-pointer"
      >
        <option>Paragraph</option><option>Heading 1</option><option>Heading 2</option><option>Heading 3</option>
      </select>
      <div className="w-px h-4 bg-gray-300 mx-1.5" />
      <button className={btnClass} onClick={() => onCmd('bold')} title="Bold"><TBBold /></button>
      <button className={btnClass} onClick={() => onCmd('italic')} title="Italic"><TBItalic /></button>
      <button className={btnClass} onClick={() => onCmd('underline')} title="Underline"><TBUnderline /></button>
      <button className={btnClass} onClick={() => onCmd('strikeThrough')} title="Strikethrough"><TBStrike /></button>
      <div className="w-px h-4 bg-gray-300 mx-1.5" />
      <button className={btnClass} onClick={() => onCmd('insertUnorderedList')} title="Bullet list"><TBBullet /></button>
      <button className={btnClass} onClick={() => onCmd('insertOrderedList')} title="Numbered list"><TBNumbered /></button>
      <button className={btnClass} onClick={() => onCmd('formatBlock', 'pre')} title="Code block"><TBCode /></button>
      <button className={btnClass} onClick={() => onCmd('formatBlock', 'blockquote')} title="Quote"><TBQuote /></button>
      <div className="w-px h-4 bg-gray-300 mx-1.5" />
      <button
        className={btnClass}
        onClick={() => {
          const url = prompt('Link URL');
          if (url) onCmd('createLink', url);
        }}
        title="Link"
      >
        <TBLink />
      </button>
    </div>
  );
}

function AIPanel({ note, collapsed, onToggle, onAskTutor }: { note: Note; collapsed: boolean; onToggle: () => void; onAskTutor: () => void }) {
  if (collapsed) {
    return (
      <aside className="border-l border-gray-100 bg-white flex flex-col items-center py-4 gap-3 w-14 flex-shrink-0">
        <button onClick={onToggle} className="w-9 h-9 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a] text-gray-500 flex items-center justify-center"><IconChevronLeft /></button>
        <div className="text-[10px] font-bold tracking-[0.16em] text-gray-400 uppercase" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>AI Summary</div>
      </aside>
    );
  }
  return (
    <aside className="w-[340px] flex-shrink-0 border-l border-gray-100 bg-white flex flex-col">
      <div className="flex items-center justify-between px-5 pt-4 pb-1">
        <h3 className="font-extrabold text-[15px] tracking-tight inline-flex items-center gap-2">
          <span className="text-[#023e8a]"><IconSparkle /></span>
          AI summary
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold tracking-widest uppercase text-[#023e8a]" style={{ background: 'linear-gradient(135deg, rgba(3,4,94,0.08), rgba(0,106,163,0.10))' }}>
            Auto
          </span>
        </h3>
        <button onClick={onToggle} className="w-8 h-8 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a] text-gray-500 flex items-center justify-center"><IconChevronRight /></button>
      </div>

      <div
        className="mx-5 mt-3 mb-4 rounded-xl px-5 py-4 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #03045E 0%, #006AA3 60%, #0099B8 100%)' }}
      >
        <div className="absolute -right-5 -top-7 w-36 h-36 rounded-full opacity-30 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #A5E6F3, transparent 60%)' }} />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-widest uppercase text-white/65 mb-2">
            <IconSparkle /> Summary
          </span>
          <p className="text-[13.5px] leading-relaxed text-white/95" style={{ textWrap: 'pretty' as const }}>{note.summary}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5">
        <p className="text-[10.5px] font-bold tracking-widest text-gray-400 uppercase mb-2.5">Key points</p>
        <div className="space-y-1.5">
          {note.keyPoints.map((p, i) => (
            <div key={i} className="flex items-start gap-2.5 p-3 border border-gray-100 rounded-xl">
              <span className="w-5.5 h-5.5 rounded-md bg-[#023e8a]/10 text-[#023e8a] font-extrabold text-[11px] flex items-center justify-center flex-shrink-0" style={{ width: 22, height: 22 }}>
                {i + 1}
              </span>
              <span className="text-[13px] leading-snug text-gray-700">{p}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-100 p-4 space-y-2 bg-white">
        <button
          onClick={onAskTutor}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-white font-semibold text-[13px] text-left hover:brightness-110 transition-all"
          style={{ background: 'linear-gradient(135deg, #03045E, #023e8a 60%, #006AA3)' }}
        >
          <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center flex-shrink-0"><IconSparkle /></span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold">Ask AI Tutor about this note</span>
            <span className="block text-[11px] font-medium text-white/80">Open chat with this note as context</span>
          </span>
          <IconArrowRight />
        </button>
        <div className="flex gap-1.5">
          <button className="flex-1 h-9 px-3 rounded-lg border border-gray-200 hover:border-gray-300 text-[11.5px] font-semibold text-gray-600 inline-flex items-center justify-center gap-1.5">
            <IconRefresh /> Regenerate
          </button>
          <button className="flex-1 h-9 px-3 rounded-lg border border-gray-200 hover:border-gray-300 text-[11.5px] font-semibold text-gray-600 inline-flex items-center justify-center gap-1.5">
            <IconExport /> Export
          </button>
        </div>
      </div>
    </aside>
  );
}

function EmptyEditor({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-8 flex-1">
      <div className="w-18 h-18 rounded-2xl flex items-center justify-center text-white mb-4" style={{ width: 72, height: 72, background: 'linear-gradient(135deg, #03045E, #023e8a 60%, #006AA3)' }}>
        <IconNotesLg />
      </div>
      <h2 className="text-[22px] font-extrabold tracking-tight text-gray-900">Select a note to start</h2>
      <p className="text-[13.5px] text-gray-500 max-w-sm mx-auto leading-relaxed mt-1.5 mb-5">
        Pick one from the list on the left, or start a fresh note. Your work autosaves and the AI Tutor will summarise it as you write.
      </p>
      <div className="flex gap-2">
        <button className="h-9 px-4 rounded-lg border border-gray-200 hover:border-gray-300 text-[13px] font-semibold text-gray-700">Browse notes</button>
        <button
          onClick={onNew}
          className="h-9 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-[13px] font-semibold inline-flex items-center gap-2"
        >
          <IconPlus /> New note
        </button>
      </div>
    </div>
  );
}

function GenerateModal({
  onClose,
  onGenerate,
  isGenerating,
  error,
}: {
  onClose: () => void;
  onGenerate: (courseId: number, materialId: number) => void;
  isGenerating: boolean;
  error: string | null;
}) {
  const { courses } = useCourses();
  const [selCourseId, setSelCourseId] = useState<number | null>(null);
  const { materials } = useCourseMaterials(selCourseId);
  const [selMaterialId, setSelMaterialId] = useState<number | null>(null);

  const ready = selCourseId !== null && selMaterialId !== null && !isGenerating;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative z-10">
        <h2 className="text-[18px] font-extrabold tracking-tight mb-1">Generate AI Study Notes</h2>
        <p className="text-[13px] text-gray-500 mb-5">
          Select a processed course material to generate structured notes with headings, key terms, and summaries.
        </p>

        <div className="space-y-3">
          <div>
            <label className="text-[11.5px] font-bold text-gray-600 uppercase tracking-wider block mb-1.5">Course</label>
            <select
              className="w-full h-10 px-3 border border-gray-200 rounded-lg text-[13px] text-gray-900 bg-white"
              value={selCourseId ?? ''}
              onChange={e => { setSelCourseId(Number(e.target.value) || null); setSelMaterialId(null); }}
            >
              <option value="">Select a course…</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-[11.5px] font-bold text-gray-600 uppercase tracking-wider block mb-1.5">Material</label>
            <select
              className="w-full h-10 px-3 border border-gray-200 rounded-lg text-[13px] text-gray-900 bg-white disabled:opacity-50"
              value={selMaterialId ?? ''}
              onChange={e => setSelMaterialId(Number(e.target.value) || null)}
              disabled={!selCourseId}
            >
              <option value="">Select a material…</option>
              {materials.filter(m => m.processing_status === 'completed').map(m =>
                <option key={m.id} value={m.id}>{m.title}</option>
              )}
            </select>
            {selCourseId && materials.length > 0 && materials.filter(m => m.processing_status === 'completed').length === 0 && (
              <p className="text-[11.5px] text-amber-600 mt-1">No completed materials found — upload and process a file first.</p>
            )}
          </div>
        </div>

        {error && (
          <p className="text-[12px] text-red-600 mt-3 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
        )}

        <div className="flex gap-2 mt-5">
          <button onClick={onClose} className="flex-1 h-10 rounded-lg border border-gray-200 text-[13px] font-semibold text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={() => selCourseId && selMaterialId && onGenerate(selCourseId, selMaterialId)}
            disabled={!ready}
            className="flex-1 h-10 rounded-lg bg-[#023e8a] hover:bg-[#03045E] disabled:opacity-50 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            {isGenerating ? <><IconRefresh /> Generating…</> : <><IconSparkle /> Generate</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NotesPage() {
  const navigate = useNavigate();

  const [notes, setNotes] = useState<Note[]>(NOTES);
  const [selectedId, setSelectedId] = useState<string | null>('1');
  const [isNewNote, setIsNewNote] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'alpha'>('recent');
  const [search, setSearch] = useState('');
  const [aiCollapsed, setAiCollapsed] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const visibleNotes = useMemo(() => {
    let list = notes.filter(
      (n: Note) =>
        (classFilter === 'all' || n.classCode === classFilter) &&
        (search === '' || n.title.toLowerCase().includes(search.toLowerCase()) || n.preview.toLowerCase().includes(search.toLowerCase()))
    );
    if (sortBy === 'alpha') list = [...list].sort((a: Note, b: Note) => a.title.localeCompare(b.title));
    return list;
  }, [notes, classFilter, sortBy, search]);

  const note = isNewNote ? null : (notes.find((n: Note) => n.id === selectedId) ?? null);

  const openNewNote = () => { setIsNewNote(true); setSelectedId(null); setNewTitle(''); };
  const selectNote = (id: string) => { setSelectedId(id); setIsNewNote(false); };

  const saveNewNote = () => {
    const bodyEl = document.getElementById('notes-editor-body');
    const body = bodyEl?.innerHTML ?? '';
    const preview = (bodyEl as HTMLElement | null)?.innerText?.slice(0, 180) ?? '';
    const title = newTitle.trim() || 'Untitled note';
    const id = Date.now().toString();
    const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const newNote: Note = {
      id, title,
      classCode: '', classColor: '#023e8a', classBg: 'rgba(2,62,138,0.10)',
      preview, body,
      edited: 'just now', createdLabel: today,
      summary: '', keyPoints: [],
    };
    setNotes((prev: Note[]) => [newNote, ...prev]);
    setIsNewNote(false);
    setSelectedId(id);
    setNewTitle('');
  };

  const handleGenerate = async (courseId: number, materialId: number) => {
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const result = await generateNotesForMaterial(courseId, materialId);
      const body = result.sections
        .map(s => `<h2>${s.heading}</h2><p>${s.summary}</p><p><em>Key terms: ${s.key_terms.join(', ')}</em></p>`)
        .join('\n');
      const id = `gen-${result.material_id}`;
      const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const generated: Note = {
        id, title: result.material_title,
        classCode: '', classColor: '#023e8a', classBg: 'rgba(2,62,138,0.10)',
        preview: result.sections[0]?.summary?.slice(0, 180) ?? '',
        body, edited: 'just now', createdLabel: today,
        linkedMaterial: result.material_title,
        summary: result.sections.map(s => s.summary).join(' '),
        keyPoints: result.key_concepts,
      };
      setNotes((prev: Note[]) => {
        const idx = prev.findIndex((n: Note) => n.id === id);
        if (idx >= 0) { const next = [...prev]; next[idx] = generated; return next; }
        return [generated, ...prev];
      });
      setShowGenerateModal(false);
      setIsNewNote(false);
      setSelectedId(id);
    } catch {
      setGenerateError('Failed to generate notes. Make sure the material has been fully processed.');
    } finally {
      setIsGenerating(false);
    }
  };

  const runCmd = (cmd: string, arg?: string) => {
    document.execCommand(cmd, false, arg);
    document.getElementById('notes-editor-body')?.focus();
  };

  return (
    <div className="min-h-screen text-gray-900 overflow-hidden" style={{ backgroundColor: '#f8f9fa', height: '100vh' }}>
      <AppTopBar activePage="Notes" />

      <div className="flex" style={{ height: 'calc(100vh - 64px)' }}>
        <AppSidebar />

        <main className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center justify-between px-7 py-4 border-b border-gray-100 bg-white flex-shrink-0">
            <div>
              <h1 className="text-[22px] font-extrabold tracking-tight">Notes</h1>
              <p className="text-[12px] text-gray-500 mt-0.5">{notes.length} notes · last synced 2 min ago</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowGenerateModal(true)}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a] text-gray-700 text-[13px] font-semibold transition-colors"
              >
                <IconSparkle /> Generate from material
              </button>
              <button
                onClick={openNewNote}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-[13px] font-semibold transition-colors"
              >
                <IconPlus /> New Note
              </button>
            </div>
          </div>

          <div className="flex flex-1 min-h-0">
            {/* Notes list */}
            <section className="w-[340px] flex-shrink-0 border-r border-gray-100 bg-white flex flex-col">
              <div className="p-3.5 border-b border-gray-100 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 px-3 h-9 bg-gray-50 border border-gray-200 rounded-lg text-gray-400">
                  <IconSearch />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search notes…"
                    className="flex-1 bg-transparent outline-none text-[13px] text-gray-900 placeholder-gray-400"
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    value={classFilter}
                    onChange={e => setClassFilter(e.target.value)}
                    className="flex-1 h-8 px-2.5 pr-7 border border-gray-200 rounded-lg text-[12px] font-semibold text-gray-600 bg-white cursor-pointer"
                  >
                    <option value="all">All classes</option>
                    {Array.from(new Set(notes.map((n: Note) => n.classCode).filter(Boolean))).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value as 'recent' | 'alpha')}
                    className="flex-1 h-8 px-2.5 pr-7 border border-gray-200 rounded-lg text-[12px] font-semibold text-gray-600 bg-white cursor-pointer"
                  >
                    <option value="recent">Most recent</option>
                    <option value="alpha">Alphabetical</option>
                  </select>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-2">
                {visibleNotes.length === 0 ? (
                  <p className="text-center text-xs text-gray-400 py-8">No notes match your filters</p>
                ) : (
                  visibleNotes.map(n => (
                    <NoteRow key={n.id} note={n} active={!isNewNote && selectedId === n.id} onSelect={() => selectNote(n.id)} />
                  ))
                )}
              </div>
            </section>

            {/* Editor */}
            <section className="flex-1 bg-white flex flex-col min-w-0">
              {isNewNote ? (
                <>
                  <div className="flex items-center gap-3 flex-wrap px-7 py-3 border-b border-gray-100">
                    <span className="text-[11.5px] text-gray-400 font-medium">New note — start typing below</span>
                    <div className="flex-1" />
                    <button
                      type="button"
                      onClick={saveNewNote}
                      className="h-7 px-3 rounded-md bg-[#023e8a] hover:bg-[#03045E] text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      Save
                    </button>
                    <button type="button" className="h-7 w-7 rounded-md text-red-600 hover:bg-red-50 inline-flex items-center justify-center" onClick={() => setIsNewNote(false)}><IconTrash /></button>
                  </div>
                  <input
                    autoFocus
                    value={newTitle}
                    onChange={(e: { target: HTMLInputElement }) => setNewTitle(e.target.value)}
                    onKeyDown={(e: { key: string; preventDefault(): void }) => { if (e.key === 'Tab') { e.preventDefault(); document.getElementById('notes-editor-body')?.focus(); } }}
                    placeholder="Untitled note"
                    className="px-7 pt-5 pb-2 text-[30px] font-extrabold tracking-tight leading-tight outline-none bg-transparent border-0 w-full"
                  />
                  <FormatToolbar onCmd={runCmd} />
                  <div
                    id="notes-editor-body"
                    contentEditable
                    suppressContentEditableWarning
                    className="flex-1 overflow-y-auto px-7 py-6 outline-none text-[15px] leading-relaxed text-gray-800 [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:mt-6 [&_h2]:mb-2.5 [&_h2]:text-gray-900 [&_h3]:text-[17px] [&_h3]:font-bold [&_h3]:tracking-tight [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-gray-900 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3.5 [&_li]:my-1 [&_code]:bg-gray-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[13.5px] [&_code]:text-[#023e8a] [&_code]:font-mono [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:px-4 [&_pre]:py-3.5 [&_pre]:rounded-xl [&_pre]:my-3.5 [&_pre]:overflow-x-auto [&_pre]:text-[13px] [&_pre]:font-mono [&_pre_code]:bg-transparent [&_pre_code]:text-inherit [&_pre_code]:px-0 [&_blockquote]:border-l-[3px] [&_blockquote]:border-[#023e8a] [&_blockquote]:pl-3.5 [&_blockquote]:my-3.5 [&_blockquote]:italic [&_blockquote]:text-gray-500 [&_strong]:font-bold [&_strong]:text-gray-900"
                  />
                  <div className="flex items-center justify-between px-7 py-2.5 border-t border-gray-100 bg-gray-50/40 text-[11.5px] text-gray-400 font-medium">
                    <span className="inline-flex items-center gap-1.5 text-green-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-600" /> Ready to save
                    </span>
                    <span>New note</span>
                  </div>
                </>
              ) : !note ? (
                <EmptyEditor onNew={openNewNote} />
              ) : (
                <>
                  <div className="flex items-center gap-3 flex-wrap px-7 py-3 border-b border-gray-100">
                    <span
                      className="h-7 px-2.5 rounded-full text-[11px] font-bold tracking-wider inline-flex items-center"
                      style={{ background: note.classBg, color: note.classColor }}
                    >
                      {note.classCode}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-gray-500 font-medium">
                      <IconCalendar /> Created {note.createdLabel}
                    </span>
                    {note.linkedMaterial && (
                      <>
                        <span className="w-px h-3.5 bg-gray-300" />
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-gray-500 font-medium">
                          <IconFile /> Linked to <a className="text-[#023e8a] font-semibold hover:underline cursor-pointer">{note.linkedMaterial}</a>
                        </span>
                      </>
                    )}
                    <div className="flex-1" />
                    <button className="h-7 px-2.5 rounded-md text-[11.5px] font-semibold text-gray-600 hover:bg-gray-100 inline-flex items-center gap-1.5">
                      <IconShare /> Share
                    </button>
                    <button className="h-7 w-7 rounded-md text-red-600 hover:bg-red-50 inline-flex items-center justify-center"><IconTrash /></button>
                  </div>

                  <input
                    key={note.id}
                    defaultValue={note.title}
                    placeholder="Untitled note"
                    className="px-7 pt-5 pb-2 text-[30px] font-extrabold tracking-tight leading-tight outline-none bg-transparent border-0 w-full"
                  />

                  <FormatToolbar onCmd={runCmd} />

                  <div
                    id="notes-editor-body"
                    key={`body-${note.id}`}
                    contentEditable
                    suppressContentEditableWarning
                    dangerouslySetInnerHTML={{ __html: note.body }}
                    className="flex-1 overflow-y-auto px-7 py-6 outline-none text-[15px] leading-relaxed text-gray-800 [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:mt-6 [&_h2]:mb-2.5 [&_h2]:text-gray-900 [&_h3]:text-[17px] [&_h3]:font-bold [&_h3]:tracking-tight [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-gray-900 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3.5 [&_li]:my-1 [&_code]:bg-gray-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[13.5px] [&_code]:text-[#023e8a] [&_code]:font-mono [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:px-4 [&_pre]:py-3.5 [&_pre]:rounded-xl [&_pre]:my-3.5 [&_pre]:overflow-x-auto [&_pre]:text-[13px] [&_pre]:font-mono [&_pre_code]:bg-transparent [&_pre_code]:text-inherit [&_pre_code]:px-0 [&_blockquote]:border-l-[3px] [&_blockquote]:border-[#023e8a] [&_blockquote]:pl-3.5 [&_blockquote]:my-3.5 [&_blockquote]:italic [&_blockquote]:text-gray-500 [&_strong]:font-bold [&_strong]:text-gray-900"
                  />

                  <div className="flex items-center justify-between px-7 py-2.5 border-t border-gray-100 bg-gray-50/40 text-[11.5px] text-gray-400 font-medium">
                    <span className="inline-flex items-center gap-1.5 text-green-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-600" /> Saved · just now
                    </span>
                    <span>Last edited {note.edited} · 482 words · 4 min read</span>
                  </div>
                </>
              )}
            </section>

            {note && (
              <AIPanel
                note={note}
                collapsed={aiCollapsed}
                onToggle={() => setAiCollapsed(v => !v)}
                onAskTutor={() => navigate('/ai-tutor', { state: { noteId: note.id, noteTitle: note.title } })}
              />
            )}
          </div>
        </main>
      </div>

      {showGenerateModal && (
        <GenerateModal
          onClose={() => { setShowGenerateModal(false); setGenerateError(null); }}
          onGenerate={handleGenerate}
          isGenerating={isGenerating}
          error={generateError}
        />
      )}
    </div>
  );
}