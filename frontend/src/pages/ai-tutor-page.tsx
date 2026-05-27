import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AppSidebar from '../components/AppSidebar';
import AppTopBar from '../components/AppTopBar';
import { useSidebarDrawer } from '../contexts/SidebarDrawerContext';
import { useCourses } from '../hooks/useCourses';
import {
  chatWithTutor,
  createTutorSession,
  deleteTutorSession,
  getTutorSession,
  listTutorSessions,
  type TutorAttachment,
  type TutorStyle,
  type TutorMessage as TutorChatMessage,
  type TutorSource,
  type TutorSessionSummary,
} from '../services/tutor-service';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  sources?: TutorSource[];
};

const TUTOR_STYLES: Array<{
  key: TutorStyle;
  label: string;
  desc: string;
  color: string;
  icon: JSX.Element;
}> = [
  { key: 'helpful', label: 'Helpful Tutor', desc: 'Thorough explanations that guide your learning', color: '#006AA3', icon: <IconSettings /> },
  { key: 'direct', label: 'Straight To Point', desc: 'Direct answers without extra explanation', color: '#059669', icon: <IconBolt /> },
  { key: 'genz', label: 'Gen Z Vibe', desc: 'Fun, relatable, with modern references', color: '#F59E0B', icon: <IconSparkle /> },
  { key: 'socratic', label: 'Socratic Method', desc: 'Uses questions to guide your discovery', color: '#7C3AED', icon: <IconChat /> },
];

const DEFAULT_PROMPTS = [
  { icon: <IconSparkle />, title: 'Key concepts', prompt: 'Can you explain the key concepts in this topic?', color: '#006AA3' },
  { icon: <IconQuiz />, title: 'Practice problems', prompt: 'Give me 3 practice problems on this topic', color: '#7C3AED' },
  { icon: <IconDoc />, title: 'Assignment prep', prompt: 'Walk me through what the assignment is asking for', color: '#D97706' },
  { icon: <IconTarget />, title: 'Weak topics', prompt: 'What should I review if I am struggling with this topic?', color: '#DC2626' },
];

function IconSparkle() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2zm7 11l.8 2.7L22 16l-2.2.3L19 19l-.8-2.7L16 16l2.2-.3L19 13zM5 14l.6 2 2 .6-2 .6L5 19l-.6-1.8-2-.6 2-.6L5 14z" /></svg>; }
function IconBolt() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>; }
function IconChat() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>; }
function IconQuiz() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>; }
function IconDoc() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>; }
function IconTarget() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg>; }
function IconPlus() { return <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>; }
function IconChevronRight() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>; }
function IconSettings() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.929-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function IconSend() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>; }
function IconFile() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>; }
function IconTrash() { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>; }
function IconX() { return <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>; }

const ALLOWED_ATTACHMENT_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);
const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;

function getAttachmentMimeType(file: File): string {
  if (file.type) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'pdf':
      return 'application/pdf';
    case 'docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'txt':
      return 'text/plain';
    default:
      return 'application/octet-stream';
  }
}

