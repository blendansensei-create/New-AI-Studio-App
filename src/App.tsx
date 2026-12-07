/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Award, BookOpen, GraduationCap, Home, Lock } from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  LanguageCode,
  PracticeLogEntry,
  PupilProfile,
  TeacherProfile,
  YearGroup,
} from './types/maths';
import {
  defaultStrandLevels,
  defaultStrandMastery,
  fetchLinkedPupilsForParent,
  fetchPupilLogs,
  getOrCreateTeacherProfile,
  syncPupilProgress,
  updatePupilProfileDetails,
} from './services/firestoreService';
import { SchoolCrest } from './components/SchoolCrest';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PracticeStudio } from './components/PracticeStudio';
import { ProgressView } from './components/ProgressView';
import { TeacherHub } from './components/TeacherHub';
import { HomeLinkView } from './components/HomeLinkView';
import { ErrorBoundary } from './components/ErrorBoundary';

type AppTab = 'practice' | 'progress' | 'teacher' | 'home';

const LOCAL_PUPIL_KEY = 'st_kierans_local_pupil_v1';
const LOCAL_LOGS_KEY = 'st_kierans_local_logs_v1';
const LOCAL_CREST_KEY = 'st_kierans_custom_crest_v1';

function createDefaultGuestPupil(): PupilProfile {
  return {
    id: 'local_guest',
    teacherId: 'local',
    firstName: 'Scholar',
    yearGroup: 'P4',
    preferredLanguage: 'none',
    joinCode: 'LOCAL1',
    totalStars: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalAttempted: 0,
    totalCorrect: 0,
    unlockedLevels: defaultStrandLevels(),
    adaptiveLevels: defaultStrandLevels(),
    strandMastery: defaultStrandMastery(),
    badges: [],
    lastPractisedAt: '',
  };
}

function loadLocalPupil(): PupilProfile {
  try {
    const raw = localStorage.getItem(LOCAL_PUPIL_KEY);
    if (!raw) return createDefaultGuestPupil();
    return { ...createDefaultGuestPupil(), ...JSON.parse(raw) };
  } catch {
    return createDefaultGuestPupil();
  }
}

function loadLocalLogs(): PracticeLogEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_LOGS_KEY);
    return raw ? (JSON.parse(raw) as PracticeLogEntry[]) : [];
  } catch {
    return [];
  }
}

