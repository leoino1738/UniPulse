import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AppTopBar from '../components/AppTopBar';
import AppSidebar from '../components/AppSidebar';
import FileUpload from '../components/FileUpload';
import { useCourses } from '../hooks/useCourses';
import { Course, CourseMaterial, getCourseMaterials } from '../services/course-service';
import LectureTimeline from '../components/LectureTimeline';

const CLASS_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#64748b'];

const FILE_TYPE_META: Record<string, { ext: string; module: string; tintBg: string; tintText: string }> = {
  pdf:               { ext: 'PDF',  module: 'PDF',        tintBg: '#DCEAF7', tintText: '#023e8a' },
  slides:            { ext: 'PPTX', module: 'Slides',     tintBg: '#EDE4FE', tintText: '#7C3AED' },
  lecture_recording: { ext: 'MP4',  module: 'Recording',  tintBg: '#EDE4FE', tintText: '#7C3AED' },
  tutorial:          { ext: 'PDF',  module: 'Tutorial',   tintBg: '#DBF2F7', tintText: '#0099B8' },
  worksheet:         { ext: 'DOCX', module: 'Assignment', tintBg: '#FCE9CB', tintText: '#D97706' },
};

function getMeta(fileType: string) {
  return FILE_TYPE_META[fileType] ?? { ext: fileType.toUpperCase(), module: 'Other', tintBg: '#E5E7EB', tintText: '#64748b' };
}