export default function AITutorPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { courses } = useCourses();
  const incomingPrompt = (location.state as { prompt?: string; courseId?: number } | null)?.prompt ?? '';
  const incomingCourseId = (location.state as { courseId?: number } | null)?.courseId ?? null;

  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(incomingCourseId);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [activeStyle, setActiveStyle] = useState<TutorStyle>('helpful');
  const [inputValue, setInputValue] = useState(incomingPrompt);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionSummaries, setSessionSummaries] = useState<TutorSessionSummary[]>([]);
  const [suggestedPrompts, setSuggestedPrompts] = useState(DEFAULT_PROMPTS.map((p) => p.prompt));
  const [isSending, setIsSending] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [isSessionDrawerOpen, setIsSessionDrawerOpen] = useState(false);
  const { registerOverlay, closeOthers } = useSidebarDrawer();

  useEffect(() => registerOverlay('ai-tutor-history', () => setIsSessionDrawerOpen(false)), [registerOverlay]);
  const [deletingSessionId, setDeletingSessionId] = useState<number | null>(null);
  const [pendingAttachment, setPendingAttachment] = useState<TutorAttachment | null>(null);
  const [pendingAttachmentLabel, setPendingAttachmentLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const currentCourse = useMemo(
    () => courses.find((course) => course.id === selectedCourseId) ?? null,
    [courses, selectedCourseId],
  );

  useEffect(() => {
    if (!selectedCourseId && courses.length > 0) {
      setSelectedCourseId(courses[0].id);
    }
  }, [courses, selectedCourseId]);

  useEffect(() => {
    if (incomingPrompt) inputRef.current?.focus();
  }, [incomingPrompt]);

  useEffect(() => {
    if (!currentCourse) {
      setMessages([]);
      setSelectedSessionId(null);
      setSessionSummaries([]);
      setError(null);
      setSuggestedPrompts(DEFAULT_PROMPTS.map((p) => p.prompt));
      setIsSessionDrawerOpen(false);
      setDeletingSessionId(null);
      setPendingAttachment(null);
      setPendingAttachmentLabel(null);
      return;
    }

    const courseId = currentCourse.id;
    let cancelled = false;
    async function loadLatestSession() {
      setIsLoadingSession(true);
      setMessages([]);
      setSelectedSessionId(null);
      setError(null);
      setActiveStyle('helpful');
      setSuggestedPrompts(DEFAULT_PROMPTS.map((p) => p.prompt));
      setPendingAttachment(null);
      setPendingAttachmentLabel(null);
      try {
        const sessions = await listTutorSessions(courseId);
        if (cancelled) return;
        setSessionSummaries(sessions);
        if (!sessions.length) {
          setMessages([]);
          setSelectedSessionId(null);
          setError(null);
          return;
        }

        const latest = sessions[0];
        const session = await getTutorSession(latest.id);
        if (cancelled) return;

        setSelectedSessionId(session.id);
        setMessages(
          session.messages.map((message) => ({
            role: message.role,
            content: message.content,
            sources: message.sources,
          })),
        );
        setActiveStyle(session.style);
        setInputValue('');
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load tutor sessions.');
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSession(false);
        }
      }
    }

    void loadLatestSession();
    return () => {
      cancelled = true;
    };
  }, [currentCourse?.id]);

  async function refreshSessionSummaries(courseId: number) {
    const sessions = await listTutorSessions(courseId);
    setSessionSummaries(sessions);
    return sessions;
  }

  async function openSession(sessionId: number) {
    if (!currentCourse || isLoadingSession) return;

    setIsLoadingSession(true);
    setError(null);
    try {
      const session = await getTutorSession(sessionId);
      setSelectedSessionId(session.id);
      setMessages(
        session.messages.map((message) => ({
          role: message.role,
          content: message.content,
          sources: message.sources,
        })),
      );
      setActiveStyle(session.style);
      setInputValue('');
      setPendingAttachment(null);
      setPendingAttachmentLabel(null);
      setIsSessionDrawerOpen(false);
      await refreshSessionSummaries(currentCourse.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tutor session.');
    } finally {
      setIsLoadingSession(false);
    }
  }

  async function removeSession(sessionId: number) {
    if (!currentCourse || deletingSessionId === sessionId) return;

    const confirmed = window.confirm('Delete this chat session? This cannot be undone.');
    if (!confirmed) return;

    setDeletingSessionId(sessionId);
    setError(null);
    try {
      await deleteTutorSession(sessionId);
      const sessions = await refreshSessionSummaries(currentCourse.id);
      if (selectedSessionId === sessionId) {
        const nextSession = sessions.find((session) => session.id !== sessionId);
        if (nextSession) {
          await openSession(nextSession.id);
        } else {
          setSelectedSessionId(null);
          setMessages([]);
          setInputValue('');
          setSuggestedPrompts(DEFAULT_PROMPTS.map((p) => p.prompt));
          setActiveStyle('helpful');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete tutor session.');
    } finally {
      setDeletingSessionId(null);
    }
  }

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(promptOverride?: string) {
    const baseMessage = (promptOverride ?? inputValue).trim();
    const message = baseMessage || (pendingAttachment ? 'Please analyze the attached file and help me understand it.' : '');
    if (!message || !currentCourse || isSending || isLoadingSession) return;

    const nextUserMessage: ChatMessage = { role: 'user', content: message };
    const nextMessages = [...messages, nextUserMessage];
    setMessages(nextMessages);
    setInputValue('');
    setIsSending(true);
    setError(null);
    const attachment = pendingAttachment;

    try {
      const history: TutorChatMessage[] = nextMessages
        .slice(0, -1)
        .map((item) => ({ role: item.role, content: item.content }));

      const response = await chatWithTutor({
        course_id: currentCourse.id,
        message,
        style: activeStyle,
        history,
        session_id: selectedSessionId,
        attachment,
      });

      setSelectedSessionId(response.session_id);
      void refreshSessionSummaries(currentCourse.id);
      setPendingAttachment(null);
      setPendingAttachmentLabel(null);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: response.answer,
          sources: response.sources,
        },
      ]);
      if (response.suggested_prompts?.length) {
        setSuggestedPrompts(response.suggested_prompts);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setMessages((prev) => prev.slice(0, -1));
      setInputValue(baseMessage);
      setPendingAttachment(attachment);
    } finally {
      setIsSending(false);
    }
  }

  async function startNewSession() {
    if (!currentCourse) return;

    setError(null);
    try {
      const session = await createTutorSession({
        course_id: currentCourse.id,
        style: activeStyle,
      });
      setSelectedSessionId(session.id);
      setMessages([]);
      setInputValue('');
      setSuggestedPrompts(DEFAULT_PROMPTS.map((p) => p.prompt));
      setPendingAttachment(null);
      setPendingAttachmentLabel(null);
      void refreshSessionSummaries(currentCourse.id);
      setIsSessionDrawerOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create a new tutor session.');
    }
  }

  function validateAttachmentFile(file: File): string | null {
    const mimeType = getAttachmentMimeType(file);
    if (!ALLOWED_ATTACHMENT_TYPES.has(mimeType)) {
      return 'File type not supported. Accepted: PNG, JPEG, WEBP, GIF, PDF, DOCX, TXT.';
    }
    if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
      return 'File is too large. Maximum size is 10MB.';
    }
    return null;
  }

  async function readFileAsBase64(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  async function handleAttachmentSelected(file: File) {
    if (!currentCourse) {
      setError('Select a class first.');
      return;
    }

    const validationError = validateAttachmentFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      const data_base64 = await readFileAsBase64(file);
      setPendingAttachment({
        file_name: file.name,
        mime_type: getAttachmentMimeType(file),
        data_base64,
      });
      setPendingAttachmentLabel(`${file.name} · ${(file.size / (1024 * 1024)).toFixed(1)} MB`);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the attachment.');
    }
  }

  function openComputerUpload() {
    attachmentInputRef.current?.click();
  }

  const introVisible = messages.length === 0;
  const canSend = Boolean(currentCourse) && !isSending && !isLoadingSession && (inputValue.trim().length > 0 || pendingAttachment);

  const chatHistoryContent = (
    <>
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="min-w-0">
          <p className="text-sm font-bold text-gray-900">Chat history</p>
          <p className="text-[11px] text-gray-500 truncate">
            {currentCourse?.code} · {currentCourse?.name}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsSessionDrawerOpen(false)}
          className="w-8 h-8 rounded-lg text-gray-500 hover:bg-gray-50 flex items-center justify-center"
          aria-label="Close chat history"
        >
          ×
        </button>
      </div>
      <div className="p-3 border-b border-gray-100">
        <button
          type="button"
          onClick={() => void startNewSession()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#023e8a] px-3 py-2 text-sm font-semibold text-white hover:bg-[#023e8a]/90"
        >
          <IconPlus /> New chat
        </button>
      </div>
      <div className="flex-1 overflow-auto p-3 space-y-2">
        {sessionSummaries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 p-4 text-sm text-gray-500">
            No saved chats yet for this class.
          </div>
        ) : (
          sessionSummaries.map((session) => {
            const isActive = session.id === selectedSessionId;
            return (
              <div
                key={session.id}
                role="button"
                tabIndex={0}
                onClick={() => void openSession(session.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    void openSession(session.id);
                  }
                }}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  isActive
                    ? 'border-[#023e8a] bg-[#023e8a]/[0.04]'
                    : 'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{session.title}</p>
                    <p className="text-[11px] text-gray-500 capitalize">
                      {session.style} · {session.message_count} messages
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-[11px] text-gray-400">
                      {new Date(session.last_message_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void removeSession(session.id);
                      }}
                      disabled={deletingSessionId === session.id}
                      className="rounded-md px-2 py-1 text-[11px] font-semibold text-red-500 hover:bg-red-50 disabled:opacity-50"
                      aria-label={`Delete ${session.title}`}
                    >
                      {deletingSessionId === session.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="AI Tutor" />

      <div className="flex" style={{ height: 'calc(100vh - 64px)' }}>
        <AppSidebar selectedCourseId={selectedCourseId} onSelectCourse={setSelectedCourseId} />

        <main className="relative flex-1 flex min-w-0">
          {currentCourse && (
            <>
              {/* Desktop (≥lg): inline width-collapse, unchanged behavior */}
              <aside
                className={`hidden lg:flex overflow-hidden bg-white shadow-sm flex-col flex-shrink-0 transition-[width,opacity] duration-300 ease-in-out ${
                  isSessionDrawerOpen
                    ? 'w-80 opacity-100 border-r border-gray-100'
                    : 'w-0 opacity-0 pointer-events-none border-r-0'
                }`}
              >
                {chatHistoryContent}
              </aside>

              {/* Mobile (<lg): translate-x overlay, no backdrop tint */}
              <div
                className={`lg:hidden absolute left-0 right-0 top-0 bottom-0 z-30 ${isSessionDrawerOpen ? '' : 'pointer-events-none'}`}
                aria-hidden={!isSessionDrawerOpen}
              >
                <div
                  onClick={() => setIsSessionDrawerOpen(false)}
                  className={`absolute inset-0 ${isSessionDrawerOpen ? '' : 'pointer-events-none'}`}
                />
                <aside
                  role="dialog"
                  aria-label="Chat history"
                  className={`absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] bg-white border-r border-gray-100 rounded-r-2xl shadow-xl flex flex-col transition-transform duration-200 ease-out ${
                    isSessionDrawerOpen ? 'translate-x-0' : '-translate-x-full'
                  }`}
                >
                  {chatHistoryContent}
                </aside>
              </div>
            </>
          )}

          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex items-center justify-between px-6 py-3 border-b border-gray-100 bg-white flex-shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsSessionDrawerOpen((value) => {
                    if (!value) closeOthers('ai-tutor-history');
                    return !value;
                  })}
                  disabled={!currentCourse}
                  aria-label="Open chat history"
                  className="w-8 h-8 rounded-lg hover:bg-gray-50 text-gray-500 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <IconChevronRight />
                </button>
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}
                >
                  <IconSparkle />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">
                    {currentCourse ? `${currentCourse.name} Tutor` : 'AI Tutor'}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    {currentCourse ? `Grounded in your ${currentCourse.code} materials` : 'Select a class to begin'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-gray-500 bg-gray-50 border border-gray-100 px-2.5 py-1 rounded-full flex items-center gap-1">
                  <IconChat /> {messages.length}
                </span>
                <button
                  onClick={() => void startNewSession()}
                  disabled={!currentCourse}
                  className="text-[11px] font-semibold text-gray-600 hover:text-gray-900 px-2.5 py-1 rounded-md hover:bg-gray-50 flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <IconPlus /> New chat
                </button>
                <button
                  onClick={() => navigate('/dashboard')}
                  className="text-[11px] font-semibold text-gray-600 hover:text-gray-900 px-2.5 py-1 rounded-md hover:bg-gray-50 flex items-center gap-1 transition-colors"
                >
                  ← Back
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto px-8 py-8">
              <div className="max-w-3xl mx-auto pb-6">
              {introVisible ? (
                <>
                  <div className="flex items-center justify-center gap-2 mb-5">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white shadow-sm flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}
                    >
                      <IconBolt />
                    </div>
                    <span className="font-bold text-xl text-gray-900 tracking-tight">UniPulse</span>
                  </div>

                  <h1 className="text-2xl font-extrabold text-center text-gray-900 leading-tight mb-2">
                    {currentCourse ? `Welcome to your ${currentCourse.name} AI Tutor` : 'Choose a class to start'}
                  </h1>
                  <p className="text-center text-sm text-gray-500 mb-7">
                    {currentCourse
                      ? 'Ask a question and the tutor will answer from your uploaded materials.'
                      : 'Pick a course from the sidebar first.'}
                  </p>

                  {currentCourse && (
                    <>
                      <p className="text-center text-sm font-semibold text-gray-700 mb-3">Choose your tutor style:</p>
                      <div className="grid grid-cols-2 gap-3 mb-7">
                        {TUTOR_STYLES.map((s) => (
                          <button
                            key={s.key}
                            onClick={() => setActiveStyle(s.key)}
                            className={`rounded-xl p-4 text-left border-2 transition-all ${
                              activeStyle === s.key
                                ? 'border-[#023e8a] bg-[#023e8a]/[0.03] shadow-sm'
                                : 'border-gray-100 bg-white hover:border-gray-200 hover:shadow-sm'
                            }`}
                          >
                            <div className="flex flex-col items-center text-center">
                              <div
                                className="w-12 h-12 rounded-full flex items-center justify-center text-white mb-2"
                                style={{ background: s.color }}
                              >
                                <span className="w-5 h-5">{s.icon}</span>
                              </div>
                              <p className="font-bold text-sm text-gray-900">{s.label}</p>
                              <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{s.desc}</p>
                            </div>
                          </button>
                        ))}
                      </div>

                      <p className="text-center text-sm font-semibold text-gray-700 mb-3">Or start with...</p>
                      <div className="space-y-2">
                        {suggestedPrompts.map((prompt, i) => {
                          const spec = DEFAULT_PROMPTS[i] ?? DEFAULT_PROMPTS[0];
                          return (
                            <button
                              key={`${prompt}-${i}`}
                              onClick={() => sendMessage(prompt)}
                              disabled={isSending}
                              className="w-full flex items-center gap-3 p-3 rounded-xl bg-white border border-gray-100 hover:border-[#023e8a]/40 hover:shadow-sm transition-all text-left disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              <div
                                className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                                style={{ background: spec.color + '15', color: spec.color }}
                              >
                                {spec.icon}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-gray-900">{spec.title}</p>
                                <p className="text-xs text-gray-500 truncate">{prompt}</p>
                              </div>
                              <span className="text-gray-300 flex-shrink-0"><IconChevronRight /></span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  {messages.map((message, idx) => (
                    <div
                      key={`${message.role}-${idx}`}
                      className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                          message.role === 'user'
                            ? 'bg-[#023e8a] text-white'
                            : 'bg-white border border-gray-100 text-gray-900 shadow-sm'
                        }`}
                      >
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                        {message.sources && message.sources.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-gray-100/80 space-y-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Sources</p>
                            <div className="flex flex-wrap gap-2">
                              {message.sources.map((source) => (
                                <span
                                  key={source.material_id}
                                  className="inline-flex items-center gap-1 rounded-full bg-gray-50 border border-gray-200 px-2.5 py-1 text-[11px] text-gray-600"
                                >
                                  <IconFile />
                                  {source.title}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isSending && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-white border border-gray-100 shadow-sm text-gray-500 text-sm">
                        Thinking...
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
              )}
              </div>
            </div>

            <div className="border-t border-gray-100 bg-white px-6 py-4 flex-shrink-0">
              <div className="max-w-3xl mx-auto">
              {pendingAttachment && pendingAttachmentLabel && (
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-700">
                  <IconFile />
                  <span className="max-w-[18rem] truncate">{pendingAttachmentLabel}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingAttachment(null);
                      setPendingAttachmentLabel(null);
                    }}
                    className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-gray-500 hover:bg-white hover:text-gray-900"
                    aria-label="Remove attachment"
                  >
                    <IconX />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-2xl p-1.5 pl-2">
                <button
                  type="button"
                  onClick={openComputerUpload}
                  className="w-8 h-8 rounded-lg text-gray-400 hover:bg-white hover:text-[#023e8a] flex items-center justify-center flex-shrink-0 transition-colors"
                  title="Add attachment from computer"
                >
                  <IconPlus />
                </button>
                <button
                  type="button"
                  onClick={openComputerUpload}
                  className="w-8 h-8 rounded-lg text-gray-400 hover:bg-white hover:text-[#023e8a] flex items-center justify-center flex-shrink-0 transition-colors"
                  title="Add attachment from computer"
                >
                  <IconFile />
                </button>
                <input
                  ref={attachmentInputRef}
                  type="file"
                  className="hidden"
                  accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.docx,.txt"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      void handleAttachmentSelected(file);
                    }
                    e.target.value = '';
                  }}
                />
                <input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage();
                    }
                  }}
                  placeholder={currentCourse ? 'Message your tutor...' : 'Select a class first...'}
                  disabled={!currentCourse || isSending}
                  className="flex-1 bg-transparent text-sm text-gray-900 placeholder-gray-400 px-2 py-2 focus:outline-none disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  onClick={() => void sendMessage()}
                  disabled={!canSend}
                  className="w-9 h-9 rounded-xl text-white flex items-center justify-center flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: 'linear-gradient(135deg, #006AA3, #03045E)' }}
                >
                  <IconSend />
                </button>
              </div>
              <p className="text-[10px] text-gray-400 text-center mt-2">
                Answers are grounded in your uploaded materials and current class context.
              </p>
              {error && <p className="text-xs text-red-500 text-center mt-2">{error}</p>}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
