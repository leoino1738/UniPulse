import 'katex/dist/katex.min.css';
import { InlineMath, BlockMath } from 'react-katex';

interface MathRendererProps {
  content: string;
}

/**
 * Renders text containing LaTeX math notation.
 * Supports:
 *   - Inline math:  $...$  or \(...\)
 *   - Block math:   $$...$$ or \[...\]
 */
export default function MathRenderer({ content }: MathRendererProps) {
  const parts = parseLatex(content);

  return (
    <span>
      {parts.map((part, i) => {
        if (part.type === 'inline-math') {
          return (
            <InlineMath
              key={i}
              math={part.content}
              renderError={(_err: Error) => <span className="text-red-400 text-xs">{part.content}</span>}
            />
          );
        }
        if (part.type === 'block-math') {
          return (
            <BlockMath
              key={i}
              math={part.content}
              renderError={(_err: Error) => <pre className="text-red-400 text-xs">{part.content}</pre>}
            />
          );
        }
        return <span key={i}>{part.content}</span>;
      })}
    </span>
  );
}

type Part =
  | { type: 'text'; content: string }
  | { type: 'inline-math'; content: string }
  | { type: 'block-math'; content: string };

function parseLatex(text: string): Part[] {
  const parts: Part[] = [];
  // Match $$...$$ first (block), then $...$ (inline)
  const regex = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([^)]+?)\\\)/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // Text before this match
    if (match.index > lastIndex) {
      parts.push({ type: 'text', content: text.slice(lastIndex, match.index) });
    }

    if (match[1] !== undefined || match[2] !== undefined) {
      // Block math: $$...$$ or \[...\]
      parts.push({ type: 'block-math', content: match[1] ?? match[2] });
    } else {
      // Inline math: $...$ or \(...\)
      parts.push({ type: 'inline-math', content: match[3] ?? match[4] });
    }

    lastIndex = regex.lastIndex;
  }

  // Remaining text
  if (lastIndex < text.length) {
    parts.push({ type: 'text', content: text.slice(lastIndex) });
  }

  return parts;
}