function AppShell() {
  const [activeTab, setActiveTab] = useState<AppTab>('practice');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
  const [teacherHubUnlocked, setTeacherHubUnlocked] = useState(false);

  // Cloud rosters & home-linked pupils
  const [teacherPupils, setTeacherPupils] = useState<PupilProfile[]>([]);
  const [linkedPupils, setLinkedPupils] = useState<PupilProfile[]>([]);

  // Local fallback pupil for immediate offline/guest practice
  const [localPupil, setLocalPupil] = useState<PupilProfile>(loadLocalPupil);
  const [localLogs, setLocalLogs] = useState<PracticeLogEntry[]>(loadLocalLogs);
  const [cloudLogs, setCloudLogs] = useState<PracticeLogEntry[]>([]);

  // Selected pupil state
  const [activePupilId, setActivePupilId] = useState<string>('local_guest');
  const [activeSessionSource, setActiveSessionSource] = useState<'classroom' | 'home'>('classroom');

  // Optional teacher-uploaded school crest stored locally on device
  const [customCrestUrl, setCustomCrestUrl] = useState<string | undefined>(() => {
    try {
      return localStorage.getItem(LOCAL_CREST_KEY) || undefined;
    } catch {
      return undefined;
    }
  });

  const handleSetCustomCrest = (dataUrl: string | undefined) => {
    setCustomCrestUrl(dataUrl);
    try {
      if (dataUrl) localStorage.setItem(LOCAL_CREST_KEY, dataUrl);
      else localStorage.removeItem(LOCAL_CREST_KEY);
    } catch {
      // ignore storage quota errors
    }
  };

  // Persist local guest profile
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_PUPIL_KEY, JSON.stringify(localPupil));
    } catch {
      // ignore
    }
  }, [localPupil]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(localLogs.slice(0, 30)));
    } catch {
      // ignore
    }
  }, [localLogs]);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          const profile = await getOrCreateTeacherProfile(
            nextUser.uid,
            nextUser.displayName || 'Teacher',
            nextUser.email || ''
          );
          setTeacherProfile(profile);
        } catch (err) {
          console.error('Teacher profile sync note:', err);
        }

        try {
          const linked = await fetchLinkedPupilsForParent(nextUser.uid);
          setLinkedPupils(linked);
          if (linked.length > 0 && activePupilId === 'local_guest') {
            setActivePupilId(linked[0].id);
            setActiveSessionSource('home');
          }
        } catch (err) {
          console.error('Parent links sync note:', err);
        }
      } else {
        setTeacherProfile(null);
        setTeacherPupils([]);
        setLinkedPupils([]);
        setTeacherHubUnlocked(false);
        setActivePupilId('local_guest');
        setActiveSessionSource('classroom');
      }
    });
    return unsubscribe;
  }, []);

  // Live Firestore listener for the signed-in teacher's class roster
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = 'pupils';
    const q = query(
      collection(db, path),
      where('teacherId', '==', uid),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => d.data() as PupilProfile)
          .sort((a, b) => a.firstName.localeCompare(b.firstName));
        setTeacherPupils(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  // Resolve currently active pupil (cloud teacher pupil, home-linked pupil, or local guest)
  const activePupil: PupilProfile = useMemo(() => {
    const fromTeacher = teacherPupils.find((p) => p.id === activePupilId);
    if (fromTeacher) return fromTeacher;
    const fromHome = linkedPupils.find((p) => p.id === activePupilId);
    if (fromHome) return fromHome;
    return localPupil;
  }, [teacherPupils, linkedPupils, activePupilId, localPupil]);

  const isCloudPupil = activePupil.id !== 'local_guest' && !!user;

  // Load practice logs when viewing Progress tab for a cloud pupil
  useEffect(() => {
    if (activeTab !== 'progress' || !isCloudPupil) return;
    fetchPupilLogs(activePupil.id, 25)
      .then(setCloudLogs)
      .catch(() => setCloudLogs([]));
  }, [activeTab, isCloudPupil, activePupil.id]);

  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google Sign-In failed:', err);
    }
  };

  const handleGoogleSignOut = async () => {
    setTeacherHubUnlocked(false);
    await signOut(auth);
  };

  // CRITICAL REQUIREMENT: Lock Teacher Hub automatically when a child starts practising
  const handlePracticeStarted = () => {
    if (teacherHubUnlocked) {
      setTeacherHubUnlocked(false);
    }
  };

  const handleUpdatePupil = async (
    updated: PupilProfile,
    logEntry?: Omit<PracticeLogEntry, 'id' | 'createdAt'>
  ) => {
    if (updated.id === 'local_guest' || !user) {
      setLocalPupil(updated);
      if (logEntry) {
        const entry: PracticeLogEntry = {
          ...logEntry,
          id: `local_${Date.now()}`,
        };
        setLocalLogs((prev) => [entry, ...prev].slice(0, 30));
      }
      return;
    }

    // Optimistic state update for linked home pupil (teacher pupils update live via onSnapshot)
    setLinkedPupils((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    await syncPupilProgress(updated, logEntry);
  };

  const handleChangeYearGroup = async (yearGroup: YearGroup) => {
    if (!isCloudPupil) {
      setLocalPupil((p) => ({ ...p, yearGroup }));
      return;
    }
    if (activePupil.teacherId === user?.uid) {
      await updatePupilProfileDetails(activePupil, { yearGroup });
    } else {
      // Linked home pupil keeps teacher's assigned year group or updates local view
      setLinkedPupils((prev) =>
        prev.map((p) => (p.id === activePupil.id ? { ...p, yearGroup } : p))
      );
    }
  };

  const handleChangeLanguage = async (preferredLanguage: LanguageCode) => {
    if (!isCloudPupil) {
      setLocalPupil((p) => ({ ...p, preferredLanguage }));
      return;
    }
    const updated = { ...activePupil, preferredLanguage };
    setLinkedPupils((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    await syncPupilProgress(updated);
  };

  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'practice', label: 'Practice', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'progress', label: 'Progress', icon: <Award className="w-5 h-5" /> },
    {
      id: 'teacher',
      label: 'Teacher Hub',
      icon: teacherHubUnlocked ? (
        <GraduationCap className="w-5 h-5" />
      ) : (
        <Lock className="w-4 h-4" />
      ),
    },
    { id: 'home', label: 'Home Link', icon: <Home className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-parchment-canvas text-[#1C2621] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#DED7C6] pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Crest + Single-Line Title */}
          <button
            onClick={() => setActiveTab('practice')}
            className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SchoolCrest size={38} customCrestUrl={customCrestUrl} />
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#1B4332]">
              St Kieran&apos;s Math App
            </span>
          </button>

          {/* Zone 2: Clean Typography Navigation Links (Desktop / iPad Landscape) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#526058]" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#1B4332] text-[#1B4332] font-semibold'
                      : 'border-transparent hover:text-[#1C2621]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Header Action (PWA Install / iPad Home Screen) */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {activeTab === 'practice' && (
          <PracticeStudio
            pupil={activePupil}
            source={activeSessionSource}
            cloudSynced={isCloudPupil}
            onPracticeStarted={handlePracticeStarted}
            onUpdatePupil={handleUpdatePupil}
            onChangeYearGroup={handleChangeYearGroup}
            onChangeLanguage={handleChangeLanguage}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            pupil={activePupil}
            logs={isCloudPupil ? cloudLogs : localLogs}
          />
        )}

        {activeTab === 'teacher' && (
          <TeacherHub
            user={user}
            teacherProfile={teacherProfile}
            pupils={teacherPupils}
            activePupilId={activePupil.id}
            isUnlocked={teacherHubUnlocked}
            customCrestUrl={customCrestUrl}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
            onUnlock={() => setTeacherHubUnlocked(true)}
            onLock={() => setTeacherHubUnlocked(false)}
            onPinUpdated={(pinHash) =>
              setTeacherProfile((prev) => (prev ? { ...prev, pinHash } : prev))
            }
            onLaunchPupilPractice={(pupil) => {
              setActivePupilId(pupil.id);
              setActiveSessionSource('classroom');
              setTeacherHubUnlocked(false); // Auto-lock Teacher Hub immediately
              setActiveTab('practice');
            }}
            onSetCustomCrest={handleSetCustomCrest}
          />
        )}

        {activeTab === 'home' && (
          <HomeLinkView
            user={user}
            linkedPupils={linkedPupils}
            activePupilId={activePupil.id}
            onSignIn={handleGoogleSignIn}
            onLinkedPupilAdded={(pupil) => {
              setLinkedPupils((prev) =>
                prev.some((p) => p.id === pupil.id)
                  ? prev.map((p) => (p.id === pupil.id ? pupil : p))
                  : [...prev, pupil]
              );
              setActivePupilId(pupil.id);
              setActiveSessionSource('home');
            }}
            onLinkedPupilRemoved={(pupilId) => {
              setLinkedPupils((prev) => prev.filter((p) => p.id !== pupilId));
              if (activePupilId === pupilId) {
                setActivePupilId('local_guest');
                setActiveSessionSource('classroom');
              }
            }}
            onStartHomePractice={(pupil) => {
              setActivePupilId(pupil.id);
              setActiveSessionSource('home');
              setTeacherHubUnlocked(false);
              setActiveTab('practice');
            }}
          />
        )}
      </main>

      {/* Quiet Institutional Footer (Desktop) */}
      <footer className="hidden md:block border-t border-[#EAE4D4] bg-[#FFFDF9]/70">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-[#6A7870]">
          <span>St. Kieran&apos;s Primary School · Northern Ireland Curriculum Maths Support (P1–P7)</span>
          <span className="tabular-nums">
            Active learner: {activePupil.firstName} ({activePupil.yearGroup}) ·{' '}
            {isCloudPupil ? 'Cloud Sync Active' : 'Local Mode'}
          </span>
        </div>
      </footer>

      {/* Mobile / Portrait iPad Bottom Tab Bar (Within 15% Sticky Cap) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#DED7C6] pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[#1B4332] font-semibold' : 'text-[#6A7870]'
                }`}
              >
                {item.icon}
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
