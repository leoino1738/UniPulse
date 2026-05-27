import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import AppTopBar from '../components/AppTopBar';
import CourseModulesPanel from '../components/CourseModulesPanel';
import ProcessingStatusBadge from '../components/ProcessingStatusBadge';
import { useAuth } from '../contexts/AuthContext';
import {
  CourseDetail,
  CourseMaterialSummary,
  CourseUnit,
  CourseUnitDetail,
  getCourseDetail,
  listCourses,
} from '../services/course-service';

function IconArrowLeft() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}

function IconBook() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 19.5V21h16v-4" />
    </svg>
  );
}

function IconSparkle() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2z" />
    </svg>
  );
}

function IconUpload() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
    </svg>
  );
}

const FILE_TYPE_DISPLAY: Record<string, { label: string; className: string }> = {
  pdf:               { label: 'PDF',  className: 'bg-red-100 text-red-700' },
  slides:            { label: 'PPTX', className: 'bg-orange-100 text-orange-700' },
  lecture_recording: { label: 'MP4',  className: 'bg-purple-100 text-purple-700' },
  tutorial:          { label: 'PDF',  className: 'bg-sky-100 text-sky-700' },
  worksheet:         { label: 'DOCX', className: 'bg-sky-100 text-sky-700' },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function MaterialsPanel({ materials }: { materials: CourseMaterialSummary[] }) {
  return (
    <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-[11px] font-bold tracking-widest text-gray-400 uppercase">Materials</p>
          <h2 className="text-lg font-extrabold text-gray-900 mt-1">Course files</h2>
        </div>
        <span className="text-xs font-semibold text-gray-500">{materials.length} uploaded</span>
      </div>

      {materials.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-5 text-center">
          <p className="text-sm font-semibold text-gray-900">No materials uploaded yet</p>
          <p className="text-xs text-gray-500 mt-1">Materials will appear here after upload.</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {materials.map(material => {
            const ft = FILE_TYPE_DISPLAY[material.file_type] ?? { label: material.file_type.toUpperCase(), className: 'bg-gray-100 text-gray-600' };
            return (
              <div key={material.id} className="flex items-center gap-3 py-3">
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${ft.className}`}>{ft.label}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900 truncate">{material.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{timeAgo(material.created_at)}</p>
                </div>
                <ProcessingStatusBadge status={material.processing_status} />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function LoadingState() {
  return (
    <main className="max-w-[1180px] mx-auto p-4 md:p-8">
      <div className="h-10 w-40 rounded-lg bg-gray-100 animate-pulse mb-5" />
      <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-6 mb-6">
        <div className="h-7 w-72 rounded bg-gray-100 animate-pulse mb-3" />
        <div className="h-4 w-44 rounded bg-gray-100 animate-pulse" />
        <div className="grid grid-cols-3 gap-3 mt-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      </div>
      <div className="h-64 rounded-2xl bg-gray-100 animate-pulse" />
    </main>
  );
}

export default function ClassDetailPage() {
  useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { courseCode: courseCodeParam } = useParams();
  const routeCourseCode = courseCodeParam ?? '';
  const stateCourseId = (location.state as { courseId?: number } | null)?.courseId ?? null;
  const [courseDetail, setCourseDetail] = useState<CourseDetail | null>(null);
  const [loadedCourseCode, setLoadedCourseCode] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');
  const isLoading = routeCourseCode !== '' && loadedCourseCode !== routeCourseCode;
  const course = courseDetail?.code.toLowerCase() === routeCourseCode.toLowerCase() ? courseDetail : null;

  useEffect(() => {
    if (!routeCourseCode) return;

    let cancelled = false;

    async function loadCourseDetail() {
      try {
        let courseId =
          typeof stateCourseId === 'number' && Number.isInteger(stateCourseId) && stateCourseId > 0
            ? stateCourseId
            : null;

        if (courseId === null) {
          const courses = await listCourses();
          const matchingCourse = courses.find(course => course.code.toLowerCase() === routeCourseCode.toLowerCase());
          courseId = matchingCourse?.id ?? null;
        }

        if (courseId === null) {
          throw new Error('Course not found');
        }

        const detail = await getCourseDetail(courseId);
        if (cancelled) return;
        setCourseDetail(detail);
        setLoadedCourseCode(routeCourseCode);
        setLoadError('');
      } catch {
        if (cancelled) return;
        setCourseDetail(null);
        setLoadedCourseCode(routeCourseCode);
        setLoadError('Could not load this class.');
      }
    }

    loadCourseDetail();

    return () => {
      cancelled = true;
    };
  }, [routeCourseCode, stateCourseId]);

  function handleUnitCreated(unit: CourseUnit) {
    setCourseDetail(prev => {
      if (!prev || prev.id !== unit.course_id) return prev;

      const nextUnit: CourseUnitDetail = {
        id: unit.id,
        name: unit.name,
        order: unit.order,
        description: unit.description,
        materials: [],
      };

      return {
        ...prev,
        units: [...prev.units, nextUnit].sort((a, b) => a.order - b.order || a.id - b.id),
      };
    });
  }

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Classes" />

      {isLoading ? (
        <LoadingState />
      ) : !routeCourseCode ? (
        <main className="max-w-[1180px] mx-auto p-4 md:p-8">
          <Link to="/classes" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#023e8a] mb-5">
            <IconArrowLeft /> Back to classes
          </Link>
          <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-8 text-center">
            <h1 className="text-xl font-extrabold text-gray-900">Invalid class link</h1>
            <p className="text-sm text-gray-500 mt-2">Open a class from the Classes page.</p>
          </section>
        </main>
      ) : loadError || !course ? (
        <main className="max-w-[1180px] mx-auto p-4 md:p-8">
          <Link to="/classes" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#023e8a] mb-5">
            <IconArrowLeft /> Back to classes
          </Link>
          <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-8 text-center">
            <h1 className="text-xl font-extrabold text-gray-900">Class not found</h1>
            <p className="text-sm text-gray-500 mt-2">{loadError || 'This class could not be loaded.'}</p>
          </section>
        </main>
      ) : (
        <main className="max-w-[1180px] mx-auto p-4 md:p-8">
          <Link
            to="/classes"
            state={{ courseId: course.id }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#023e8a] mb-5"
          >
            <IconArrowLeft /> Back to classes
          </Link>

          <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-6 mb-6">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5 mb-6">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-[#023e8a] uppercase bg-[#023e8a]/10 px-2.5 py-1 rounded-full">
                  <IconBook /> {course.code}
                </span>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-gray-900 mt-3">{course.name}</h1>
                <p className="text-sm text-gray-500 mt-1">{course.university} · Semester {course.semester}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => navigate('/library')}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-900 hover:border-gray-300"
                >
                  <IconUpload /> Upload
                </button>
                <button
                  onClick={() => navigate('/ai-tutor', { state: { prompt: `Help me with ${course.code} - ${course.name}` } })}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-[#023e8a] text-white text-xs font-semibold hover:bg-[#03045E]"
                >
                  <IconSparkle /> AI Tutor
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
                <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Modules</p>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">{course.units.length}</p>
              </div>
              <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
                <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Materials</p>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">{course.materials.length}</p>
              </div>
              <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
                <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Status</p>
                <p className="text-sm font-bold text-green-700 mt-2">Active</p>
              </div>
            </div>

            <CourseModulesPanel
              courseId={course.id}
              units={course.units}
              unitsLoading={false}
              onUnitCreated={handleUnitCreated}
            />
          </section>

          <MaterialsPanel materials={course.materials} />
        </main>
      )}
    </div>
  );
}
