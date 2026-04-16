import { useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProcessingStatusBadge from '../components/ProcessingStatusBadge';
import { useProcessingStatus } from '../hooks/useProcessingStatus';
import { ProcessingStatus } from '../services/content-service';

// ─── Demo data (static — shows all 4 states for Alit to see the design) ───────

const DEMO_MATERIALS: {
  id: number;
  title: string;
  fileType: string;
  status: ProcessingStatus;
  updatedAt: string;
  errorMessage: string | null;
}[] = [
  { id: 1, title: 'Week 1 Lecture Slides',  fileType: 'PPTX', status: 'pending',    updatedAt: '2 minutes ago', errorMessage: null },
  { id: 2, title: 'Week 2 Reading — Ch. 4', fileType: 'PDF',  status: 'processing', updatedAt: 'Just now',      errorMessage: null },
  { id: 3, title: 'Tutorial Recording',     fileType: 'MP4',  status: 'completed',  updatedAt: '10 minutes ago',errorMessage: null },
  { id: 4, title: 'Week 3 Assignment Brief', fileType: 'PDF', status: 'failed',     updatedAt: '5 minutes ago', errorMessage: 'Could not extract text — file may be scanned or password-protected.' },
];

const FILE_TYPE_COLORS: Record<string, string> = {
  PDF:  'bg-red-100 text-red-700',
  PPTX: 'bg-orange-100 text-orange-700',
  MP4:  'bg-purple-100 text-purple-700',
  MP3:  'bg-blue-100 text-blue-700',
  WAV:  'bg-blue-100 text-blue-700',
};

// ─── Live polling demo section ────────────────────────────────────────────────

function LiveStatusChecker() {
  const [inputValue, setInputValue] = useState('');
  const [materialId, setMaterialId] = useState<number | null>(null);
  const { status, title, errorMessage, isLoading } = useProcessingStatus(materialId);

  function handleCheck() {
    const id = parseInt(inputValue, 10);
    if (!isNaN(id) && id > 0) setMaterialId(id);
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
      <p className="text-xs font-semibold tracking-widest text-[#023e8a] uppercase mb-2">Live Demo</p>
      <h2 className="text-xl font-bold text-gray-900 mb-1">Check a Real Material</h2>
      <p className="text-sm text-gray-500 mb-6">
        Enter a material ID from the database to poll its live processing status.
      </p>

      <div className="flex gap-3 mb-6">
        <input
          type="number"
          min="1"
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCheck()}
          placeholder="Material ID (e.g. 1)"
          className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#023e8a]/30 focus:border-[#023e8a] transition-colors"
        />
        <button
          onClick={handleCheck}
          className="px-5 py-2.5 bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold rounded-lg transition-colors duration-150 active:scale-[0.97]"
        >
          Check
        </button>
      </div>

      {materialId !== null && (
        <div className="border border-gray-100 rounded-xl p-4 bg-gray-50">
          {isLoading && status === null ? (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <svg className="w-4 h-4 animate-spin text-[#023e8a]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" d="M12 2a10 10 0 1 0 10 10" />
              </svg>
              Fetching status for material #{materialId}...
            </div>
          ) : status ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-900">{title ?? `Material #${materialId}`}</p>
                <ProcessingStatusBadge status={status} size="sm" />
              </div>
              <ProcessingStatusBadge status={status} size="lg" />
              {status === 'failed' && errorMessage && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                  {errorMessage}
                </p>
              )}
              {status !== 'completed' && status !== 'failed' && (
                <p className="text-xs text-gray-400">Polling every 4 seconds — updates automatically.</p>
              )}
            </div>
          ) : (
            <p className="text-sm text-red-500">Material #{materialId} not found or access denied.</p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MaterialsPage() {
  return (
    <div className="min-h-screen w-full text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <Navbar />

      {/* ── Header ──────────────────────────────────────────────── */}
      <section className="py-12 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs font-semibold tracking-widest text-[#023e8a] uppercase mb-2">Course Materials</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3">Processing Status</h1>
          <p className="text-gray-500 max-w-xl">
            After uploading a file, UniPulse extracts and analyses the content in the background.
            Track the progress of each material below.
          </p>
        </div>
      </section>

      {/* ── Status states reference ──────────────────────────────── */}
      <section className="px-4 sm:px-6 pb-8">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Processing States</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-2">
            {(['pending', 'processing', 'completed', 'failed'] as ProcessingStatus[]).map(s => (
              <ProcessingStatusBadge key={s} status={s} size="lg" />
            ))}
          </div>
        </div>
      </section>

      {/* ── Demo material cards ──────────────────────────────────── */}
      <section className="px-4 sm:px-6 pb-12">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Example Materials</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {DEMO_MATERIALS.map(m => (
              <div key={m.id} className="card-hover bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate">{m.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Updated {m.updatedAt}</p>
                  </div>
                  <span className={`flex-shrink-0 text-xs font-bold px-2 py-0.5 rounded-md ${FILE_TYPE_COLORS[m.fileType] ?? 'bg-gray-100 text-gray-600'}`}>
                    {m.fileType}
                  </span>
                </div>

                <ProcessingStatusBadge status={m.status} size="lg" />

                {m.status === 'failed' && m.errorMessage && (
                  <p className="mt-3 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                    {m.errorMessage}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Live status checker ──────────────────────────────────── */}
      <section className="px-4 sm:px-6 pb-16">
        <div className="max-w-2xl mx-auto">
          <LiveStatusChecker />
        </div>
      </section>

      <Footer />
    </div>
  );
}
