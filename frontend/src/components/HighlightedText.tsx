import { useState, useRef, useEffect } from 'react';
import type { InlineHighlight } from '../services/course-service';

const HIGHLIGHT_COLORS = [
  { bg: 'bg-yellow-100', border: 'border-yellow-300', text: 'text-yellow-900', dot: '#D97706' },
  { bg: 'bg-blue-100',   border: 'border-blue-300',   text: 'text-blue-900',   dot: '#023e8a' },
  { bg: 'bg-purple-100', border: 'border-purple-300', text: 'text-purple-900', dot: '#7C3AED' },
  { bg: 'bg-green-100',  border: 'border-green-300',  text: 'text-green-900',  dot: '#059669' },
];

interface Span {
  text: string;
  highlight: InlineHighlight | null;
  colorIndex: number;
}

function fuzzyFind(text: string, passage: string): number {
  const exact = text.toLowerCase().indexOf(passage.toLowerCase());
  if (exact !== -1) return exact;
  const normalised = passage.replace(/\s+/g, ' ').trim();
  const normText = text.replace(/\s+/g, ' ');
  const normIdx = normText.toLowerCase().indexOf(normalised.toLowerCase());
  if (normIdx !== -1) return normIdx;
  const words = normalised.split(' ').slice(0, 6).join(' ');
  if (words.length > 10) {
    const wordIdx = text.toLowerCase().indexOf(words.toLowerCase());
    if (wordIdx !== -1) return wordIdx;
  }
  return -1;
}

function buildSpans(text: string, highlights: InlineHighlight[]): Span[] {
  if (!highlights || highlights.length === 0) return [{ text, highlight: null, colorIndex: 0 }];
  interface Match { start: number; end: number; highlight: InlineHighlight; colorIndex: number; }
  const matches: Match[] = [];
  highlights.forEach((h, i) => {
    const idx = fuzzyFind(text, h.passage_text);
    if (idx === -1) return;
    const len = h.passage_text.replace(/\s+/g, ' ').trim().length;
    let end = idx + len;
    while (end < text.length && end < idx + len + 10 && text.slice(idx, end).replace(/\s+/g, ' ').length < len) end++;
    matches.push({ start: idx, end: Math.min(end, text.length), highlight: h, colorIndex: i % HIGHLIGHT_COLORS.length });
  });
  if (matches.length === 0) return [{ text, highlight: null, colorIndex: 0 }];
  matches.sort((a, b) => a.start - b.start);
  const noOverlap: Match[] = [];
  let lastEnd = 0;
  for (const m of matches) {
    if (m.start >= lastEnd) { noOverlap.push(m); lastEnd = m.end; }
  }
  const spans: Span[] = [];
  let pos = 0;
  for (const m of noOverlap) {
    if (m.start > pos) spans.push({ text: text.slice(pos, m.start), highlight: null, colorIndex: 0 });
    spans.push({ text: text.slice(m.start, m.end), highlight: m.highlight, colorIndex: m.colorIndex });
    pos = m.end;
  }
  if (pos < text.length) spans.push({ text: text.slice(pos), highlight: null, colorIndex: 0 });
  return spans;
}

function HighlightSpan({ span }: { span: Span }) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef<HTMLElement>(null);

  if (!span.highlight) return <span>{span.text}</span>;
  const color = HIGHLIGHT_COLORS[span.colorIndex];

  function handleEnter() {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      // Show above if enough space, else below
      const spaceAbove = rect.top;
      const tooltipH = 140;
      const top = spaceAbove > tooltipH + 8
        ? rect.top - tooltipH - 8
        : rect.bottom + 8;
      setPos({ top, left: Math.min(rect.left, window.innerWidth - 300) });
    }
    setShow(true);
  }

  return (
    <>
      <mark
        ref={ref as React.RefObject<HTMLElement>}
        className={`${color.bg} ${color.text} rounded px-0.5 cursor-pointer border-b-2 ${color.border}`}
        onMouseEnter={handleEnter}
        onMouseLeave={() => setShow(false)}
        onClick={() => setShow(s => !s)}
      >
        {span.text}
      </mark>
      {show && (
        <div
          className={`fixed z-[9999] w-72 rounded-xl border shadow-xl bg-white p-3 ${color.border}`}
          style={{ top: pos.top, left: pos.left, minWidth: 220 }}
          onMouseEnter={() => setShow(true)}
          onMouseLeave={() => setShow(false)}
        >
          <p className={`text-[11px] font-bold uppercase tracking-widest mb-1 ${color.text}`}>AI feedback</p>
          <p className="text-xs text-gray-700 leading-relaxed mb-2">{span.highlight.feedback}</p>
          {span.highlight.suggested_rewrite && (
            <div className={`rounded-lg p-2 ${color.bg}`}>
              <p className={`text-[10px] font-bold uppercase tracking-widest mb-0.5 ${color.text}`}>Suggested rewrite</p>
              <p className={`text-xs leading-relaxed italic ${color.text}`}>{span.highlight.suggested_rewrite}</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default function HighlightedText({ text, highlights }: { text: string; highlights: InlineHighlight[] }) {
  const spans = buildSpans(text, highlights);
  return (
    <p className="text-[13px] leading-relaxed text-gray-700 whitespace-pre-wrap">
      {spans.map((span, i) => <HighlightSpan key={i} span={span} />)}
    </p>
  );
}