function timeAgo(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  if (hrs < 48) return 'yesterday';
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─── Icons ───────────────────────────────────────────────────────────────────

function IconUpload() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>; }
function IconSearch() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="m20 20-3.5-3.5" /></svg>; }
function IconSort()   { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7h18M6 12h12M10 17h4" /></svg>; }
function IconChevronDown() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconChevronDownSm() { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
function IconPlay()   { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 3l14 9-14 9V3z" /></svg>; }
function IconFolder() { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" /></svg>; }
function IconTrash()  { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>; }
function IconMore()   { return <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>; }
function IconCheck()  { return <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" /></svg>; }
function IconEdit()   { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>; }
function IconX()      { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>; }
function IconPlus()   { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconCalendar() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>; }
function IconSettings() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }

// ─── Status pill ─────────────────────────────────────────────────────────────

function FileStatusPill({ status, extra }: { status: CourseMaterial['processing_status']; extra?: string | null }) {
  if (status === 'completed') return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-green-700">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
      {extra || 'Ready'}
    </span>
  );
  if (status === 'processing') return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#023e8a]">
      <span className="relative flex w-1.5 h-1.5">
        <span className="absolute inset-0 rounded-full bg-[#023e8a] animate-ping opacity-70" />
        <span className="relative w-1.5 h-1.5 rounded-full bg-[#023e8a] block" />
      </span>
      {extra || 'Processing…'}
    </span>
  );
  if (status === 'pending') return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-500">
      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" d="M12 7v5l3 3" /></svg>
      {extra || 'Queued'}
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-600">
      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
      {extra || 'Failed'}
    </span>
  );
}

// ─── Continue-studying card ───────────────────────────────────────────────────

function ContinueCard({ material, course, colorIndex }: { material: CourseMaterial; course: Course; colorIndex: number }) {
  const color = CLASS_COLORS[colorIndex % CLASS_COLORS.length];
  const meta = getMeta(material.file_type);
  return (
    <button className="flex-shrink-0 w-64 text-left bg-white rounded-xl border border-gray-100 p-4 hover:border-[#A5E6F3] hover:shadow-sm transition-all">
      <div className="flex items-center gap-2 mb-3">
        <span className="w-1.5 h-4 rounded-full" style={{ background: color }} />
        <span className="text-[11px] font-bold tracking-wide truncate" style={{ color }}>{course.code}</span>
        <span className="ml-auto text-[10px] text-gray-400 flex-shrink-0">{timeAgo(material.created_at)}</span>
      </div>
      <p className="text-sm font-semibold text-gray-900 leading-snug line-clamp-2 mb-3 min-h-[2.5rem]">{material.title}</p>
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md" style={{ background: meta.tintBg, color: meta.tintText }}>
          {meta.module}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#023e8a]">
          <IconPlay /> Resume
        </span>
      </div>
    </button>
  );
}

// ─── Timeline Modal ──────────────────────────────────────────────────────────

function TimelineModal({ material, onClose }: { material: CourseMaterial; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-[#f8f9fa] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-gray-100">
          <div>
            <p className="text-[10px] font-semibold tracking-widest text-gray-400 uppercase">Lecture timeline</p>
            <h2 className="text-base font-bold text-gray-900 truncate max-w-sm">{material.title}</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-5">
          <LectureTimeline materialId={material.id} materialTitle={material.title} />
        </div>
      </div>
    </div>
  );
}

// ─── File row card ────────────────────────────────────────────────────────────

function FileCard({
  material, selected, onToggle, selectMode, onViewTimeline,
}: {
  material: CourseMaterial;
  selected: boolean;
  onToggle: (id: number) => void;
  selectMode: boolean;
  onViewTimeline?: (material: CourseMaterial) => void;
}) {
  const meta = getMeta(material.file_type);
  const isProcessing = material.processing_status === 'processing' || material.processing_status === 'pending';

  return (
    <div className={`group relative flex items-center gap-4 px-4 py-3.5 rounded-xl border transition-colors overflow-hidden
      ${selected ? 'bg-[#023e8a]/[0.04] border-[#023e8a]/40' : 'bg-white border-gray-100 hover:border-[#A5E6F3] hover:bg-[#A5E6F3]/[0.05]'}`}>

      {/* Processing shimmer */}
      {isProcessing && (
        <div aria-hidden className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, rgba(2,62,138,0.06) 50%, transparent 100%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.6s linear infinite',
          }} />
      )}

      {/* Checkbox */}
      <button
        onClick={(e) => { e.stopPropagation(); onToggle(material.id); }}
        className={`relative z-10 w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 border-2 transition-all
          ${selected ? 'bg-[#023e8a] border-[#023e8a] text-white' : 'border-gray-200 bg-white text-transparent hover:border-[#023e8a]'}
          ${selectMode || selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
        {selected && <IconCheck />}
      </button>

      {/* File type chip */}
      <div className="relative z-10 flex flex-col items-center justify-center w-12 h-14 rounded-lg flex-shrink-0"
        style={{ background: meta.tintBg }}>
        <span className="text-[11px] font-extrabold tracking-wider" style={{ color: meta.tintText }}>{meta.ext}</span>
      </div>

      {/* Title */}
      <div className="relative z-10 flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="text-sm font-semibold text-gray-900 truncate">{material.title}</p>
          <button className="text-gray-300 hover:text-[#023e8a] flex-shrink-0 opacity-0 group-hover:opacity-100">
            <IconEdit />
          </button>
        </div>
        <p className="text-xs text-gray-400 font-mono truncate">{material.file_type.replace('_', '-')}</p>
      </div>

      {/* Module type */}
      <div className="relative z-10 hidden md:flex items-center gap-1.5 flex-shrink-0 w-24">
        <span className="text-[11px] font-semibold text-gray-600">{meta.module}</span>
      </div>

      {/* Status */}
      <div className="relative z-10 hidden lg:block flex-shrink-0 w-36">
        <FileStatusPill status={material.processing_status} extra={material.error_message ?? undefined} />
      </div>

      {/* Time */}
      <div className="relative z-10 hidden md:block text-xs text-gray-400 flex-shrink-0 w-20 text-right">
        {timeAgo(material.created_at)}
      </div>

      {/* Hover actions */}
      <div className="relative z-10 flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <button className="text-[11px] font-semibold text-[#023e8a] hover:bg-[#023e8a]/5 px-2 py-1.5 rounded-md inline-flex items-center gap-1">
          <IconPlay /> Open
        </button>
        {material.file_type === 'lecture_recording' && material.processing_status === 'completed' && onViewTimeline && (
          <button onClick={() => onViewTimeline(material)}
            className="text-[11px] font-semibold text-[#7C3AED] hover:bg-[#7C3AED]/5 px-2 py-1.5 rounded-md inline-flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            Timeline
          </button>
        )}
        <button className="text-[11px] font-semibold text-gray-600 hover:bg-gray-50 px-2 py-1.5 rounded-md inline-flex items-center gap-1">
          <IconFolder /> Move
        </button>
        <button className="text-gray-400 hover:text-gray-700 hover:bg-gray-50 w-7 h-7 rounded-md flex items-center justify-center">
          <IconMore />
        </button>
      </div>
    </div>
  );
}

// ─── Filter chip ─────────────────────────────────────────────────────────────

function FilterChip({ label, active, onClick, count }: { label: string; active: boolean; onClick: () => void; count?: number }) {
  return (
    <button onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors
        ${active ? 'bg-[#023e8a] border-[#023e8a] text-white' : 'bg-white border-gray-200 text-gray-700 hover:border-[#023e8a] hover:text-[#023e8a]'}`}>
      {label}
      {count != null && (
        <span className={`text-[10px] font-bold px-1.5 py-0 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
          {count}
        </span>
      )}
    </button>
  );
}

// ─── Course section ───────────────────────────────────────────────────────────

function CourseSection({
  course, materials, colorIndex, defaultOpen, selected, onToggleSelect, onViewTimeline,
}: {
  course: Course;
  materials: CourseMaterial[];
  colorIndex: number;
  defaultOpen: boolean;
  selected: Set<number>;
  onToggleSelect: (id: number) => void;
  onViewTimeline?: (material: CourseMaterial) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [moduleFilter, setModuleFilter] = useState('All');
  const color = CLASS_COLORS[colorIndex % CLASS_COLORS.length];

  const counts = materials.reduce<Record<string, number>>((acc, m) => {
    const mod = getMeta(m.file_type).module;
    acc[mod] = (acc[mod] || 0) + 1;
    return acc;
  }, {});

  const filtered = moduleFilter === 'All' ? materials : materials.filter(m => getMeta(m.file_type).module === moduleFilter);
  const modules = [...new Set(materials.map(m => getMeta(m.file_type).module))];

  return (
    <section className="rounded-2xl bg-white border border-gray-100 mb-4">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-gray-50/50 rounded-t-2xl transition-colors">
        <span className="w-1 h-9 rounded-full flex-shrink-0" style={{ background: color }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-3">
            <p className="text-base font-bold text-gray-900">{course.code}</p>
            <p className="text-sm text-gray-500 truncate">{course.name}</p>
          </div>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {materials.length} files · {materials.filter(m => m.processing_status === 'completed').length} ready
          </p>
        </div>
        <span className="text-[11px] font-semibold text-gray-500 hidden sm:inline">{open ? 'Hide' : 'Show'}</span>
        <span className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}>
          <IconChevronDown />
        </span>
      </button>

      {open && (
        <div className="px-5 pb-5">
          <div className="flex flex-wrap items-center gap-2 mb-4 pb-4 border-b border-gray-100">
            <FilterChip label="All" count={materials.length} active={moduleFilter === 'All'} onClick={() => setModuleFilter('All')} />
            {modules.map(mod => (
              <FilterChip key={mod} label={mod} count={counts[mod]} active={moduleFilter === mod} onClick={() => setModuleFilter(mod)} />
            ))}
          </div>
          {filtered.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">No files match this filter</p>
          ) : (
            <div className="space-y-1.5">
              {filtered.map(m => (
                <FileCard key={m.id} material={m} selected={selected.has(m.id)} onToggle={onToggleSelect} selectMode={selected.size > 0} onViewTimeline={onViewTimeline} />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────

function EmptyState({ onUploadClick }: { onUploadClick: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[#023e8a]/10 flex items-center justify-center mb-4">
        <IconUpload />
      </div>
      <h2 className="text-lg font-bold text-gray-900 mb-1">No files yet</h2>
      <p className="text-sm text-gray-500 max-w-xs mb-6">Upload your first lecture recording, slides, or tutorial to get started.</p>
      <button
        onClick={onUploadClick}
        className="inline-flex items-center gap-2 bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold px-5 py-2.5 rounded-lg shadow-sm"
      >
        <IconUpload /> Upload your first file
      </button>
    </div>
  );
}

function UploadModal({
  courses,
  selectedCourseId,
  onSelectCourseId,
  onClose,
  onUploadComplete,
}: {
  courses: Course[];
  selectedCourseId: number | null;
  onSelectCourseId: (courseId: number | null) => void;
  onClose: () => void;
  onUploadComplete: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase">Upload</p>
            <h2 className="text-lg font-extrabold text-gray-900">Upload file to library</h2>
          </div>
          <button
            onClick={onClose}
            className="text-sm font-semibold text-gray-500 hover:text-gray-900 px-2 py-1 rounded-md hover:bg-gray-50"
          >
            Close
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold tracking-widest text-gray-400 uppercase mb-2">
              Course
            </label>
            <select
              value={selectedCourseId ?? ''}
              onChange={(e) => onSelectCourseId(e.target.value ? Number(e.target.value) : null)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-[#023e8a] focus:outline-none"
            >
              <option value="" disabled>
                Select a course
              </option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code} - {course.name}
                </option>
              ))}
            </select>
          </div>

          {selectedCourseId ? (
            <FileUpload
              courseId={selectedCourseId}
              onUploadComplete={() => {
                onUploadComplete();
                onClose();
              }}
            />
          ) : (
            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-8 text-center">
              <p className="text-sm font-semibold text-gray-700">Pick a course to start uploading.</p>
              <p className="text-xs text-gray-500 mt-1">
                Uploaded files will appear in that class's library and processing queue.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function LibraryPage() {
  useAuth();
  const { courses, isLoading: coursesLoading } = useCourses();
  const [allMaterials, setAllMaterials] = useState<Record<number, CourseMaterial[]>>({});
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [timelineMaterial, setTimelineMaterial] = useState<CourseMaterial | null>(null);
  const [sort, setSort] = useState('Recently uploaded');
  const [sortOpen, setSortOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadCourseId, setUploadCourseId] = useState<number | null>(null);

  function refreshMaterials() {
    if (courses.length === 0) return;
    setMaterialsLoading(true);
    Promise.all(courses.map(c => getCourseMaterials(c.id).then(mats => ({ id: c.id, mats }))))
      .then(results => {
        const map: Record<number, CourseMaterial[]> = {};
        results.forEach(({ id, mats }) => { map[id] = mats; });
        setAllMaterials(map);
      })
      .catch(() => {})
      .finally(() => setMaterialsLoading(false));
  }

  useEffect(() => {
    refreshMaterials();
  }, [courses]);

  useEffect(() => {
    if (uploadCourseId == null && courses.length > 0) {
      setUploadCourseId(courses[0].id);
    }
  }, [courses, uploadCourseId]);

  const onToggleSelect = (id: number) => setSelected(s => {
    const n = new Set(s);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });

  const totalFiles = Object.values(allMaterials).flat().length;

  // Continue rail — most recently uploaded completed files
  const continueItems = Object.entries(allMaterials).flatMap(([courseId, mats]) =>
    mats
      .filter(m => m.processing_status === 'completed')
      .map(m => ({ material: m, course: courses.find(c => c.id === Number(courseId))!, courseIndex: courses.findIndex(c => c.id === Number(courseId)) }))
  ).sort((a, b) => new Date(b.material.created_at).getTime() - new Date(a.material.created_at).getTime()).slice(0, 5);

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <style>{`@keyframes shimmer { 0% { background-position: 100% 0; } 100% { background-position: -100% 0; } }`}</style>
      <AppTopBar activePage="Library" />

      <div className="flex" style={{ minHeight: 'calc(100vh - 64px)' }}>
        <AppSidebar />

        <main className="flex-1 px-4 py-5 md:px-8 md:py-7 min-w-0">
          {/* Page header */}
          <div className="flex items-end justify-between mb-2">
            <div>
              <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-1">Materials</p>
              <h1 className="text-2xl font-extrabold text-gray-900">My Files</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {coursesLoading || materialsLoading
                  ? 'Loading…'
                  : `${totalFiles} files across ${courses.length} active course${courses.length !== 1 ? 's' : ''} · auto-organised by class`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-100 text-sm text-gray-400 w-72 hover:border-gray-200">
                <IconSearch />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search files, lectures, courses…"
                  className="flex-1 bg-transparent text-sm placeholder-gray-400 focus:outline-none text-gray-900"
                />
              </div>

              <div className="relative">
                <button onClick={() => setSortOpen(o => !o)}
                  className="flex items-center gap-2 bg-white border border-gray-100 hover:border-gray-200 text-sm font-medium text-gray-700 px-3 py-2 rounded-lg">
                  <IconSort />
                  <span className="hidden sm:inline">{sort}</span>
                  <span className="text-gray-400"><IconChevronDownSm /></span>
                </button>
                {sortOpen && (
                  <div className="absolute right-0 top-full mt-1 w-56 bg-white border border-gray-100 rounded-lg shadow-lg overflow-hidden z-10">
                    {['Recently uploaded', 'Recently opened', 'By course', 'A → Z'].map(opt => (
                      <button key={opt} onClick={() => { setSort(opt); setSortOpen(false); }}
                        className={`w-full text-left text-sm px-3 py-2 hover:bg-gray-50 ${opt === sort ? 'text-[#023e8a] font-semibold bg-[#023e8a]/5' : 'text-gray-700'}`}>
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => setShowUploadModal(true)}
                className="inline-flex items-center gap-2 bg-[#023e8a] hover:bg-[#03045E] text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm"
              >
                <IconUpload /> Upload
              </button>
            </div>
          </div>

          {/* Bulk selection bar */}
          {selected.size > 0 && (
            <div className="mb-5 mt-4 flex items-center gap-3 bg-[#023e8a] text-white rounded-xl px-4 py-2.5 flex-wrap">
              <span className="text-sm font-semibold">{selected.size} file{selected.size !== 1 ? 's' : ''} selected</span>
              <span className="text-white/40">·</span>
              <button className="text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/10 px-2.5 py-1 rounded-md">
                <IconFolder /> Move to course
              </button>
              <button className="text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/10 px-2.5 py-1 rounded-md">
                Archive (end of semester)
              </button>
              <button className="text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/10 px-2.5 py-1 rounded-md text-red-200">
                <IconTrash /> Delete
              </button>
              <button onClick={() => setSelected(new Set())} className="ml-auto text-xs font-semibold hover:bg-white/10 px-2.5 py-1 rounded-md inline-flex items-center gap-1">
                <IconX /> Cancel
              </button>
            </div>
          )}

          {/* Content */}
          {coursesLoading || materialsLoading ? (
            <div className="space-y-4 mt-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-32 rounded-2xl bg-white border border-gray-100 animate-pulse" />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <EmptyState onUploadClick={() => setShowUploadModal(true)} />
          ) : (
            <>
              {/* Continue studying rail */}
              {continueItems.length > 0 && (
                <section className="mt-6 mb-7">
                  <div className="flex items-end justify-between mb-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Continue studying</p>
                      <p className="text-[11px] text-gray-400">Pick up where you left off</p>
                    </div>
                    <button className="text-[11px] font-semibold text-[#023e8a] hover:underline inline-flex items-center min-h-[44px] md:min-h-0 px-2 md:px-0">View history →</button>
                  </div>
                  <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1" style={{ scrollbarWidth: 'thin' }}>
                    {continueItems.map(({ material, course, courseIndex }) => (
                      <ContinueCard key={material.id} material={material} course={course} colorIndex={courseIndex} />
                    ))}
                  </div>
                </section>
              )}

              {/* Course sections */}
              {courses.map((course, i) => {
                const mats = allMaterials[course.id] ?? [];
                if (mats.length === 0 && !materialsLoading) return null;
                return (
                  <CourseSection
                    key={course.id}
                    course={course}
                    materials={mats}
                    colorIndex={i}
                    defaultOpen={i < 2}
                    selected={selected}
                    onToggleSelect={onToggleSelect}
                    onViewTimeline={setTimelineMaterial}
                  />
                );
              })}

              {totalFiles === 0 && <EmptyState onUploadClick={() => setShowUploadModal(true)} />}
            </>
          )}
        </main>
      </div>
      {showUploadModal && (
        <UploadModal
          courses={courses}
          selectedCourseId={uploadCourseId}
          onSelectCourseId={setUploadCourseId}
          onClose={() => setShowUploadModal(false)}
          onUploadComplete={refreshMaterials}
        />
      )}
      {timelineMaterial && (
        <TimelineModal material={timelineMaterial} onClose={() => setTimelineMaterial(null)} />
      )}
    </div>
  );
}
