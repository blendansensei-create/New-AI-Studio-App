import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Home, Link2, LogIn, Play, ShieldCheck, Unlink } from 'lucide-react';
import { PupilProfile, STRAND_META } from '../types/maths';
import { linkChildByJoinCode, unlinkChildForParent } from '../services/firestoreService';

interface HomeLinkViewProps {
  user: User | null;
  linkedPupils: PupilProfile[];
  activePupilId: string;
  onSignIn: () => Promise<void>;
  onLinkedPupilAdded: (pupil: PupilProfile) => void;
  onLinkedPupilRemoved: (pupilId: string) => void;
  onStartHomePractice: (pupil: PupilProfile) => void;
}

export const HomeLinkView: React.FC<HomeLinkViewProps> = ({
  user,
  linkedPupils,
  activePupilId,
  onSignIn,
  onLinkedPupilAdded,
  onLinkedPupilRemoved,
  onStartHomePractice,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [linking, setLinking] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || linking) return;
    setLinking(true);
    setStatusError(null);
    setStatusSuccess(null);
    try {
      const result = await linkChildByJoinCode(user.uid, codeInput);
      if (result.error || !result.pupil) {
        setStatusError(result.error || 'Could not link with that code.');
      } else {
        onLinkedPupilAdded(result.pupil);
        setCodeInput('');
        setStatusSuccess(`${result.pupil.firstName} (${result.pupil.yearGroup}) is now linked on this device.`);
      }
    } finally {
      setLinking(false);
    }
  };

  const handleUnlink = async (pupilId: string) => {
    if (!user) return;
    await unlinkChildForParent(user.uid, pupilId);
    onLinkedPupilRemoved(pupilId);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF1EC] border border-[#1B4332]/20 flex items-center justify-center text-[#1B4332] shrink-0">
            <Home className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-[#1C2621]">Home Practice Link</h1>
            <p className="mt-1.5 text-sm text-[#526058] leading-relaxed">
              Parents and carers can connect a home iPad or tablet to their own child using the{' '}
              <strong>6-character Pupil Join Code</strong> provided by their St. Kieran&apos;s teacher.
              Completed home sessions sync directly back to the teacher&apos;s Teacher Hub.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-[#F7F4EC] border border-[#EAE4D4] p-4 flex items-start gap-3 text-xs text-[#314138]">
          <ShieldCheck className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" />
          <span>
            <strong>Privacy protected:</strong> Each 6-character code links strictly to your own child&apos;s progress
            profile. No other pupils in the class or school are ever visible on a home device.
          </span>
        </div>

        {!user ? (
          <div className="mt-6 pt-5 border-t border-[#EAE4D4]">
            <p className="text-sm text-[#526058]">
              Sign in with Google on this home device to verify your link and sync home practice back to school.
            </p>
            <button
              onClick={onSignIn}
              className="mt-4 min-h-[48px] px-6 py-2.5 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-sm font-semibold hover:bg-[#143326] inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google to Link Child
            </button>
          </div>
        ) : (
          <form onSubmit={handleLinkSubmit} className="mt-6 pt-5 border-t border-[#EAE4D4] space-y-3">
            <label htmlFor="pupil-join-code" className="block text-sm font-semibold text-[#1C2621]">
              Enter 6-Character Pupil Join Code
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="pupil-join-code"
                type="text"
                maxLength={6}
                value={codeInput}
                onChange={(e) =>
                  setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                }
                placeholder="e.g. K7M4P9"
                className="flex-1 min-h-[50px] rounded-xl border border-[#DED7C6] bg-[#F7F4EC] px-4 font-mono text-lg font-bold tracking-[0.2em] uppercase text-[#1C2621] focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
              />
              <button
                type="submit"
                disabled={linking || codeInput.length !== 6}
                className="min-h-[50px] px-6 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-sm font-semibold hover:bg-[#143326] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Link2 className="w-4 h-4" />
                {linking ? 'Linking...' : 'Link Child'}
              </button>
            </div>
            {statusError && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                {statusError}
              </p>
            )}
            {statusSuccess && (
              <p role="status" className="text-xs font-medium text-[#1B4332]">
                {statusSuccess}
              </p>
            )}
          </form>
        )}
      </section>

      {/* Linked Children List */}
      {user && (
        <section className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-[#1C2621]">Linked Children on This Device</h2>
          {linkedPupils.length === 0 ? (
            <p className="mt-2 text-sm text-[#526058]">
              No child linked yet. Enter the 6-character code from your child&apos;s teacher above.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#EAE4D4]">
              {linkedPupils.map((child) => {
                const isActive = child.id === activePupilId;
                return (
                  <div key={child.id} className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-[#1C2621]">{child.firstName}</h3>
                        <span className="text-xs font-mono text-[#526058]">{child.yearGroup}</span>
                        <span className="text-xs text-[#526058]">·</span>
                        <span className="text-xs font-mono text-[#A67C2E]">{child.totalStars} stars</span>
                        {isActive && <span className="text-xs font-semibold text-[#1B4332]">· Active</span>}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#526058] tabular-nums">
                        {(['number', 'measures', 'shape_space', 'handling_data'] as const).map((s) => (
                          <span key={s}>
                            {STRAND_META[s].shortLabel}: {child.strandMastery[s] || 0}%
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => onStartHomePractice(child)}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-xs font-semibold hover:bg-[#143326] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Start Home Practice
                      </button>
                      <button
                        onClick={() => handleUnlink(child.id)}
                        className="min-h-[44px] px-3 py-2 rounded-xl border border-[#DED7C6] text-xs font-medium text-[#526058] hover:text-[#B91C1C] inline-flex items-center gap-1 cursor-pointer"
                        title="Remove child link from this device"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        Unlink
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
