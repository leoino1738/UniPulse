import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AppTopBar from '../components/AppTopBar';
import AppSidebar from '../components/AppSidebar';
import { useSidebarDrawer } from '../contexts/SidebarDrawerContext';
import { useCourses, useCourseMaterials } from '../hooks/useCourses';
import {
  generateNotesForMaterial,
  getAllNotes,
  saveNoteEdits,
  resetNote,
  type AllNotesListItem,
  type GeneratedNotesResponse,
  type NoteSection,
} from '../services/notes-service';

// ─── Types & helpers ──────────────────────────────────────────────────────────

interface Note {
  id: string;                       // stable id; uses `gen-<material_id>` for API-backed notes, ad-hoc id for local notes
  material_id: number | null;       // null for local-only notes that haven't been generated
  course_id: number | null;
  title: string;
  classCode: string;
  unitName?: string | null;
  classColor: string;
  classBg: string;
  preview: string;
  body: string;
  edited: string;
  createdLabel: string;
  linkedMaterial?: string;
  summary: string;
  keyPoints: string[];
  hasUserEdits: boolean;
  updatedAt: string | null;
}

const CLASS_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#64748b'];

function colorForCourse(courseId: number | null): { color: string; bg: string } {
  if (courseId == null) return { color: '#023e8a', bg: 'rgba(2,62,138,0.10)' };
  const color = CLASS_COLORS[courseId % CLASS_COLORS.length];
  return { color, bg: `${color}1a` };
}

function sectionsToHtml(sections: NoteSection[]): string {
  return sections
    .map(
      s =>
        `<h2>${s.heading}</h2><p>${s.summary}</p>${
          s.key_terms?.length
            ? `<p><em>Key terms: ${s.key_terms.join(', ')}</em></p>`
            : ''
        }`,
    )
    .join('\n');
}

function previewFromHtml(html: string, fallback = ''): string {
  if (typeof document === 'undefined') return fallback;
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  const text = (tmp.textContent || '').replace(/\s+/g, ' ').trim();
  return text.slice(0, 180) || fallback;
}

