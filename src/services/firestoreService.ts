import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  LanguageCode,
  PracticeLogEntry,
  PupilProfile,
  StrandLevels,
  StrandMastery,
  TeacherProfile,
  YearGroup,
} from '../types/maths';

const JOIN_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const JOIN_CODE_REGEX = /^[A-HJ-NP-Z2-9]{6}$/;

export function generateJoinCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += JOIN_CODE_ALPHABET[Math.floor(Math.random() * JOIN_CODE_ALPHABET.length)];
  }
  return code;
}

export function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export async function hashPin(pin: string, salt = 'st_kierans_ni_v1'): Promise<string> {
  const text = `${salt}:${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic hex hash
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(16, '0');
}

export function defaultStrandLevels(): StrandLevels {
  return { number: 1, measures: 1, shape_space: 1, handling_data: 1 };
}

export function defaultStrandMastery(): StrandMastery {
  return { number: 0, measures: 0, shape_space: 0, handling_data: 0 };
}

/* ============================================================================
   TEACHER PROFILE & PIN
   ============================================================================ */
export async function getOrCreateTeacherProfile(
  uid: string,
  displayName: string,
  email: string
): Promise<TeacherProfile> {
  const path = `teachers/${uid}`;
  try {
    const ref = doc(db, 'teachers', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as TeacherProfile;
    }
    const defaultPinHash = await hashPin('1234', uid);
    const payload = {
      uid,
      displayName: (displayName || 'Teacher').trim().slice(0, 80),
      email: email.trim().slice(0, 160),
      schoolName: "St. Kieran's Primary School",
      pinHash: defaultPinHash,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateTeacherPin(uid: string, newPin: string): Promise<string> {
  const path = `teachers/${uid}`;
  try {
    const pinHash = await hashPin(newPin, uid);
    await updateDoc(doc(db, 'teachers', uid), {
      pinHash,
      updatedAt: serverTimestamp(),
    });
    return pinHash;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/* ============================================================================
   PUPILS & ATOMIC JOIN CODE CREATION
   ============================================================================ */
export async function createPupilWithJoinCode(
  teacherId: string,
  firstName: string,
  yearGroup: YearGroup,
  preferredLanguage: LanguageCode = 'none'
): Promise<PupilProfile> {
  const pupilId = createSafeId('pupil');
  const cleanName = firstName.trim().slice(0, 40) || 'Pupil';
  const joinCode = generateJoinCode();
  const path = `pupils/${pupilId}`;

  try {
    const batch = writeBatch(db);
    const pupilRef = doc(db, 'pupils', pupilId);
    const codeRef = doc(db, 'joinCodes', joinCode);

    const pupilPayload = {
      id: pupilId,
      teacherId,
      firstName: cleanName,
      yearGroup,
      preferredLanguage,
      joinCode,
      totalStars: 0,
      currentStreak: 0,
      bestStreak: 0,
      totalAttempted: 0,
      totalCorrect: 0,
      unlockedLevels: defaultStrandLevels(),
      adaptiveLevels: defaultStrandLevels(),
      strandMastery: defaultStrandMastery(),
      badges: [] as string[],
      lastPractisedAt: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const codePayload = {
      code: joinCode,
      pupilId,
      teacherId,
      firstName: cleanName,
      yearGroup,
      active: true,
      createdAt: serverTimestamp(),
    };

    batch.set(pupilRef, pupilPayload);
    batch.set(codeRef, codePayload);
    await batch.commit();

    return {
      ...pupilPayload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePupilProfileDetails(
  pupil: PupilProfile,
  updates: { firstName?: string; yearGroup?: YearGroup; preferredLanguage?: LanguageCode }
): Promise<void> {
  const path = `pupils/${pupil.id}`;
  try {
    const firstName = (updates.firstName ?? pupil.firstName).trim().slice(0, 40);
    const yearGroup = updates.yearGroup ?? pupil.yearGroup;
    const preferredLanguage = updates.preferredLanguage ?? pupil.preferredLanguage;

    const batch = writeBatch(db);
    batch.update(doc(db, 'pupils', pupil.id), {
      firstName,
      yearGroup,
      preferredLanguage,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'joinCodes', pupil.joinCode), {
      firstName,
      yearGroup,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function regeneratePupilJoinCode(pupil: PupilProfile): Promise<string> {
  const newCode = generateJoinCode();
  const path = `pupils/${pupil.id}`;
  try {
    const batch = writeBatch(db);
    // Delete old join code
    batch.delete(doc(db, 'joinCodes', pupil.joinCode));
    // Create new join code
    batch.set(doc(db, 'joinCodes', newCode), {
      code: newCode,
      pupilId: pupil.id,
      teacherId: pupil.teacherId,
      firstName: pupil.firstName.trim().slice(0, 40),
      yearGroup: pupil.yearGroup,
      active: true,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'pupils', pupil.id), {
      joinCode: newCode,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return newCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePupilRecord(pupil: PupilProfile): Promise<void> {
  const path = `pupils/${pupil.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'joinCodes', pupil.joinCode));
    batch.delete(doc(db, 'pupils', pupil.id));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ============================================================================
   SYNCING PRACTICE PROGRESS (CLASSROOM OR LINKED HOME DEVICE)
   ============================================================================ */
