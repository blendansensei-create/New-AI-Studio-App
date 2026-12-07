# Security Specification — St Kieran's Math App

## 1. Data Invariants
1. **Teacher PII Isolation**: `/teachers/{teacherId}` contains teacher email and hashed PIN and is strictly readable/writable only by `request.auth.uid == teacherId`. Listing `/teachers` is denied.
2. **Zero Pupil Roster Leakage**: `/pupils` list queries strictly require `resource.data.teacherId == request.auth.uid`. Parents can NEVER list `/pupils`.
3. **Zero Join Code Enumeration**: `/joinCodes` strictly denies `list`. Parents may only `get` an exact 6-character code matching `^[A-HJ-NP-Z2-9]{6}$`.
4. **Verified Single-Child Linking**: Creating `/parentLinks/{parentUid}_{pupilId}` requires a valid, active `/joinCodes/{code}` whose `pupilId` and `teacherId` match the incoming link document.
5. **Tiered Update Boundaries**: Linked parents on `/pupils/{pupilId}` can ONLY update practice progress fields (`totalStars`, `currentStreak`, `bestStreak`, `totalAttempted`, `totalCorrect`, `unlockedLevels`, `adaptiveLevels`, `strandMastery`, `badges`, `preferredLanguage`, `lastPractisedAt`, `updatedAt`) and can NEVER modify `teacherId`, `joinCode`, `firstName`, or `yearGroup`.
6. **Master Gate on Logs**: `/pupils/{pupilId}/logs/{logId}` verifies parent `/pupils/{pupilId}` via `get()` and restricts parent-created logs to `source == 'home'`. Logs are append-only (updates denied).
7. **Atomic Pupil Creation**: Creating a pupil requires `existsAfter(/databases/$(database)/documents/joinCodes/$(incoming().joinCode))`.
8. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-Teacher Read**: User B attempts `get('/teachers/teacherA')`.
2. **Teacher Roster Scrape**: Any user attempts `list('/teachers')`.
3. **Join Code Enumeration**: Parent attempts `list('/joinCodes')` to harvest active codes.
4. **Shadow Field Injection**: Teacher creates `/pupils/p1` with extra ghost field `isAdmin: true`.
5. **Identity Spoofing**: Teacher A creates `/pupils/p2` with `teacherId: 'teacherB'`.
6. **Unverified Email Write**: User with `email_verified: false` attempts to create a pupil or link.
7. **Parent Privilege Escalation**: Linked parent attempts to update `joinCode` or `teacherId` on `/pupils/p1`.
8. **Cross-Child Home Snooping**: Parent linked to `pupil1` attempts `get('/pupils/pupil2')`.
9. **Forged Parent Link**: Parent attempts to create `/parentLinks/parentA_pupil2` with a fake/mismatched `joinCode`.
10. **Unbounded Array / Resource Poisoning**: Client submits `badges` array with 25 elements or 500-char string in `firstName`.
11. **Timestamp Forgery**: Client creates `/pupils/p3` with backdated `createdAt` instead of `request.time`.
12. **Log Tampering**: Parent attempts `update` or `delete` on `/pupils/p1/logs/log1`, or creates a log with `source: 'classroom'`.