function relativeLabel(iso: string | null): string {
  if (!iso) return 'unsaved';
  const d = new Date(iso);
  const now = Date.now();
  const diffMs = now - d.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return `${diffD}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function fullDateLabel(iso: string | null): string {
  if (!iso) return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function listItemToNote(item: AllNotesListItem): Note {
  const { color, bg } = colorForCourse(item.course_id);
  return {
    id: `gen-${item.material_id}`,
    material_id: item.material_id,
    course_id: item.course_id,
    title: item.material_title,
    classCode: item.course_code,
    unitName: item.unit_name,
    classColor: color,
    classBg: bg,
    preview: item.key_concepts.slice(0, 4).join(' · '),
    body: '',
    edited: relativeLabel(item.updated_at),
    createdLabel: fullDateLabel(item.updated_at),
    linkedMaterial: item.material_title,
    summary: '',
    keyPoints: item.key_concepts,
    hasUserEdits: item.has_user_edits,
    updatedAt: item.updated_at,
  };
}

function applyFullResponse(note: Note, resp: GeneratedNotesResponse): Note {
  const aiBody = sectionsToHtml(resp.sections);
  const body = resp.user_content ?? aiBody;
  return {
    ...note,
    title: resp.material_title,
    body,
    preview: previewFromHtml(body, note.preview),
    summary: resp.sections.map(s => s.summary).join(' '),
    keyPoints: resp.key_concepts,
    hasUserEdits: Boolean(resp.user_content),
  };
}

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
const IconList = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="3.5" cy="6" r="1.2" fill="currentColor" /><circle cx="3.5" cy="12" r="1.2" fill="currentColor" /><circle cx="3.5" cy="18" r="1.2" fill="currentColor" /></svg>;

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
        {note.classCode && (
          <span className="text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded-full" style={{ background: note.classBg, color: note.classColor }}>
            {note.classCode}
          </span>
        )}
        {note.unitName && (
          <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 truncate max-w-[120px]">
            {note.unitName}
          </span>
        )}
        {note.hasUserEdits && (
          <span className="text-[9.5px] font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700">
            EDITED
          </span>
        )}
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

function AIPanel({
  note,
  collapsed,
  onToggle,
  onAskTutor,
  onRegenerate,
  isResetting,
  variant = 'inline',
}: {
  note: Note;
  collapsed: boolean;
  onToggle: () => void;
  onAskTutor: () => void;
  onRegenerate: () => void;
  isResetting: boolean;
  variant?: 'inline' | 'drawer';
}) {
  // Collapsed icon rail is desktop-only behavior; ignored in drawer variant.
  if (collapsed && variant === 'inline') {
    return (
      <aside className="border-l border-gray-100 bg-white flex flex-col items-center py-4 gap-3 w-14 flex-shrink-0">
        <button onClick={onToggle} className="w-9 h-9 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a] text-gray-500 flex items-center justify-center"><IconChevronLeft /></button>
        <div className="text-[10px] font-bold tracking-[0.16em] text-gray-400 uppercase" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>AI Summary</div>
      </aside>
    );
  }
  const canRegenerate = note.material_id !== null;
  const asideClass =
    variant === 'drawer'
      ? 'w-full h-full bg-white flex flex-col'
      : 'w-[340px] flex-shrink-0 border-l border-gray-100 bg-white flex flex-col';
  return (
    <aside className={asideClass}>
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
          <p className="text-[13.5px] leading-relaxed text-white/95" style={{ textWrap: 'pretty' as const }}>{note.summary || 'Open this note to see the AI summary.'}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5">
        <p className="text-[10.5px] font-bold tracking-widest text-gray-400 uppercase mb-2.5">Key points</p>
        <div className="space-y-1.5">
          {note.keyPoints.length === 0 ? (
            <p className="text-[12px] text-gray-400 italic">No key points yet.</p>
          ) : (
            note.keyPoints.map((p, i) => (
              <div key={i} className="flex items-start gap-2.5 p-3 border border-gray-100 rounded-xl">
                <span className="w-5.5 h-5.5 rounded-md bg-[#023e8a]/10 text-[#023e8a] font-extrabold text-[11px] flex items-center justify-center flex-shrink-0" style={{ width: 22, height: 22 }}>
                  {i + 1}
                </span>
                <span className="text-[13px] leading-snug text-gray-700">{p}</span>
              </div>
            ))
          )}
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
          <button
            onClick={onRegenerate}
            disabled={!canRegenerate || isResetting}
            title={canRegenerate ? 'Discard edits and show the AI-generated notes' : 'Generate from a material first'}
            className="flex-1 h-9 px-3 rounded-lg border border-gray-200 hover:border-gray-300 text-[11.5px] font-semibold text-gray-600 inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <IconRefresh /> {isResetting ? 'Resetting…' : 'Regenerate'}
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

type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

export default function NotesPage() {
  const navigate = useNavigate();

  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isNewNote, setIsNewNote] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'alpha'>('recent');
  const [search, setSearch] = useState('');
  const [aiCollapsed, setAiCollapsed] = useState(false);
  const [isNotesListDrawerOpen, setIsNotesListDrawerOpen] = useState(false);
  const [isAISummaryDrawerOpen, setIsAISummaryDrawerOpen] = useState(false);
  const { registerOverlay, closeOthers } = useSidebarDrawer();

  // Round 6, Step 15c: register both page-scoped drawers with the
  // overlay coordinator. Each registration only closes its own state.
  useEffect(() => registerOverlay('notes-list', () => setIsNotesListDrawerOpen(false)), [registerOverlay]);
  useEffect(() => registerOverlay('notes-ai',   () => setIsAISummaryDrawerOpen(false)), [registerOverlay]);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const [isListLoading, setIsListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [isResetting, setIsResetting] = useState(false);
  const editorRef = useRef<HTMLDivElement | null>(null);

  // Bootstrap: load all notes for the current user
  useEffect(() => {
    let cancelled = false;
    setIsListLoading(true);
    getAllNotes()
      .then(list => {
        if (cancelled) return;
        const mapped = list.map(listItemToNote);
        setNotes(mapped);
        if (mapped.length > 0) setSelectedId(mapped[0].id);
      })
      .catch(() => {
        if (cancelled) return;
        setListError('Failed to load your notes. Please refresh and try again.');
      })
      .finally(() => {
        if (!cancelled) setIsListLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleNotes = useMemo(() => {
    let list = notes.filter(
      (n: Note) =>
        (classFilter === 'all' || n.classCode === classFilter) &&
        (search === '' ||
          n.title.toLowerCase().includes(search.toLowerCase()) ||
          n.preview.toLowerCase().includes(search.toLowerCase())),
    );
    if (sortBy === 'alpha') list = [...list].sort((a: Note, b: Note) => a.title.localeCompare(b.title));
    return list;
  }, [notes, classFilter, sortBy, search]);

  const note = isNewNote ? null : (notes.find((n: Note) => n.id === selectedId) ?? null);

  // Lazily fetch full body when an API-backed note is selected and we haven't loaded it yet
  const needsBody = note && note.material_id != null && note.course_id != null && !note.body;
  const noteIdForFetch = needsBody ? note.id : null;
  const courseIdForFetch = needsBody ? note.course_id : null;
  const materialIdForFetch = needsBody ? note.material_id : null;
  useEffect(() => {
    if (noteIdForFetch == null || courseIdForFetch == null || materialIdForFetch == null) return;
    let cancelled = false;
    generateNotesForMaterial(courseIdForFetch, materialIdForFetch)
      .then(resp => {
        if (cancelled) return;
        setNotes(prev =>
          prev.map(n => (n.id === noteIdForFetch ? applyFullResponse(n, resp) : n)),
        );
        setSaveStatus('idle');
      })
      .catch(() => {
        if (cancelled) return;
        // Leave body empty; editor will show the empty state.
      });
    return () => {
      cancelled = true;
    };
  }, [noteIdForFetch, courseIdForFetch, materialIdForFetch]);

  const openNewNote = useCallback(() => {
    setIsNewNote(true);
    setSelectedId(null);
    setNewTitle('');
    setSaveStatus('idle');
  }, []);

  const selectNote = useCallback((id: string) => {
    setSelectedId(id);
    setIsNewNote(false);
    setSaveStatus('idle');
    // Auto-close the notes-list drawer when a note is picked (mirrors Round 1
    // AppSidebar close-on-nav). Safe to always run; no-op if already closed.
    setIsNotesListDrawerOpen(false);
  }, []);

  // Body scroll-lock + Escape close for the page-scoped drawers.
  // Mirrors the Round 1 SidebarDrawerContext idiom, kept local because these
  // drawers are page-scoped (not app-wide) and don't need to be reusable.
  const anyDrawerOpen = isNotesListDrawerOpen || isAISummaryDrawerOpen;
  useEffect(() => {
    if (!anyDrawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [anyDrawerOpen]);
  useEffect(() => {
    if (!anyDrawerOpen) return;
    function handleEscape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      // Close whichever is open; if both, close both.
      setIsNotesListDrawerOpen(false);
      setIsAISummaryDrawerOpen(false);
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [anyDrawerOpen]);

  const saveNewNote = () => {
    const bodyEl = document.getElementById('notes-editor-body');
    const body = bodyEl?.innerHTML ?? '';
    const preview = (bodyEl as HTMLElement | null)?.innerText?.slice(0, 180) ?? '';
    const title = newTitle.trim() || 'Untitled note';
    const id = Date.now().toString();
    const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const newNote: Note = {
      id,
      material_id: null,
      course_id: null,
      title,
      classCode: '',
      classColor: '#023e8a',
      classBg: 'rgba(2,62,138,0.10)',
      preview,
      body,
      edited: 'just now',
      createdLabel: today,
      summary: '',
      keyPoints: [],
      hasUserEdits: false,
      updatedAt: new Date().toISOString(),
    };
    setNotes((prev: Note[]) => [newNote, ...prev]);
    setIsNewNote(false);
    setSelectedId(id);
    setNewTitle('');
    setSaveStatus('idle');
  };

  const handleGenerate = async (courseId: number, materialId: number) => {
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const result = await generateNotesForMaterial(courseId, materialId);
      const aiBody = sectionsToHtml(result.sections);
      const body = result.user_content ?? aiBody;
      const id = `gen-${result.material_id}`;
      const { color, bg } = colorForCourse(courseId);
      const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const generated: Note = {
        id,
        material_id: result.material_id,
        course_id: courseId,
        title: result.material_title,
        classCode: '',
        classColor: color,
        classBg: bg,
        preview: previewFromHtml(body, result.sections[0]?.summary?.slice(0, 180) ?? ''),
        body,
        edited: 'just now',
        createdLabel: today,
        linkedMaterial: result.material_title,
        summary: result.sections.map(s => s.summary).join(' '),
        keyPoints: result.key_concepts,
        hasUserEdits: Boolean(result.user_content),
        updatedAt: new Date().toISOString(),
      };
      setNotes((prev: Note[]) => {
        const idx = prev.findIndex((n: Note) => n.id === id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...prev[idx], ...generated };
          return next;
        }
        return [generated, ...prev];
      });
      setShowGenerateModal(false);
      setIsNewNote(false);
      setSelectedId(id);
      setSaveStatus('idle');
    } catch {
      setGenerateError('Failed to generate notes. Make sure the material has been fully processed.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!note || note.material_id == null) return;
    const html = editorRef.current?.innerHTML ?? note.body;
    setSaveStatus('saving');
    try {
      const resp = await saveNoteEdits(note.material_id, html);
      const now = new Date().toISOString();
      setNotes(prev =>
        prev.map(n =>
          n.id === note.id
            ? {
                ...applyFullResponse(n, resp),
                edited: 'just now',
                updatedAt: now,
                hasUserEdits: true,
              }
            : n,
        ),
      );
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
    }
  };

  const handleRegenerate = async () => {
    if (!note || note.material_id == null) return;
    if (!window.confirm('Discard your edits and restore the AI-generated notes?')) return;
    setIsResetting(true);
    try {
      const resp = await resetNote(note.material_id);
      const now = new Date().toISOString();
      setNotes(prev =>
        prev.map(n =>
          n.id === note.id
            ? {
                ...applyFullResponse(n, resp),
                edited: 'just now',
                updatedAt: now,
                hasUserEdits: false,
              }
            : n,
        ),
      );
      setSaveStatus('idle');
    } catch {
      setSaveStatus('error');
    } finally {
      setIsResetting(false);
    }
  };

  const runCmd = (cmd: string, arg?: string) => {
    document.execCommand(cmd, false, arg);
    document.getElementById('notes-editor-body')?.focus();
  };

  const handleEditorInput = () => {
    if (!note || note.material_id == null) return;
    setSaveStatus('dirty');
  };

  const statusBar = (() => {
    if (saveStatus === 'dirty') return { text: 'Unsaved changes', cls: 'text-amber-600', dot: 'bg-amber-500' };
    if (saveStatus === 'saving') return { text: 'Saving…', cls: 'text-gray-500', dot: 'bg-gray-400' };
    if (saveStatus === 'error') return { text: 'Failed to save', cls: 'text-red-600', dot: 'bg-red-500' };
    if (saveStatus === 'saved') return { text: 'Saved · just now', cls: 'text-green-600', dot: 'bg-green-600' };
    return { text: note?.updatedAt ? `Saved · ${relativeLabel(note.updatedAt)}` : 'Saved', cls: 'text-green-600', dot: 'bg-green-600' };
  })();

  // Notes-list JSX hoisted into a single `const` so we can render it in two
  // positions (inline column at md+ / inside the left drawer at <md) without
  // duplicating filter/search/list logic. Single source of truth.
  const notesListContent = (
    <>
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
        {isListLoading ? (
          <div className="space-y-2 p-2">
            {[0, 1, 2].map(i => (
              <div key={i} className="h-16 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : listError ? (
          <p className="text-center text-xs text-red-500 py-8 px-3">{listError}</p>
        ) : visibleNotes.length === 0 ? (
          <div className="text-center text-xs text-gray-400 py-8 px-3">
            <p className="mb-2">No notes yet</p>
            <button
              onClick={() => setShowGenerateModal(true)}
              className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#023e8a] hover:underline"
            >
              <IconSparkle /> Generate from a material
            </button>
          </div>
        ) : (
          visibleNotes.map(n => (
            <NoteRow key={n.id} note={n} active={!isNewNote && selectedId === n.id} onSelect={() => selectNote(n.id)} />
          ))
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen text-gray-900 overflow-hidden" style={{ backgroundColor: '#f8f9fa', height: '100vh' }}>
      <AppTopBar activePage="Notes" />

      <div className="flex" style={{ height: 'calc(100vh - 64px)' }}>
        <AppSidebar />

        <main className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center justify-between px-7 py-4 border-b border-gray-100 bg-white flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {/* Notes-list drawer trigger — only on <md, where the inline list
                  is hidden. Lives in the page header so it's reachable from
                  every editor state (note view, new-note, EmptyEditor). */}
              <button
                type="button"
                onClick={() => { closeOthers('notes-list'); setIsNotesListDrawerOpen(true); }}
                aria-label="Open notes list"
                className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 rounded-lg text-gray-700 hover:text-[#023e8a] hover:bg-gray-100 inline-flex items-center justify-center"
              >
                <IconList />
              </button>
              <div className="min-w-0">
                <h1 className="text-[22px] font-extrabold tracking-tight">Notes</h1>
                <p className="text-[12px] text-gray-500 mt-0.5">
                  {isListLoading ? 'Loading notes…' : `${notes.length} note${notes.length === 1 ? '' : 's'}`}
                </p>
              </div>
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
            {/* Notes list — single source of truth, rendered inline at md+ and
                inside a drawer overlay at <md. */}
            {/* Inline notes list (md+) */}
            <section className="hidden lg:flex w-[340px] flex-shrink-0 border-r border-gray-100 bg-white flex-col">
              {notesListContent}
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
                    className="flex-1 overflow-y-auto px-7 py-6 outline-none text-[15px] leading-relaxed text-gray-800 max-w-prose w-full [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:mt-6 [&_h2]:mb-2.5 [&_h2]:text-gray-900 [&_h3]:text-[17px] [&_h3]:font-bold [&_h3]:tracking-tight [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-gray-900 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3.5 [&_li]:my-1 [&_code]:bg-gray-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[13.5px] [&_code]:text-[#023e8a] [&_code]:font-mono [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:px-4 [&_pre]:py-3.5 [&_pre]:rounded-xl [&_pre]:my-3.5 [&_pre]:overflow-x-auto [&_pre]:text-[13px] [&_pre]:font-mono [&_pre_code]:bg-transparent [&_pre_code]:text-inherit [&_pre_code]:px-0 [&_blockquote]:border-l-[3px] [&_blockquote]:border-[#023e8a] [&_blockquote]:pl-3.5 [&_blockquote]:my-3.5 [&_blockquote]:italic [&_blockquote]:text-gray-500 [&_strong]:font-bold [&_strong]:text-gray-900"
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
                    {note.classCode && (
                      <span
                        className="h-7 px-2.5 rounded-full text-[11px] font-bold tracking-wider inline-flex items-center"
                        style={{ background: note.classBg, color: note.classColor }}
                      >
                        {note.classCode}
                      </span>
                    )}
                    {note.unitName && (
                      <span className="h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center bg-gray-100 text-gray-500">
                        {note.unitName}
                      </span>
                    )}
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
                    {note.material_id !== null && (
                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={saveStatus === 'saving' || saveStatus === 'idle' || saveStatus === 'saved'}
                        className="h-7 px-3 rounded-md bg-[#023e8a] hover:bg-[#03045E] disabled:opacity-50 disabled:cursor-not-allowed text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        {saveStatus === 'saving' ? 'Saving…' : 'Save'}
                      </button>
                    )}
                    <button className="h-7 px-2.5 rounded-md text-[11.5px] font-semibold text-gray-600 hover:bg-gray-100 inline-flex items-center gap-1.5">
                      <IconShare /> Share
                    </button>
                    <button className="h-7 w-7 rounded-md text-red-600 hover:bg-red-50 inline-flex items-center justify-center"><IconTrash /></button>
                    {/* AI summary drawer trigger — only on <lg, where the
                        inline AIPanel column is hidden. Mirrors the panel's
                        existing collapse-toggle chevron. */}
                    <button
                      type="button"
                      onClick={() => { closeOthers('notes-ai'); setIsAISummaryDrawerOpen(true); }}
                      aria-label="Open AI summary"
                      title="AI summary"
                      className="lg:hidden h-7 px-2.5 rounded-md text-[11.5px] font-semibold text-[#023e8a] hover:bg-[#023e8a]/[0.06] inline-flex items-center gap-1.5"
                    >
                      <IconSparkle /> AI
                    </button>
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
                    ref={editorRef}
                    key={`body-${note.id}`}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={handleEditorInput}
                    dangerouslySetInnerHTML={{ __html: note.body }}
                    className="flex-1 overflow-y-auto px-7 py-6 outline-none text-[15px] leading-relaxed text-gray-800 max-w-prose w-full [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:mt-6 [&_h2]:mb-2.5 [&_h2]:text-gray-900 [&_h3]:text-[17px] [&_h3]:font-bold [&_h3]:tracking-tight [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-gray-900 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3.5 [&_li]:my-1 [&_code]:bg-gray-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[13.5px] [&_code]:text-[#023e8a] [&_code]:font-mono [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:px-4 [&_pre]:py-3.5 [&_pre]:rounded-xl [&_pre]:my-3.5 [&_pre]:overflow-x-auto [&_pre]:text-[13px] [&_pre]:font-mono [&_pre_code]:bg-transparent [&_pre_code]:text-inherit [&_pre_code]:px-0 [&_blockquote]:border-l-[3px] [&_blockquote]:border-[#023e8a] [&_blockquote]:pl-3.5 [&_blockquote]:my-3.5 [&_blockquote]:italic [&_blockquote]:text-gray-500 [&_strong]:font-bold [&_strong]:text-gray-900"
                  />

                  <div className="flex items-center justify-between px-7 py-2.5 border-t border-gray-100 bg-gray-50/40 text-[11.5px] text-gray-400 font-medium">
                    <span className={`inline-flex items-center gap-1.5 ${statusBar.cls}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${statusBar.dot}`} /> {statusBar.text}
                    </span>
                    <span>Last edited {note.edited}</span>
                  </div>
                </>
              )}
            </section>

            {/* AI summary inline column — lg+ only. Below lg it renders inside
                the right drawer overlay (see below). */}
            {note && (
              <div className="hidden lg:flex">
                <AIPanel
                  note={note}
                  collapsed={aiCollapsed}
                  onToggle={() => setAiCollapsed(v => !v)}
                  onAskTutor={() => navigate('/ai-tutor', { state: { noteId: note.id, noteTitle: note.title } })}
                  onRegenerate={handleRegenerate}
                  isResetting={isResetting}
                />
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Mobile/tablet drawers — page-scoped overlays. Positioned with
          top-16 (= AppTopBar 64px) + bottom-0 so they sit BELOW the topbar,
          consistent with the calc(100vh - 64px) container behind them.
          z-40 matches the Round 1 AppSidebar drawer. */}

      {/* Left drawer: notes list (only mounts/shows on <md). */}
      <div
        className={`lg:hidden fixed left-0 right-0 top-16 bottom-0 z-40 ${isNotesListDrawerOpen ? '' : 'pointer-events-none'}`}
        aria-hidden={!isNotesListDrawerOpen}
      >
        <div
          onClick={() => setIsNotesListDrawerOpen(false)}
          className={`absolute inset-0 bg-gray-900/40 transition-opacity duration-150 ${isNotesListDrawerOpen ? 'opacity-100' : 'opacity-0'}`}
        />
        <aside
          className={`absolute left-0 top-0 bottom-0 w-[340px] max-w-[85%] bg-white border-r border-gray-100 rounded-r-2xl shadow-xl flex flex-col transition-transform duration-200 ease-out ${isNotesListDrawerOpen ? 'translate-x-0' : '-translate-x-full'}`}
          role="dialog"
          aria-label="Notes list"
        >
          <div className="flex items-center justify-between px-3.5 pt-3">
            <span className="text-[11px] font-bold tracking-widest text-gray-400 uppercase">Notes</span>
            <button
              type="button"
              onClick={() => setIsNotesListDrawerOpen(false)}
              aria-label="Close notes list"
              className="min-h-[44px] min-w-[44px] -mr-2 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 inline-flex items-center justify-center"
            >
              <IconChevronLeft />
            </button>
          </div>
          {notesListContent}
        </aside>
      </div>

      {/* Right drawer: AI summary (only mounts/shows on <lg). */}
      <div
        className={`lg:hidden fixed left-0 right-0 top-16 bottom-0 z-40 ${isAISummaryDrawerOpen ? '' : 'pointer-events-none'}`}
        aria-hidden={!isAISummaryDrawerOpen}
      >
        <div
          onClick={() => setIsAISummaryDrawerOpen(false)}
          className={`absolute inset-0 bg-gray-900/40 transition-opacity duration-150 ${isAISummaryDrawerOpen ? 'opacity-100' : 'opacity-0'}`}
        />
        <aside
          className={`absolute right-0 top-0 bottom-0 w-[340px] max-w-[85%] bg-white border-l border-gray-100 rounded-l-2xl shadow-xl flex flex-col transition-transform duration-200 ease-out ${isAISummaryDrawerOpen ? 'translate-x-0' : 'translate-x-full'}`}
          role="dialog"
          aria-label="AI summary"
        >
          {note ? (
            <AIPanel
              note={note}
              collapsed={false}
              onToggle={() => setIsAISummaryDrawerOpen(false)}
              onAskTutor={() => { setIsAISummaryDrawerOpen(false); navigate('/ai-tutor', { state: { noteId: note.id, noteTitle: note.title } }); }}
              onRegenerate={handleRegenerate}
              isResetting={isResetting}
              variant="drawer"
            />
          ) : (
            <div className="p-5 text-[12px] text-gray-400">Select a note to see its AI summary.</div>
          )}
        </aside>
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