export async function syncPupilProgress(
  pupil: PupilProfile,
  logEntry?: Omit<PracticeLogEntry, 'id' | 'createdAt'>
): Promise<void> {
  const path = `pupils/${pupil.id}`;
  try {
    const safeBadges = (pupil.badges || []).slice(0, 20);
    await updateDoc(doc(db, 'pupils', pupil.id), {
      totalStars: Math.max(0, Math.floor(pupil.totalStars)),
      currentStreak: Math.max(0, Math.floor(pupil.currentStreak)),
      bestStreak: Math.max(0, Math.floor(pupil.bestStreak)),
      totalAttempted: Math.max(0, Math.floor(pupil.totalAttempted)),
      totalCorrect: Math.max(0, Math.floor(pupil.totalCorrect)),
      unlockedLevels: pupil.unlockedLevels,
      adaptiveLevels: pupil.adaptiveLevels,
      strandMastery: pupil.strandMastery,
      badges: safeBadges,
      preferredLanguage: pupil.preferredLanguage,
      lastPractisedAt: new Date().toISOString().slice(0, 40),
      updatedAt: serverTimestamp(),
    });

    if (logEntry) {
      const logId = createSafeId('log');
      const logPath = `pupils/${pupil.id}/logs/${logId}`;
      try {
        await setDoc(doc(db, 'pupils', pupil.id, 'logs', logId), {
          id: logId,
          pupilId: pupil.id,
          teacherId: pupil.teacherId,
          strand: logEntry.strand,
          yearGroup: logEntry.yearGroup,
          levelReached: logEntry.levelReached,
          questionsAttempted: logEntry.questionsAttempted,
          questionsCorrect: logEntry.questionsCorrect,
          starsEarned: logEntry.starsEarned,
          source: logEntry.source,
          languageUsed: logEntry.languageUsed,
          completedAtIso: logEntry.completedAtIso.slice(0, 40),
          createdAt: serverTimestamp(),
        });
      } catch (logErr) {
        handleFirestoreError(logErr, OperationType.CREATE, logPath);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPupilLogs(pupilId: string, maxRows = 25): Promise<PracticeLogEntry[]> {
  const path = `pupils/${pupilId}/logs`;
  try {
    const q = query(
      collection(db, 'pupils', pupilId, 'logs'),
      orderBy('createdAt', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PracticeLogEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/* ============================================================================
   HOME PRACTICE LINKING VIA 6-CHARACTER PUPIL JOIN CODE
   ============================================================================ */
export async function linkChildByJoinCode(
  parentUid: string,
  rawCode: string
): Promise<{ pupil: PupilProfile | null; error?: string }> {
  const code = rawCode.trim().toUpperCase();
  if (!JOIN_CODE_REGEX.test(code)) {
    return { pupil: null, error: 'Please enter a valid 6-character Pupil Join Code (letters and numbers 2–9).' };
  }

  const codePath = `joinCodes/${code}`;
  let codeSnap;
  try {
    codeSnap = await getDoc(doc(db, 'joinCodes', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, codePath);
  }

  if (!codeSnap.exists()) {
    return { pupil: null, error: 'Code not found. Check the 6-character code printed by your child’s teacher.' };
  }

  const entry = codeSnap.data() as {
    code: string;
    pupilId: string;
    teacherId: string;
    active: boolean;
  };

  if (!entry.active) {
    return { pupil: null, error: 'This join code is no longer active. Please ask the teacher for an updated code.' };
  }

  const linkId = `${parentUid}_${entry.pupilId}`;
  const linkPath = `parentLinks/${linkId}`;
  try {
    const linkRef = doc(db, 'parentLinks', linkId);
    const existingLink = await getDoc(linkRef);
    if (!existingLink.exists()) {
      await setDoc(linkRef, {
        parentUid,
        pupilId: entry.pupilId,
        teacherId: entry.teacherId,
        joinCode: code,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, linkPath);
  }

  const pupilPath = `pupils/${entry.pupilId}`;
  try {
    const pupilSnap = await getDoc(doc(db, 'pupils', entry.pupilId));
    if (!pupilSnap.exists()) {
      return { pupil: null, error: 'Pupil profile could not be located.' };
    }
    return { pupil: pupilSnap.data() as PupilProfile };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, pupilPath);
  }
}

export async function fetchLinkedPupilsForParent(parentUid: string): Promise<PupilProfile[]> {
  const linksPath = 'parentLinks';
  try {
    const q = query(
      collection(db, 'parentLinks'),
      where('parentUid', '==', parentUid),
      limit(10)
    );
    const snap = await getDocs(q);
    const pupils: PupilProfile[] = [];
    for (const d of snap.docs) {
      const data = d.data() as { pupilId: string };
      try {
        const pSnap = await getDoc(doc(db, 'pupils', data.pupilId));
        if (pSnap.exists()) {
          pupils.push(pSnap.data() as PupilProfile);
        }
      } catch {
        // Skip revoked/deleted child links cleanly
      }
    }
    return pupils;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, linksPath);
  }
}

export async function unlinkChildForParent(parentUid: string, pupilId: string): Promise<void> {
  const linkId = `${parentUid}_${pupilId}`;
  const path = `parentLinks/${linkId}`;
  try {
    await deleteDoc(doc(db, 'parentLinks', linkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
