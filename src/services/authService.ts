import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  AllowedUserEntry,
  AuthorizedUser,
  DenialReason,
  UserRole,
} from '../types/domain';
import { linkStudentUidOnLogin } from './courseGroupService';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

function isRoleString(value: unknown): value is 'teacher' | 'student' {
  return value === 'teacher' || value === 'student';
}

function timestampToIso(value: unknown): string | undefined {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  return undefined;
}

export type VerifyUserResult =
  | { ok: true; user: AuthorizedUser }
  | { ok: false; reason: DenialReason; databaseUnavailable?: boolean; detail?: string };

export async function verifyAndSyncAuthorizedUser(
  firebaseUser: User
): Promise<VerifyUserResult> {
  if (!db) {
    return {
      ok: false,
      reason: 'permission_error',
      databaseUnavailable: true,
      detail: 'ยังไม่ได้ตั้งค่าการเชื่อมต่อ Firebase',
    };
  }

  if (!firebaseUser.email || !firebaseUser.emailVerified) {
    return { ok: false, reason: 'unverified_email' };
  }

  const normalizedEmail = normalizeEmail(firebaseUser.email);
  const allowlistDocPath = `allowedUsers/${normalizedEmail}`;

  let allowSnap;
  try {
    allowSnap = await getDoc(doc(db, 'allowedUsers', normalizedEmail));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';

    if (
      code === 'unavailable' ||
      code === 'failed-precondition' ||
      code === 'not-found' ||
      message.includes('the client is offline')
    ) {
      return {
        ok: false,
        reason: 'permission_error',
        databaseUnavailable: true,
        detail: 'ยังไม่พบฐานข้อมูล Firestore หรือไม่สามารถเชื่อมต่อฐานข้อมูลได้',
      };
    }

    return {
      ok: false,
      reason: 'permission_error',
      detail: 'ไม่สามารถตรวจสอบสิทธิ์ใน Allowlist ได้',
    };
  }

  if (!allowSnap.exists()) {
    return { ok: false, reason: 'not_allowlisted' };
  }

  const allowData = allowSnap.data();
  if (
    allowData.email !== normalizedEmail ||
    !isRoleString(allowData.role) ||
    typeof allowData.isActive !== 'boolean'
  ) {
    return { ok: false, reason: 'invalid_record' };
  }

  if (!allowData.isActive) {
    return { ok: false, reason: 'inactive' };
  }

  const verifiedRole =
    allowData.role === 'teacher' ? UserRole.Teacher : UserRole.Student;

  // Check or initialize user profile in `users/{uid}`
  const userDocRef = doc(db, 'users', firebaseUser.uid);
  let userSnap;
  try {
    userSnap = await getDoc(userDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
  }

  if (!userSnap.exists()) {
    const safeDisplayName = (firebaseUser.displayName || normalizedEmail)
      .trim()
      .slice(0, 120);
    try {
      await setDoc(userDocRef, {
        uid: firebaseUser.uid,
        email: normalizedEmail,
        displayName: safeDisplayName,
        role: allowData.role,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `users/${firebaseUser.uid}`
      );
    }

    try {
      await linkStudentUidOnLogin({
        uid: firebaseUser.uid,
        email: normalizedEmail,
      });
    } catch {
      // Non-fatal if student has no pre-enrolled records
    }

    return {
      ok: true,
      user: {
        uid: firebaseUser.uid,
        email: normalizedEmail,
        displayName: safeDisplayName,
        role: verifiedRole,
        isActive: true,
      },
    };
  }

  const userData = userSnap.data();
  // Fail-closed consistency check between `users` and authoritative `allowedUsers`
  if (
    userData.isActive !== true ||
    userData.email !== normalizedEmail ||
    userData.role !== allowData.role
  ) {
    return { ok: false, reason: 'inactive' };
  }

  try {
    await linkStudentUidOnLogin({
      uid: firebaseUser.uid,
      email: normalizedEmail,
    });
  } catch {
    // Non-fatal if student has no pre-enrolled records
  }

  return {
    ok: true,
    user: {
      uid: firebaseUser.uid,
      email: normalizedEmail,
      displayName:
        typeof userData.displayName === 'string' && userData.displayName
          ? userData.displayName
          : normalizedEmail,
      role: verifiedRole,
      studentId:
        typeof userData.studentId === 'string' ? userData.studentId : undefined,
      isActive: true,
    },
  };
}

export async function fetchAllowedUsers(): Promise<AllowedUserEntry[]> {
  if (!db) {
    throw new Error('ยังไม่ได้ตั้งค่าการเชื่อมต่อ Firebase');
  }
  try {
    const q = query(
      collection(db, 'allowedUsers'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        email: String(data.email ?? docSnap.id),
        role: data.role === 'teacher' ? UserRole.Teacher : UserRole.Student,
        isActive: Boolean(data.isActive),
        createdByUid: String(data.createdByUid ?? '-'),
        createdAtIso: timestampToIso(data.createdAt),
        updatedAtIso: timestampToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'allowedUsers');
  }
}

export async function createAllowedUser(params: {
  email: string;
  role: UserRole;
  createdByUid: string;
  actorEmail: string;
}): Promise<void> {
  if (!db) {
    throw new Error('ยังไม่ได้ตั้งค่าการเชื่อมต่อ Firebase');
  }
  const normalizedEmail = normalizeEmail(params.email);
  const normalizedActor = normalizeEmail(params.actorEmail);

  if (!isValidEmailFormat(normalizedEmail)) {
    throw new Error('รูปแบบอีเมลไม่ถูกต้อง');
  }
  if (normalizedEmail === normalizedActor) {
    throw new Error('ไม่สามารถแก้ไขหรือเพิ่มสิทธิ์ของอีเมลตนเองได้');
  }

  const targetRef = doc(db, 'allowedUsers', normalizedEmail);
  let existingSnap;
  try {
    existingSnap = await getDoc(targetRef);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `allowedUsers/${normalizedEmail}`
    );
  }

  if (existingSnap.exists()) {
    throw new Error('อีเมลนี้อยู่ในรายการ Allowlist แล้ว');
  }

  try {
    await setDoc(targetRef, {
      email: normalizedEmail,
      role: params.role === UserRole.Teacher ? 'teacher' : 'student',
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdByUid: params.createdByUid,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `allowedUsers/${normalizedEmail}`
    );
  }
}

export async function toggleAllowedUserActive(params: {
  targetEmail: string;
  targetRole: UserRole;
  nextIsActive: boolean;
  actorEmail: string;
}): Promise<void> {
  if (!db) {
    throw new Error('ยังไม่ได้ตั้งค่าการเชื่อมต่อ Firebase');
  }
  const normalizedTarget = normalizeEmail(params.targetEmail);
  const normalizedActor = normalizeEmail(params.actorEmail);

  if (normalizedTarget === normalizedActor) {
    throw new Error('ไม่สามารถเปลี่ยนสถานะของตนเองได้');
  }
  if (params.targetRole === UserRole.Teacher) {
    throw new Error('ไม่อนุญาตให้แก้ไขสถานะของบัญชีอาจารย์อื่นจากหน้าจอนี้');
  }

  const targetRef = doc(db, 'allowedUsers', normalizedTarget);
  try {
    await updateDoc(targetRef, {
      isActive: params.nextIsActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `allowedUsers/${normalizedTarget}`
    );
  }

  // Also sync student `users` profile if it already exists
  try {
    const userQ = query(
      collection(db, 'users'),
      where('email', '==', normalizedTarget),
      limit(1)
    );
    const userSnap = await getDocs(userQ);
    if (!userSnap.empty) {
      const userDoc = userSnap.docs[0];
      if (userDoc.data().role === 'student') {
        await updateDoc(userDoc.ref, {
          isActive: params.nextIsActive,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch {
    // Allowlist check already enforces fail-closed on next sign-in; ignore secondary sync failure
  }
}
