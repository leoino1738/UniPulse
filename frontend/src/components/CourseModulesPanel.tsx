import { useState } from 'react';
import {
  CourseUnit,
  CourseUnitDetail,
  createCourseUnit,
} from '../services/course-service';

const FILE_TYPE_DISPLAY: Record<string, { label: string; className: string }> = {
  pdf:               { label: 'PDF',  className: 'bg-red-100 text-red-700' },
  slides:            { label: 'PPTX', className: 'bg-orange-100 text-orange-700' },
  lecture_recording: { label: 'MP4',  className: 'bg-purple-100 text-purple-700' },
  tutorial:          { label: 'PDF',  className: 'bg-sky-100 text-sky-700' },
  worksheet:         { label: 'DOCX', className: 'bg-sky-100 text-sky-700' },
};

function IconPlus() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" d="M12 5v14M5 12h14" />
    </svg>
  );
}

export default function CourseModulesPanel({
  courseId,
  units,
  unitsLoading,
  onUnitCreated,
}: {
  courseId: number;
  units: CourseUnitDetail[];
  unitsLoading: boolean;
  onUnitCreated: (unit: CourseUnit) => void;
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState({ name: '', order: '1', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const sortedUnits = [...units].sort((a, b) => a.order - b.order || a.id - b.id);
  const nextOrder = sortedUnits.length === 0 ? 1 : Math.max(...sortedUnits.map(unit => unit.order)) + 1;

  function openAddForm() {
    setForm({ name: '', order: String(nextOrder), description: '' });
    setError('');
    setIsAdding(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    const order = Number(form.order);
    const description = form.description.trim();

    if (!name) {
      setError('Module name is required.');
      return;
    }

    if (!Number.isInteger(order) || order < 1) {
      setError('Order must be a positive number.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const unit = await createCourseUnit(courseId, {
        name,
        order,
        description: description || null,
      });
      onUnitCreated(unit);
      setIsAdding(false);
      setForm({ name: '', order: String(order + 1), description: '' });
    } catch {
      setError('Could not create module. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-6 pt-5 border-t border-gray-100">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-[11px] font-bold tracking-widest text-gray-400 uppercase">Course modules</p>
          <p className="text-xs text-gray-500 mt-1">Group course materials by week, topic or unit.</p>
        </div>
        <button
          onClick={isAdding ? () => setIsAdding(false) : openAddForm}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white text-xs font-semibold flex-shrink-0"
        >
          <IconPlus /> {isAdding ? 'Close' : 'Add module'}
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="mb-4 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_96px] gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3">
          <input
            required
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder="Module name e.g. Week 1: Algorithms"
            className="min-w-0 h-10 rounded-lg border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/30"
          />
          <input
            required
            type="number"
            min="1"
            value={form.order}
            onChange={e => setForm(f => ({ ...f, order: e.target.value }))}
            aria-label="Module order"
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/30"
          />
          <input
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="Optional description"
            className="min-w-0 h-10 rounded-lg border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#023e8a]/30"
          />
          <button
            type="submit"
            disabled={submitting}
            className="h-10 rounded-lg bg-gray-900 text-white text-xs font-semibold disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Save'}
          </button>
          {error && <p className="md:col-span-2 text-xs text-red-500">{error}</p>}
        </form>
      )}

      {unitsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : sortedUnits.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-5 text-center">
          <p className="text-sm font-semibold text-gray-900">No modules yet</p>
          <p className="text-xs text-gray-500 mt-1">Add modules to organise uploads by week or topic.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {sortedUnits.map(unit => (
            <article key={unit.id} className="rounded-xl border border-gray-100 bg-gray-50 p-4 min-w-0">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Module {unit.order}</p>
                  <h3 className="text-sm font-extrabold text-gray-900 mt-1 truncate">{unit.name}</h3>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-500 flex-shrink-0">
                  {unit.materials.length} files
                </span>
              </div>
              {unit.description && <p className="text-xs text-gray-500 line-clamp-2 mb-3">{unit.description}</p>}
              {unit.materials.length === 0 ? (
                <p className="text-xs text-gray-400">No materials assigned yet</p>
              ) : (
                <div className="space-y-2">
                  {unit.materials.slice(0, 3).map(material => {
                    const ft = FILE_TYPE_DISPLAY[material.file_type] ?? { label: material.file_type.toUpperCase(), className: 'bg-gray-100 text-gray-600' };
                    return (
                      <div key={material.id} className="flex items-center gap-2 rounded-lg bg-white border border-gray-100 px-2 py-1.5">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${ft.className}`}>{ft.label}</span>
                        <span className="text-xs font-semibold text-gray-700 truncate flex-1">{material.title}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
