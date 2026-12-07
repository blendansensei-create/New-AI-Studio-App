import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Copy,
  History,
  ImagePlus,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  LanguageCode,
  PracticeLogEntry,
  PupilProfile,
  STRAND_META,
  TeacherProfile,
  YEAR_GROUPS,
  YearGroup,
} from '../types/maths';
import { SUPPORT_LANGUAGES } from '../data/translations';
import {
  createPupilWithJoinCode,
  deletePupilRecord,
  fetchPupilLogs,
  hashPin,
  regeneratePupilJoinCode,
  updateTeacherPin,
} from '../services/firestoreService';
import { PinPadCard } from './PinLockModal';
import { SchoolCrest } from './SchoolCrest';

interface TeacherHubProps {
  user: User | null;
  teacherProfile: TeacherProfile | null;
  pupils: PupilProfile[];
  activePupilId: string;
  isUnlocked: boolean;
  customCrestUrl?: string;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUnlock: () => void;
  onLock: () => void;
  onPinUpdated: (newHash: string) => void;
  onLaunchPupilPractice: (pupil: PupilProfile) => void;
  onSetCustomCrest: (dataUrl: string | undefined) => void;
}

export const TeacherHub: React.FC<TeacherHubProps> = ({
  user,
  teacherProfile,
  pupils,
  activePupilId,
  isUnlocked,
  customCrestUrl,
  onSignIn,
  onSignOut,
  onUnlock,
  onLock,
  onPinUpdated,
  onLaunchPupilPractice,
  onSetCustomCrest,
}) => {
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifyingPin, setVerifyingPin] = useState(false);

  // Add pupil form
  const [newFirstName, setNewFirstName] = useState('');
  const [newYearGroup, setNewYearGroup] = useState<YearGroup>('P4');
  const [newLang, setNewLang] = useState<LanguageCode>('none');
  const [creatingPupil, setCreatingPupil] = useState(false);

  // Settings: change PIN
  const [showPinSettings, setShowPinSettings] = useState(false);
  const [newPinValue, setNewPinValue] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState<string | null>(null);

  // Selected pupil log drawer
  const [inspectingPupil, setInspectingPupil] = useState<PupilProfile | null>(null);
  const [inspectedLogs, setInspectedLogs] = useState<PracticeLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Copy feedback
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  /* ==========================================================================
     STATE 1: NOT SIGNED IN WITH GOOGLE
     ========================================================================== */
  if (!user) {
    return (
      <div className="max-w-xl mx-auto bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-7 sm:p-9 text-center">
        <div className="flex justify-center">
          <SchoolCrest size={64} customCrestUrl={customCrestUrl} />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-[#1C2621]">St. Kieran&apos;s Teacher Hub</h1>
        <p className="mt-2 text-sm text-[#526058] leading-relaxed">
          Sign in with your Google account to manage your class roster, track per-pupil Northern Ireland strand mastery,
          set your 4-digit Teacher PIN, and generate private 6-character Pupil Join Codes for Home Practice sync.
        </p>

        <button
          onClick={onSignIn}
          className="mt-6 min-h-[48px] px-6 py-3 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-sm font-semibold hover:bg-[#143326] inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          Sign in with Google
        </button>

        <p className="mt-5 text-xs text-[#6A7870]">
          Pupil first names and progress sync securely to your teacher account. Parents link only their own child using a 6-character code.
        </p>
      </div>
    );
  }

  /* ==========================================================================
     STATE 2: LOCKED BEHIND 4-DIGIT TEACHER PIN
     ========================================================================== */
  if (!isUnlocked) {
    const handleVerifyPin = async (entered: string) => {
      if (!teacherProfile) return;
      setVerifyingPin(true);
      setPinError(null);
      try {
        const enteredHash = await hashPin(entered, user.uid);
        if (enteredHash === teacherProfile.pinHash) {
          onUnlock();
        } else {
          setPinError('Incorrect 4-digit PIN. Please try again.');
        }
      } finally {
        setVerifyingPin(false);
      }
    };

    return (
      <div className="space-y-4 py-2">
        <PinPadCard
          title="Teacher Hub Locked"
          subtitle="Enter your 4-digit Teacher PIN to access class logs and join codes. (First-time default PIN is 1234 — change it inside Settings.)"
          errorMessage={pinError}
          verifying={verifyingPin}
          onComplete={handleVerifyPin}
        />
        <div className="text-center">
          <button
            onClick={onSignOut}
            className="text-xs font-medium text-[#526058] hover:text-[#1C2621] underline underline-offset-4 cursor-pointer"
          >
            Sign out ({user.email})
          </button>
        </div>
      </div>
    );
  }

  /* ==========================================================================
     STATE 3: UNLOCKED TEACHER HUB DASHBOARD
     ========================================================================== */
  const handleAddPupil = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFirstName.trim() || creatingPupil) return;
    setCreatingPupil(true);
    try {
      await createPupilWithJoinCode(user.uid, newFirstName.trim(), newYearGroup, newLang);
      setNewFirstName('');
    } finally {
      setCreatingPupil(false);
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPinValue)) {
      setPinSavedMsg('PIN must be exactly 4 digits (0–9).');
      return;
    }
    const updatedHash = await updateTeacherPin(user.uid, newPinValue);
    onPinUpdated(updatedHash);
    setNewPinValue('');
    setPinSavedMsg('4-digit Teacher PIN updated.');
    setTimeout(() => setPinSavedMsg(null), 3000);
  };

  const handleInspectLogs = async (pupil: PupilProfile) => {
    setInspectingPupil(pupil);
    setLoadingLogs(true);
    try {
      const rows = await fetchPupilLogs(pupil.id, 30);
      setInspectedLogs(rows);
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleRegenerateCode = async (pupil: PupilProfile) => {
    setActionBusyId(pupil.id);
    try {
      await regeneratePupilJoinCode(pupil);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeletePupil = async (pupil: PupilProfile) => {
    setActionBusyId(pupil.id);
    try {
      await deletePupilRecord(pupil);
      setConfirmDeleteId(null);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCrestUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSetCustomCrest(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const classTotalStars = pupils.reduce((sum, p) => sum + (p.totalStars || 0), 0);
  const classAvgMastery =
    pupils.length > 0
      ? Math.round(
          pupils.reduce(
            (sum, p) =>
              sum +
              (p.strandMastery.number +
                p.strandMastery.measures +
                p.strandMastery.shape_space +
                p.strandMastery.handling_data) /
                4,
            0
          ) / pupils.length
        )
      : 0;

  return (
    <div className="space-y-7">
      {/* Teacher Header & Quick Controls */}
      <section className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#526058]">
              {teacherProfile?.schoolName || "St. Kieran's Primary School"} · Signed in as {user.email}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-[#1C2621]">Teacher Hub</h1>
            <p className="mt-1 text-xs text-[#526058]">
              Auto-lock is active: Teacher Hub locks automatically the moment any child starts practising.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setShowPinSettings((s) => !s)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#DED7C6] bg-[#F7F4EC] text-xs font-semibold text-[#1C2621] hover:bg-[#EFE9DA] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-[#1B4332]" />
              PIN &amp; Crest Settings
            </button>
            <button
              onClick={onLock}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-xs font-semibold hover:bg-[#143326] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Lock Hub Now
            </button>
            <button
              onClick={onSignOut}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-[#DED7C6] text-xs font-semibold text-[#526058] hover:text-[#1C2621] hover:bg-[#F7F4EC] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-5 pt-5 border-t border-[#EAE4D4] grid grid-cols-3 gap-4 tabular-nums">
          <div>
            <div className="text-xs text-[#526058]">Registered Pupils</div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#1C2621]">{pupils.length}</div>
          </div>
          <div>
            <div className="text-xs text-[#526058]">Class Average Mastery</div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#1B4332]">{classAvgMastery}%</div>
          </div>
          <div>
            <div className="text-xs text-[#526058]">Total Class Stars</div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#A67C2E]">{classTotalStars}</div>
          </div>
        </div>

        {/* Expandable PIN & School Crest Settings */}
        {showPinSettings && (
          <div className="mt-5 pt-5 border-t border-[#EAE4D4] grid grid-cols-1 md:grid-cols-2 gap-6">
            <form onSubmit={handleSavePin} className="space-y-3">
              <h3 className="text-sm font-semibold text-[#1C2621]">Change 4-Digit Teacher PIN</h3>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPinValue}
                  onChange={(e) => setNewPinValue(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="New 4-digit PIN"
                  className="min-h-[44px] w-44 rounded-xl border border-[#DED7C6] bg-[#F7F4EC] px-3.5 text-sm font-mono tracking-widest text-[#1C2621] focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-xs font-semibold hover:bg-[#143326] cursor-pointer"
                >
                  Save PIN
                </button>
              </div>
              {pinSavedMsg && <p className="text-xs font-medium text-[#1B4332]">{pinSavedMsg}</p>}
            </form>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#1C2621]">School Crest Image (Optional Override)</h3>
              <div className="flex flex-wrap items-center gap-3">
                <label className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DED7C6] bg-[#F7F4EC] text-xs font-semibold text-[#1C2621] hover:bg-[#EFE9DA] inline-flex items-center gap-2 cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-[#1B4332]" />
                  Upload Official Crest PNG/SVG
                  <input type="file" accept="image/png,image/svg+xml,image/jpeg" onChange={handleCrestUpload} className="hidden" />
                </label>
                {customCrestUrl && (
                  <button
                    type="button"
                    onClick={() => onSetCustomCrest(undefined)}
                    className="text-xs font-medium text-[#526058] underline cursor-pointer"
                  >
                    Restore Default Crest
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Add Pupil Form */}
      <section className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-[#1C2621]">Add Pupil to Class</h2>
        <p className="text-xs text-[#526058] mt-0.5">
          Only first names or classroom nicknames are needed. A private 6-character Home Practice Join Code is created automatically.
        </p>

        <form onSubmit={handleAddPupil} className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            required
            maxLength={40}
            value={newFirstName}
            onChange={(e) => setNewFirstName(e.target.value)}
            placeholder="Pupil first name (e.g. Aoife)"
            className="sm:col-span-4 min-h-[46px] rounded-xl border border-[#DED7C6] bg-[#F7F4EC] px-3.5 text-sm text-[#1C2621] focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          />
          <select
            value={newYearGroup}
            onChange={(e) => setNewYearGroup(e.target.value as YearGroup)}
            aria-label="Pupil year group"
            className="sm:col-span-2 min-h-[46px] rounded-xl border border-[#DED7C6] bg-[#F7F4EC] px-3 text-sm font-medium text-[#1C2621]"
          >
            {YEAR_GROUPS.map((yg) => (
              <option key={yg.id} value={yg.id}>
                {yg.id} ({yg.ages})
              </option>
            ))}
          </select>
          <select
            value={newLang}
            onChange={(e) => setNewLang(e.target.value as LanguageCode)}
            aria-label="Pupil support language"
            className="sm:col-span-3 min-h-[46px] rounded-xl border border-[#DED7C6] bg-[#F7F4EC] px-3 text-sm text-[#1C2621]"
          >
            <option value="none">Language: English only</option>
            {SUPPORT_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nameEn} ({l.nativeName})
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={creatingPupil || !newFirstName.trim()}
            className="sm:col-span-3 min-h-[46px] rounded-xl bg-[#1B4332] text-[#FFFDF9] text-sm font-semibold hover:bg-[#143326] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {creatingPupil ? 'Creating...' : 'Add Pupil'}
          </button>
        </form>
      </section>

      {/* Pupil Roster, Mastery Bars & 6-Character Join Codes */}
      <section className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="text-lg font-semibold text-[#1C2621]">Class Roster &amp; Mastery Overview</h2>
          <span className="text-xs text-[#526058]">
            Tap &ldquo;Launch &amp; Lock&rdquo; before handing an iPad to a child
          </span>
        </div>

        {pupils.length === 0 ? (
          <p className="text-sm text-[#526058] py-4">
            No pupils added yet. Create your first pupil profile above to start tracking mastery and generating Home Practice Join Codes.
          </p>
        ) : (
          <div className="divide-y divide-[#EAE4D4]">
            {pupils.map((pupil) => {
              const accuracy =
                pupil.totalAttempted > 0
                  ? Math.round((pupil.totalCorrect / pupil.totalAttempted) * 100)
                  : 0;
              const isSelected = pupil.id === activePupilId;

              return (
                <div key={pupil.id} className="py-5 first:pt-1 last:pb-1 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-[#1C2621]">
                          {pupil.firstName}
                        </h3>
                        <span className="text-xs font-mono text-[#526058]">
                          {pupil.yearGroup}
                        </span>
                        <span className="text-xs text-[#526058]" aria-hidden="true">·</span>
                        <span className="text-xs font-mono text-[#A67C2E] tabular-nums">
                          {pupil.totalStars} stars
                        </span>
                        <span className="text-xs text-[#526058]" aria-hidden="true">·</span>
                        <span className="text-xs text-[#526058] tabular-nums">
                          {accuracy}% accuracy ({pupil.totalAttempted} Qs)
                        </span>
                        {isSelected && (
                          <span className="text-xs font-semibold text-[#1B4332]">· Active on iPad</span>
                        )}
                      </div>

                      {/* 6-Character Home Practice Join Code */}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-[#526058]">Parent Home Join Code:</span>
                        <code className="font-mono font-bold tracking-widest text-sm text-[#1B4332] bg-[#EBF1EC] px-2.5 py-1 rounded-lg tabular-nums">
                          {pupil.joinCode}
                        </code>
                        <button
                          onClick={() => handleCopyCode(pupil.joinCode)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[#DED7C6] text-[#1C2621] hover:bg-[#F7F4EC] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedCode === pupil.joinCode ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#1B4332]" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Copy
                            </>
                          )}
                        </button>
                        <button
                          disabled={actionBusyId === pupil.id}
                          onClick={() => handleRegenerateCode(pupil)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[#DED7C6] text-[#526058] hover:text-[#1C2621] hover:bg-[#F7F4EC] inline-flex items-center gap-1 cursor-pointer"
                          title="Generate a fresh 6-character code"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> New Code
                        </button>
                      </div>
                    </div>

                    {/* Row Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={() => onLaunchPupilPractice(pupil)}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-xs font-semibold hover:bg-[#143326] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Launch &amp; Lock
                      </button>
                      <button
                        onClick={() => handleInspectLogs(pupil)}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#DED7C6] bg-[#F7F4EC] text-xs font-semibold text-[#1C2621] hover:bg-[#EFE9DA] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        Logs
                      </button>
                      {confirmDeleteId === pupil.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            disabled={actionBusyId === pupil.id}
                            onClick={() => handleDeletePupil(pupil)}
                            className="min-h-[42px] px-3 rounded-xl bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                          >
                            Confirm Remove
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[42px] px-2.5 rounded-xl border border-[#DED7C6] text-xs text-[#526058] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(pupil.id)}
                          className="min-h-[42px] min-w-[42px] rounded-xl border border-[#DED7C6] text-[#526058] hover:text-[#B91C1C] hover:border-[#B91C1C]/40 flex items-center justify-center cursor-pointer"
                          aria-label={`Remove ${pupil.firstName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4-Strand Mastery Mini Bars */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(['number', 'measures', 'shape_space', 'handling_data'] as const).map((s) => {
                      const val = pupil.strandMastery[s] || 0;
                      const lvl = pupil.adaptiveLevels[s] || 1;
                      return (
                        <div key={s} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] tabular-nums">
                            <span className="text-[#526058] font-medium">{STRAND_META[s].shortLabel}</span>
                            <span className="font-mono text-[#1C2621]">
                              L{lvl} · {val}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#EAE4D4] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#1B4332]"
                              style={{ width: `${Math.max(4, val)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pupil Progress Log Modal */}
      {inspectingPupil && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2621]/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[82vh] overflow-y-auto rounded-2xl bg-[#FFFDF9] border border-[#DED7C6] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-[#1C2621]">
                  {inspectingPupil.firstName}&apos;s Practice Logs ({inspectingPupil.yearGroup})
                </h3>
                <p className="text-xs text-[#526058] mt-0.5">
                  Includes both Classroom sessions and Home Practice synced via code {inspectingPupil.joinCode}.
                </p>
              </div>
              <button
                onClick={() => setInspectingPupil(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526058] hover:bg-[#F7F4EC] cursor-pointer"
                aria-label="Close logs"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingLogs ? (
              <p className="py-8 text-center text-sm text-[#526058]">Loading practice history...</p>
            ) : inspectedLogs.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#526058]">
                No completed sessions recorded yet for {inspectingPupil.firstName}.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-[#EAE4D4] text-xs text-[#526058]">
                      <th className="py-2 pr-3 font-medium">Date</th>
                      <th className="py-2 pr-3 font-medium">Strand</th>
                      <th className="py-2 pr-3 font-medium">Score</th>
                      <th className="py-2 pr-3 font-medium">Level</th>
                      <th className="py-2 font-medium">Origin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EBE0]">
                    {inspectedLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 pr-3 text-xs text-[#526058]">
                          {new Date(log.completedAtIso).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-[#1C2621]">
                          {STRAND_META[log.strand]?.shortLabel || log.strand}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[#1C2621]">
                          {log.questionsCorrect}/{log.questionsAttempted}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-xs text-[#1B4332]">L{log.levelReached}</td>
                        <td className="py-2.5 text-xs font-medium text-[#1C2621]">
                          {log.source === 'home' ? 'Home Sync' : 'Classroom'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
