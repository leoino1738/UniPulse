import MathRenderer from '../components/MathRenderer';

const TEST_CASES = [
  {
    label: 'Fractions',
    content: 'The quadratic formula is $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$',
  },
  {
    label: 'Integrals',
    content: 'The integral $\\int_0^\\infty e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}$',
  },
  {
    label: 'Block integral',
    content: '$$\\int_a^b f(x)\\,dx = F(b) - F(a)$$',
  },
  {
    label: 'Matrix',
    content: '$$\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} \\begin{pmatrix} x \\\\ y \\end{pmatrix} = \\begin{pmatrix} ax+by \\\\ cx+dy \\end{pmatrix}$$',
  },
  {
    label: 'Greek letters',
    content: 'Common Greek letters: $\\alpha, \\beta, \\gamma, \\delta, \\epsilon, \\theta, \\lambda, \\mu, \\pi, \\sigma, \\phi, \\omega$',
  },
  {
    label: 'Summation',
    content: '$$\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}$$',
  },
  {
    label: 'Limits',
    content: '$\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1$',
  },
  {
    label: 'Mixed text and math',
    content: "Einstein's mass-energy equivalence $E = mc^2$ changed physics forever.",
  },
];

export default function MathTestPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">LaTeX Math Rendering</h1>
        <p className="text-gray-500 text-sm mb-8">Testing KaTeX integration with common STEM notation</p>

        <div className="space-y-4">
          {TEST_CASES.map((tc) => (
            <div key={tc.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                {tc.label}
              </p>
              <div className="text-gray-900 text-sm leading-relaxed">
                <MathRenderer content={tc.content} />
              </div>
              <details className="mt-3">
                <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">
                  Raw input
                </summary>
                <pre className="mt-2 text-xs bg-gray-50 rounded p-2 overflow-x-auto text-gray-600">
                  {tc.content}
                </pre>
              </details>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}