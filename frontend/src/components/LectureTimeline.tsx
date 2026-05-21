import { useState, useEffect, useRef } from 'react';
import { getMaterialTopics, getMaterialTranscript } from '../services/course-service';
import type { Topic, TranscriptSegment } from '../services/course-service';

const TOPIC_COLORS = ['#023e8a', '#0099B8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#0891B2'];

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function IconClock() { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="9"/><path strokeLinecap="round" d="M12 7v5l3 2"/></svg>; }
function IconPlay()  { return <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M5 3l14 9-14 9V3z"/></svg>; }
function IconChevron() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/></svg>; }

export default function LectureTimeline({ materialId, materialTitle }: { materialId: number; materialTitle: string }) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [fullText, setFullText] = useState('');
  const [activeTopic, setActiveTopic] = useState<number | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getMaterialTopics(materialId),
      getMaterialTranscript(materialId).catch(() => null),
    ]).then(([t, tr]) => {
      setTopics(t);
      if (tr) {
        setSegments(tr.segments);
        setFullText(tr.content);
      }
      if (t.length > 0) setActiveTopic(t[0].id);
    }).catch(() => setError('Could not load timeline.'))
    .finally(() => setLoading(false));
  }, [materialId]);

  const totalDuration = topics.length > 0 ? topics[topics.length - 1].end_time : 0;

  function getSegmentsForTopic(topic: Topic): TranscriptSegment[] {
    const topicIndex = topics.findIndex(t => t.id === topic.id);
    const nextTopic = topics[topicIndex + 1];
    const endTime = nextTopic ? nextTopic.start_time : Infinity;
    return segments.filter(s => s.start_time >= topic.start_time && s.start_time < endTime);
  }

  const activeTopic_ = topics.find(t => t.id === activeTopic);

  if (loading) return (
    <div className="rounded-2xl bg-white border border-gray-100 p-8 text-center">
      <div className="w-6 h-6 border-2 border-[#023e8a] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
      <p className="text-sm text-gray-400">Loading timeline…</p>
    </div>
  );

  if (error || topics.length === 0) return (
    <div className="rounded-2xl bg-white border border-gray-100 p-8 text-center">
      <p className="text-sm text-gray-400">{error || 'No topics found for this recording.'}</p>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Executive summary */}
      <div className="rounded-2xl bg-white border border-gray-100 p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-lg bg-[#023e8a] flex items-center justify-center">
            <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2z"/></svg>
          </div>
          <p className="text-sm font-bold text-gray-900">Executive summary</p>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#023e8a]/10 text-[#023e8a]">{topics.length} topics</span>
        </div>
        <ul className="space-y-2">
          {topics.map((t, i) => (
            <li key={t.id} className="flex items-start gap-2.5 text-sm text-gray-700">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: TOPIC_COLORS[i % TOPIC_COLORS.length] }} />
              <div>
                <span className="font-semibold text-gray-900">{t.title}</span>
                {t.summary && <span className="text-gray-500"> — {t.summary}</span>}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Timeline bar */}
      <div className="rounded-2xl bg-white border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-bold text-gray-900">Lecture timeline</p>
          <div className="flex items-center gap-1 text-[11px] text-gray-400">
            <IconClock />
            <span>{formatTime(totalDuration)} total</span>
          </div>
        </div>

        {/* Segment bar */}
        <div className="relative h-10 rounded-xl overflow-hidden bg-gray-100 mb-4 flex">
          {topics.map((t, i) => {
            const width = totalDuration > 0 ? ((t.end_time - t.start_time) / totalDuration) * 100 : 0;
            const isActive = activeTopic === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTopic(t.id)}
                title={t.title}
                className="h-full transition-all relative group"
                style={{
                  width: `${width}%`,
                  background: TOPIC_COLORS[i % TOPIC_COLORS.length],
                  opacity: isActive ? 1 : 0.55,
                  borderRight: '2px solid white',
                }}
              >
                {isActive && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-white/80" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Topic list */}
        <div className="space-y-1.5">
          {topics.map((t, i) => {
            const isActive = activeTopic === t.id;
            const color = TOPIC_COLORS[i % TOPIC_COLORS.length];
            return (
              <button
                key={t.id}
                onClick={() => setActiveTopic(t.id)}
                className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${isActive ? 'bg-gray-50 border border-gray-200' : 'hover:bg-gray-50/60'}`}
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold"
                  style={{ background: color }}>
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold truncate ${isActive ? 'text-gray-900' : 'text-gray-700'}`}>{t.title}</p>
                  {isActive && t.summary && (
                    <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{t.summary}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 text-[11px] text-gray-400 flex-shrink-0">
                  <IconPlay />
                  <span>{formatTime(t.start_time)}</span>
                  <span className="text-gray-300">–</span>
                  <span>{formatTime(t.end_time)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Transcript for active topic */}
      {activeTopic_ && (
        <div className="rounded-2xl bg-white border border-gray-100 p-5">
          <button
            onClick={() => setShowTranscript(s => !s)}
            className="w-full flex items-center justify-between mb-3"
          >
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-gray-900">Transcript</p>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                {activeTopic_.title}
              </span>
            </div>
            <span className={`text-gray-400 transition-transform ${showTranscript ? 'rotate-180' : ''}`}>
              <IconChevron />
            </span>
          </button>
          {showTranscript && (
            <div ref={transcriptRef} className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {getSegmentsForTopic(activeTopic_).length > 0 ? (
                getSegmentsForTopic(activeTopic_).map((seg, i) => (
                  <div key={i} className="flex gap-3 group">
                    <span className="text-[11px] font-mono text-gray-400 flex-shrink-0 mt-0.5 w-10">
                      {formatTime(seg.start_time)}
                    </span>
                    <p className="text-sm text-gray-700 leading-relaxed">{seg.text}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-400">No transcript segments for this topic.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
