import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AppTopBar from '../components/AppTopBar';
import * as authService from '../services/auth-service';

// --- Icons ---

function IconUser()    { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 7.5a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.25a7.5 7.5 0 1115 0" /></svg>; }
function IconBell()    { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>; }
function IconTarget()  { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg>; }
function IconSparkle() { return <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2zm7 11l.8 2.7L22 16l-2.2.3L19 19l-.8-2.7L16 16l2.2-.3L19 13zM5 14l.6 2 2 .6-2 .6L5 19l-.6-1.8-2-.6 2-.6L5 14z" /></svg>; }
function IconPalette() { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 110-18 9 9 0 016 15.708A1.5 1.5 0 0117 21h-1.5a1.5 1.5 0 010-3h.75a.75.75 0 00.75-.75v-.75a3 3 0 00-3-3H10.5a3 3 0 00-3 3 3 3 0 01-3 3" /><circle cx="7.5" cy="10.5" r="1" fill="currentColor" /><circle cx="11" cy="7" r="1" fill="currentColor" /><circle cx="15" cy="8.5" r="1" fill="currentColor" /></svg>; }
function IconShield()  { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 5-4 8.5-9 9-5-.5-9-4-9-9V5l9-3 9 3v7z" /></svg>; }
function IconUpload()  { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>; }
function IconChat()    { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.76c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>; }
function IconClock()   { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" d="M12 7v5l3 2" /></svg>; }

// --- Reusable components ---

function SectionCard({
  icon, title, subtitle, children,
}: { icon: React.ReactNode; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white border border-gray-100 shadow-sm p-6 mb-5">
      <div className="flex items-center gap-3 mb-5">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #03045E 0%, #023e8a 60%, #006AA3 100%)' }}
        >
          {icon}
        </div>
        <div>
          <h2 className="text-base font-bold text-gray-900 leading-tight">{title}</h2>
          <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${on ? 'bg-[#023e8a]' : 'bg-gray-300'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${on ? 'translate-x-5' : ''}`}
      />
    </button>
  );
}

function ToggleRow({
  icon, title, sub, value, onChange,
}: { icon: React.ReactNode; title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-4 py-4 border-t border-gray-100 first:border-t-0 first:pt-1">
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center text-white flex-shrink-0"
        style={{ background: 'linear-gradient(135deg, #03045E 0%, #023e8a 60%, #006AA3 100%)' }}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900">{title}</p>
        <p className="text-xs text-gray-500 mt-0.5">{sub}</p>
      </div>
      <Toggle on={value} onChange={onChange} />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] font-bold tracking-wider text-gray-500 uppercase mb-1.5">{label}</label>
      {children}
    </div>
  );
}

// --- Page ---

export default function ProfilePage() {
  const { user, updateUser, uploadAvatar, changePassword, logout } = useAuth();
  const navigate = useNavigate();

  const initial = (user?.name?.[0] ?? 'U').toUpperCase();
  const avatarUrl = user?.avatar_url ?? null;

  const [displayName, setDisplayName] = useState(user?.name ?? '');
  const [university, setUniversity] = useState(user?.university ?? '');
  const [studentId, setStudentId] = useState(user?.student_id ?? '');

  const [notifTutor, setNotifTutor] = useState(true);
  const [notifWeekly, setNotifWeekly] = useState(true);

  const [hours, setHours] = useState(10);
  const [session, setSession] = useState<'25' | '45' | '60' | '90'>('45');
  const [autoGoals, setAutoGoals] = useState(true);
  const [quietFrom, setQuietFrom] = useState('22:00');
  const [quietTo, setQuietTo] = useState('07:30');

  const [style, setStyle] = useState<'concise' | 'detailed' | 'socratic'>('detailed');
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('light');

  // Change password form
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Save state
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Avatar upload
  const [avatarUploading, setAvatarUploading] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteEmail, setDeleteEmail] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Sync form fields when user changes (e.g. after refresh)
  useEffect(() => {
    if (user) {
      setDisplayName(user.name);
      setUniversity(user.university ?? '');
      setStudentId(user.student_id ?? '');
    }
  }, [user]);

  const location = useLocation();
  const activeSection = location.hash.replace('#', '') || 'profile';
  const sliderPct = ((hours - 2) / (40 - 2)) * 100;

  async function handleSave() {
    setSaving(true);
    setSaveMsg(null);
    try {
      await updateUser({
        name: displayName,
        university: university || undefined,
        student_id: studentId || undefined,
      });
      setSaveMsg({ type: 'success', text: 'Changes saved.' });
    } catch (err) {
      setSaveMsg({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save.' });
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    if (user) {
      setDisplayName(user.name);
      setUniversity(user.university ?? '');
      setStudentId(user.student_id ?? '');
    }
    setSaveMsg(null);
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    try {
      await uploadAvatar(file);
    } catch (err) {
      setSaveMsg({ type: 'error', text: err instanceof Error ? err.message : 'Avatar upload failed.' });
    } finally {
      setAvatarUploading(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  }

  async function handleChangePassword() {
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters.');
      return;
    }
    try {
      await changePassword({ current_password: currentPassword, new_password: newPassword });
      setShowPasswordForm(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSaveMsg({ type: 'success', text: 'Password changed successfully.' });
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Failed to change password.');
    }
  }

  async function handleDeleteAccount() {
    if (deleteEmail !== user?.email) {
      return;
    }
    setDeleting(true);
    try {
      await authService.deleteAccount();
      await logout();
      navigate('/');
    } catch (err) {
      setDeleting(false);
      setSaveMsg({ type: 'error', text: err instanceof Error ? err.message : 'Failed to delete account. Try refreshing the page.' });
      setShowDeleteConfirm(false);
    }
  }

  return (
    <div className="min-h-screen text-gray-900" style={{ backgroundColor: '#f8f9fa' }}>
      <AppTopBar activePage="Profile" />

      <main className="max-w-3xl mx-auto px-4 py-4 md:px-8 md:py-8">

        <nav className="flex gap-2 overflow-x-auto pb-4 mb-2">
          {[
            ['profile', 'Profile'],
            ['notifications', 'Notifications'],
            ['study', 'Study preferences'],
            ['tutor', 'AI Tutor'],
            ['appearance', 'Appearance'],
            ['account', 'Delete profile'],
          ].map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors flex-shrink-0 ${
                activeSection === id
                  ? 'bg-[#023e8a] text-white border-[#023e8a]'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a]'
              }`}
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Profile */}
        <div id="profile">
          <SectionCard icon={<IconUser />} title="Profile" subtitle="How you appear in UniPulse and to your study groups.">
            <div className="flex items-center gap-5 pb-5 border-b border-gray-100 mb-5">
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="w-22 h-22 rounded-full object-cover shadow-md"
                    style={{ width: 88, height: 88 }}
                  />
                ) : (
                  <div
                    className="rounded-full flex items-center justify-center text-white text-3xl font-extrabold shadow-md"
                    style={{
                      width: 88, height: 88,
                      background: 'radial-gradient(circle at 32% 30%, #2a5cc8 0%, #143b96 45%, #0b2a72 100%)',
                    }}
                  >
                    {initial}
                  </div>
                )}
                {avatarUploading && (
                  <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center">
                    <svg className="w-5 h-5 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-gray-900">{user?.name ?? ''}</p>
                <p className="text-xs text-gray-500 mt-0.5">{user?.email ?? ''}{university ? ` · ${university}` : ''}</p>
                {user?.is_verified === false && (
                  <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-yellow-50 text-yellow-700 border border-yellow-200">
                    Email not verified
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <button
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={avatarUploading}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 h-9 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a] transition-colors disabled:opacity-50"
                >
                  <IconUpload /> Upload
                </button>
                <button
                  onClick={async () => {
                    await authService.updateProfile({ student_id: undefined });
                  }}
                  className="text-xs font-semibold px-3 h-9 rounded-lg text-gray-500 hover:text-gray-800 transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Display name">
                <input
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  className="w-full h-10 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/15"
                />
              </Field>
              <Field label="Email">
                <div className="w-full h-10 border border-gray-100 rounded-lg px-3 text-sm bg-gray-50 text-gray-500 flex items-center select-none">
                  {user?.email ?? ''}
                </div>
              </Field>
              <Field label="University">
                <select
                  value={university}
                  onChange={e => setUniversity(e.target.value)}
                  className="w-full h-10 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/15"
                >
                  <option value="">Select your university</option>
                  <option>University of Sydney</option>
                  <option>University of New South Wales</option>
                  <option>University of Melbourne</option>
                  <option>Monash University</option>
                </select>
              </Field>
              <Field label="Student ID">
                <input
                  value={studentId}
                  onChange={e => setStudentId(e.target.value)}
                  placeholder="e.g. 510 442 778"
                  className="w-full h-10 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/15"
                />
              </Field>
            </div>

            {/* Password section */}
            <div className="mt-5 pt-4 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Password</p>
                  <p className="text-xs text-gray-500 mt-0.5">Change your account password</p>
                </div>
                <button
                  onClick={() => { setShowPasswordForm(v => !v); setPasswordError(''); }}
                  className="text-xs font-semibold px-4 h-9 rounded-lg border border-gray-200 hover:border-[#023e8a] hover:text-[#023e8a] transition-colors"
                >
                  {showPasswordForm ? 'Cancel' : 'Change password'}
                </button>
              </div>

              {showPasswordForm && (
                <div className="mt-4 grid grid-cols-1 gap-3">
                  <Field label="Current password">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={e => setCurrentPassword(e.target.value)}
                      className="w-full h-10 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/15"
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="New password">
                      <input
                        type="password"
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        className="w-full h-10 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/15"
                      />
                    </Field>
                    <Field label="Confirm new password">
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        className="w-full h-10 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:border-[#023e8a] focus:ring-2 focus:ring-[#023e8a]/15"
                      />
                    </Field>
                  </div>
                  {passwordError && <p className="text-xs text-red-600">{passwordError}</p>}
                  <div className="flex justify-end">
                    <button
                      onClick={handleChangePassword}
                      className="text-sm font-semibold px-5 h-9 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white transition-colors"
                    >
                      Update password
                    </button>
                  </div>
                </div>
              )}
            </div>
          </SectionCard>
        </div>

        {/* Notifications */}
        <div id="notifications">
          <SectionCard icon={<IconBell />} title="Notifications" subtitle="We'll only ping you when it matters. Customize what reaches your inbox and devices.">
            <ToggleRow icon={<IconChat />} title="AI Tutor responses" sub="Get notified when long-running answers finish processing" value={notifTutor} onChange={setNotifTutor} />
            <ToggleRow icon={<IconClock />} title="Weekly goal summary" sub="Sunday 6pm recap of completed goals, hours and streak" value={notifWeekly} onChange={setNotifWeekly} />
          </SectionCard>
        </div>

        {/* Study Preferences */}
        <div id="study">
          <SectionCard icon={<IconTarget />} title="Study preferences" subtitle="UniPulse uses these to plan your week and pace your AI tutor.">
            <Field label="Weekly study hour goal">
              <div className="flex items-center gap-5 bg-gray-50 border border-gray-100 rounded-xl px-4 py-4">
                <div className="text-3xl font-extrabold text-[#023e8a] min-w-[96px]">
                  {hours}<span className="text-xs font-semibold text-gray-500 ml-1">hrs / wk</span>
                </div>
                <div className="flex-1">
                  <input type="range" min={2} max={40} step={1} value={hours} onChange={e => setHours(+e.target.value)}
                    className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                    style={{ background: `linear-gradient(to right, #023e8a 0%, #023e8a ${sliderPct}%, #d6dae7 ${sliderPct}%, #d6dae7 100%)` }}
                  />
                  <div className="flex justify-between text-[10px] text-gray-400 mt-2">
                    <span>2 hrs</span><span>10</span><span>20</span><span>30</span><span>40 hrs</span>
                  </div>
                </div>
              </div>
            </Field>

            <div className="flex items-center justify-between py-4 mt-2 border-t border-gray-100">
              <div>
                <p className="text-sm font-semibold text-gray-900">Preferred session length</p>
                <p className="text-xs text-gray-500 mt-0.5">Used when generating focused study blocks</p>
              </div>
              <div className="inline-flex bg-gray-100 border border-gray-200 rounded-xl p-1 gap-0.5">
                {(['25', '45', '60', '90'] as const).map(s => (
                  <button key={s} onClick={() => setSession(s)}
                    className={`h-8 px-4 text-xs font-semibold rounded-lg transition-colors ${session === s ? 'bg-white text-[#023e8a] shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                  >{s} min</button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between py-4 border-t border-gray-100">
              <div>
                <p className="text-sm font-semibold text-gray-900">Auto-generate weekly goals</p>
                <p className="text-xs text-gray-500 mt-0.5">Build your goal list from upcoming deadlines every Sunday</p>
              </div>
              <Toggle on={autoGoals} onChange={setAutoGoals} />
            </div>

            <div className="flex items-center justify-between py-4 border-t border-gray-100">
              <div>
                <p className="text-sm font-semibold text-gray-900">Quiet hours</p>
                <p className="text-xs text-gray-500 mt-0.5">No notifications during these hours</p>
              </div>
              <div className="flex items-center gap-2">
                <input value={quietFrom} onChange={e => setQuietFrom(e.target.value)} className="w-24 h-9 border border-gray-200 rounded-lg px-3 text-sm text-center focus:outline-none focus:border-[#023e8a]" />
                <span className="text-xs text-gray-400">to</span>
                <input value={quietTo} onChange={e => setQuietTo(e.target.value)} className="w-24 h-9 border border-gray-200 rounded-lg px-3 text-sm text-center focus:outline-none focus:border-[#023e8a]" />
              </div>
            </div>
          </SectionCard>
        </div>

        {/* AI Tutor */}
        <div id="tutor">
          <SectionCard icon={<IconSparkle />} title="AI Tutor" subtitle="Customize how your 24/7 tutor explains things.">
            <Field label="Response style">
              <div className="grid grid-cols-3 gap-3">
                {([
                  ['concise', 'Concise', 'Short, direct answers. Good for revision and quick check-ins.'],
                  ['detailed', 'Detailed', 'Step-by-step explanations with worked examples and references.'],
                  ['socratic', 'Socratic', 'Answers with guiding questions so you arrive at the answer yourself.'],
                ] as const).map(([id, name, desc]) => {
                  const on = style === id;
                  return (
                    <button key={id} onClick={() => setStyle(id)}
                      className={`text-left p-4 rounded-xl border transition-all ${on ? 'border-[#023e8a] bg-[#023e8a]/5 ring-2 ring-[#023e8a]/15' : 'border-gray-200 hover:border-gray-300'}`}
                    >
                      <div className="flex items-center gap-2 font-bold text-sm text-gray-900 mb-1">
                        <span className={`w-2 h-2 rounded-full ${on ? 'bg-[#023e8a] ring-2 ring-[#023e8a]/30' : 'bg-gray-300'}`} />
                        {name}
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
                    </button>
                  );
                })}
              </div>
            </Field>
          </SectionCard>
        </div>

        {/* Appearance */}
        <div id="appearance">
          <SectionCard icon={<IconPalette />} title="Appearance" subtitle="Theme and accent. The whole UniPulse palette adapts.">
            <Field label="Theme">
              <div className="grid grid-cols-3 gap-3">
                {(['light', 'dark', 'system'] as const).map(t => {
                  const on = theme === t;
                  const bg = t === 'light' ? '#ffffff' : t === 'dark' ? '#0c1426' : 'linear-gradient(90deg, #ffffff 50%, #0c1426 50%)';
                  const inner = t === 'light' ? '#eaf0fb' : t === 'dark' ? '#1a2547' : 'linear-gradient(90deg, #eaf0fb 50%, #1a2547 50%)';
                  return (
                    <button key={t} onClick={() => setTheme(t)}
                      className={`p-3 rounded-xl border transition-all ${on ? 'border-[#023e8a] ring-2 ring-[#023e8a]/15' : 'border-gray-200 hover:border-gray-300'}`}
                    >
                      <div className="h-24 rounded-lg border border-gray-100 mb-2 relative overflow-hidden" style={{ background: bg }}>
                        <span className="absolute top-2.5 left-2.5 w-9 h-1.5 rounded-full bg-[#023e8a]" />
                        <span className="absolute top-6 left-2.5 right-2.5 h-9 rounded" style={{ background: inner }} />
                      </div>
                      <div className="flex items-center justify-between text-xs font-semibold capitalize text-gray-900">
                        {t}
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center ${on ? 'bg-[#023e8a]' : 'border-2 border-gray-300'}`}>
                          {on && <svg className="w-2.5 h-2.5" viewBox="0 0 20 20" fill="white"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Field>
          </SectionCard>
        </div>

        {/* Delete Profile */}
        <div id="account">
          <SectionCard icon={<IconShield />} title="Delete profile" subtitle="Permanently close your UniPulse account and remove all your data.">
            {!showDeleteConfirm ? (
              <div className="flex items-center gap-4 border border-red-100 bg-red-50/40 rounded-xl p-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-red-100 text-red-600 flex-shrink-0">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-red-800">Delete account</p>
                  <p className="text-xs text-red-700/70 mt-0.5">Permanently removes your profile, classes, uploads and AI history. This cannot be undone.</p>
                </div>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="text-xs font-semibold px-4 h-9 rounded-lg bg-red-600 hover:bg-red-700 text-white flex-shrink-0 transition-colors"
                >
                  Delete account
                </button>
              </div>
            ) : (
              <div className="border border-red-200 bg-red-50/60 rounded-xl p-5 space-y-4">
                <p className="text-sm font-bold text-red-800">Are you sure?</p>
                <p className="text-xs text-red-700">Type your email address <strong>{user?.email}</strong> to confirm deletion.</p>
                <input
                  value={deleteEmail}
                  onChange={e => setDeleteEmail(e.target.value)}
                  placeholder={user?.email ?? ''}
                  className="w-full h-10 border border-red-200 rounded-lg px-3 text-sm focus:outline-none focus:border-red-400"
                />
                <div className="flex gap-3 justify-end">
                  <button onClick={() => { setShowDeleteConfirm(false); setDeleteEmail(''); }} className="text-xs font-semibold px-4 h-9 rounded-lg border border-gray-200 text-gray-600 hover:border-gray-400 transition-colors">
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteAccount}
                    disabled={deleteEmail !== user?.email || deleting}
                    className="text-xs font-semibold px-4 h-9 rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-50"
                  >
                    {deleting ? 'Deleting…' : 'Permanently delete'}
                  </button>
                </div>
              </div>
            )}
          </SectionCard>
        </div>

        {/* Save changes */}
        <SectionCard
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
          title="Save changes"
          subtitle="Review your changes and save when you're ready."
        >
          <div className="flex items-center justify-between">
            <div>
              {saveMsg ? (
                <p className={`text-sm font-semibold ${saveMsg.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>{saveMsg.text}</p>
              ) : (
                <p className="text-sm text-gray-500">Changes won't take effect until you save.</p>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={handleDiscard} className="text-sm font-semibold px-5 h-10 rounded-lg border border-gray-200 text-gray-600 hover:border-gray-400 hover:text-gray-900 transition-colors">
                Discard
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="text-sm font-semibold px-5 h-10 rounded-lg bg-[#023e8a] hover:bg-[#03045E] text-white transition-colors disabled:opacity-70"
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        </SectionCard>

      </main>
    </div>
  );
}
