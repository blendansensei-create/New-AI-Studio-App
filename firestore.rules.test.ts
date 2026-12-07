/**
 * Security Rules Specification Test Matrix for St Kieran's Math App.
 * Validates all 12 adversarial "Dirty Dozen" payloads against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: { uid: string; emailVerified: boolean; role: 'teacher' | 'parent' | 'attacker' };
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Cross-teacher PII read on /teachers/{teacherId}',
    operation: 'get',
    path: '/teachers/teacher_a',
    actor: { uid: 'teacher_b', emailVerified: true, role: 'attacker' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Teacher collection list scrape',
    operation: 'list',
    path: '/teachers',
    actor: { uid: 'teacher_a', emailVerified: true, role: 'teacher' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Join codes enumeration attack',
    operation: 'list',
    path: '/joinCodes',
    actor: { uid: 'parent_1', emailVerified: true, role: 'parent' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow ghost field injection on pupil create',
    operation: 'create',
    path: '/pupils/pupil_ghost',
    actor: { uid: 'teacher_a', emailVerified: true, role: 'teacher' },
    payload: { id: 'pupil_ghost', teacherId: 'teacher_a', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Teacher identity spoofing on pupil create',
    operation: 'create',
    path: '/pupils/pupil_spoof',
    actor: { uid: 'teacher_a', emailVerified: true, role: 'teacher' },
    payload: { id: 'pupil_spoof', teacherId: 'teacher_b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unverified email write attempt',
    operation: 'create',
    path: '/teachers/unverified_u',
    actor: { uid: 'unverified_u', emailVerified: false, role: 'attacker' },
    payload: { uid: 'unverified_u', displayName: 'Spoof' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Linked parent attempts to modify pupil joinCode or firstName',
    operation: 'update',
    path: '/pupils/pupil_1',
    actor: { uid: 'parent_1', emailVerified: true, role: 'parent' },
    payload: { joinCode: 'ZZZZ99', firstName: 'Tampered' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Parent reads unlinked child in same class',
    operation: 'get',
    path: '/pupils/pupil_2',
    actor: { uid: 'parent_1', emailVerified: true, role: 'parent' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Forged parentLink without matching active joinCode',
    operation: 'create',
    path: '/parentLinks/parent_1_pupil_2',
    actor: { uid: 'parent_1', emailVerified: true, role: 'parent' },
    payload: { parentUid: 'parent_1', pupilId: 'pupil_2', teacherId: 'teacher_a', joinCode: 'FAKE99' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unbounded badges array (>20) or oversized firstName (>40)',
    operation: 'update',
    path: '/pupils/pupil_1',
    actor: { uid: 'parent_1', emailVerified: true, role: 'parent' },
    payload: { badges: Array.from({ length: 25 }, (_, i) => `b_${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client-forged createdAt timestamp instead of request.time',
    operation: 'create',
    path: '/pupils/pupil_time',
    actor: { uid: 'teacher_a', emailVerified: true, role: 'teacher' },
    payload: { id: 'pupil_time', teacherId: 'teacher_a', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Parent tampers with existing log or spoofs classroom source',
    operation: 'update',
    path: '/pupils/pupil_1/logs/log_1',
    actor: { uid: 'parent_1', emailVerified: true, role: 'parent' },
    payload: { source: 'classroom', questionsCorrect: 99 },
    expected: 'PERMISSION_DENIED',
  },
];
