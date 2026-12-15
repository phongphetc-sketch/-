import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  CourseRecord,
  EnrollmentRecord,
  GroupRecord,
} from '../types/domain';
import { isValidEmailFormat, normalizeEmail } from './authService';

export const PENDING_UID_PREFIX = 'pending:';

export function toPendingMemberToken(email: string): string {
  return `${PENDING_UID_PREFIX}${normalizeEmail(email)}`;
}

export function isPendingMemberToken(key: string): boolean {
  return key.startsWith(PENDING_UID_PREFIX);
}

export function getEnrollmentMemberKey(enrollment: EnrollmentRecord): string {
  return enrollment.studentUid ?? toPendingMemberToken(enrollment.email);
}

function timestampToIso(value: unknown): string | undefined {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  return undefined;
}

export async function linkStudentUidOnLogin(params: {
  uid: string;
  email: string;
}): Promise<void> {
  if (!db) return;
  const normalized = normalizeEmail(params.email);
  const pendingToken = toPendingMemberToken(normalized);

  // 1. Bind studentUid in any matching enrollments where studentUid is null
  try {
    const enrollQ = query(
      collection(db, 'enrollments'),
      where('email', '==', normalized),
      limit(50)
    );
    const enrollSnap = await getDocs(enrollQ);
    for (const enrollDoc of enrollSnap.docs) {
      const data = enrollDoc.data();
      if (data.studentUid === null) {
        await updateDoc(enrollDoc.ref, {
          studentUid: params.uid,
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'enrollments');
  }

  // 2. Replace pending:email token with real UID in any matching groups
  try {
    const groupQ = query(
      collection(db, 'groups'),
      where('memberUids', 'array-contains', pendingToken),
      limit(50)
    );
    const groupSnap = await getDocs(groupQ);
    for (const groupDoc of groupSnap.docs) {
      const data = groupDoc.data();
      const currentMembers: string[] = Array.isArray(data.memberUids)
        ? data.memberUids
        : [];
      const nextMembers = Array.from(
        new Set(
          currentMembers.map((m) => (m === pendingToken ? params.uid : m))
        )
      );
      const nextLeader =
        data.leaderUid === pendingToken ? params.uid : data.leaderUid;

      await updateDoc(groupDoc.ref, {
        memberUids: nextMembers,
        leaderUid: nextLeader,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'groups');
  }
}

export async function fetchTeacherCourses(
  teacherUid: string
): Promise<CourseRecord[]> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');
  try {
    const q = query(
      collection(db, 'courses'),
      where('teacherIds', 'array-contains', teacherUid),
      limit(50)
    );
    const snap = await getDocs(q);
    const courses = snap.docs.map((d) => {
      const data = d.data();
      return {
        courseId: String(data.courseId ?? d.id),
        name: String(data.name ?? ''),
        courseCode: String(data.courseCode ?? ''),
        term: String(data.term ?? ''),
        academicYear: String(data.academicYear ?? ''),
        teacherIds: Array.isArray(data.teacherIds)
          ? data.teacherIds.map(String)
          : [],
        createdBy: String(data.createdBy ?? ''),
        createdAtIso: timestampToIso(data.createdAt),
        updatedAtIso: timestampToIso(data.updatedAt),
      };
    });
    return courses.sort((a, b) =>
      (b.updatedAtIso ?? '').localeCompare(a.updatedAtIso ?? '')
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'courses');
  }
}

export async function createCourse(params: {
  courseCode: string;
  name: string;
  term: string;
  academicYear: string;
  teacherUid: string;
}): Promise<CourseRecord> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');
  const courseCode = params.courseCode.trim();
  const name = params.name.trim();
  const term = params.term.trim();
  const academicYear = params.academicYear.trim();

  if (!courseCode || !name || !term || !academicYear) {
    throw new Error('กรุณากรอกข้อมูลรายวิชาให้ครบถ้วน');
  }

  const courseRef = doc(collection(db, 'courses'));
  const courseId = courseRef.id;

  try {
    await setDoc(courseRef, {
      courseId,
      name,
      courseCode,
      term,
      academicYear,
      teacherIds: [params.teacherUid],
      createdBy: params.teacherUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `courses/${courseId}`);
  }

  return {
    courseId,
    name,
    courseCode,
    term,
    academicYear,
    teacherIds: [params.teacherUid],
    createdBy: params.teacherUid,
  };
}

export async function updateCourse(params: {
  courseId: string;
  courseCode: string;
  name: string;
  term: string;
  academicYear: string;
}): Promise<void> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');
  const courseCode = params.courseCode.trim();
  const name = params.name.trim();
  const term = params.term.trim();
  const academicYear = params.academicYear.trim();

  if (!courseCode || !name || !term || !academicYear) {
    throw new Error('กรุณากรอกข้อมูลรายวิชาให้ครบถ้วน');
  }

  try {
    await updateDoc(doc(db, 'courses', params.courseId), {
      courseCode,
      name,
      term,
      academicYear,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `courses/${params.courseId}`
    );
  }
}

export async function fetchCourseEnrollments(
  courseId: string
): Promise<EnrollmentRecord[]> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');
  try {
    const q = query(
      collection(db, 'enrollments'),
      where('courseId', '==', courseId),
      limit(200)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => {
      const data = d.data();
      return {
        enrollmentId: String(data.enrollmentId ?? d.id),
        courseId: String(data.courseId ?? courseId),
        studentUid:
          typeof data.studentUid === 'string' ? data.studentUid : null,
        studentId: String(data.studentId ?? ''),
        studentNumber: Number(data.studentNumber ?? 0),
        fullName: String(data.fullName ?? ''),
        email: String(data.email ?? ''),
        createdAtIso: timestampToIso(data.createdAt),
      };
    });
    return list.sort((a, b) => a.studentNumber - b.studentNumber);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'enrollments');
  }
}

async function resolveExistingUidByEmail(
  normalizedEmail: string
): Promise<string | null> {
  if (!db) return null;
  try {
    const q = query(
      collection(db, 'users'),
      where('email', '==', normalizedEmail),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].id;
    }
  } catch {
    // If lookup fails or user hasn't signed in yet, leave null for auto-link on login
  }
  return null;
}

async function ensureStudentAllowlist(params: {
  normalizedEmail: string;
  teacherUid: string;
  teacherEmail: string;
}): Promise<{ added: boolean; inactiveWarning: boolean }> {
  if (!db) return { added: false, inactiveWarning: false };
  if (params.normalizedEmail === normalizeEmail(params.teacherEmail)) {
    return { added: false, inactiveWarning: false };
  }

  const allowRef = doc(db, 'allowedUsers', params.normalizedEmail);
  try {
    const allowSnap = await getDoc(allowRef);
    if (!allowSnap.exists()) {
      await setDoc(allowRef, {
        email: params.normalizedEmail,
        role: 'student',
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdByUid: params.teacherUid,
      });
      return { added: true, inactiveWarning: false };
    }
    const existingData = allowSnap.data();
    return {
      added: false,
      inactiveWarning: existingData.isActive === false,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `allowedUsers/${params.normalizedEmail}`
    );
  }
}

export async function enrollSingleStudent(params: {
  courseId: string;
  studentNumber: number;
  studentId: string;
  fullName: string;
  email: string;
  existingEnrollments: EnrollmentRecord[];
  teacherUid: string;
  teacherEmail: string;
  autoAllowlist: boolean;
}): Promise<{
  uidLinked: boolean;
  allowlistAdded: boolean;
  allowlistInactiveWarning: boolean;
}> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');

  const normalizedEmail = normalizeEmail(params.email);
  const studentId = params.studentId.trim();
  const fullName = params.fullName.trim();
  const studentNumber = Number(params.studentNumber);

  if (!Number.isFinite(studentNumber) || studentNumber < 1) {
    throw new Error('เลขที่ต้องเป็นตัวเลขตั้งแต่ 1 ขึ้นไป');
  }
  if (!studentId || studentId.length > 32) {
    throw new Error('กรุณากรอกรหัสนักศึกษาให้ถูกต้อง (ไม่เกิน 32 ตัวอักษร)');
  }
  if (!fullName || fullName.length > 120) {
    throw new Error('กรุณากรอกชื่อ-สกุลให้ถูกต้อง');
  }
  if (!isValidEmailFormat(normalizedEmail)) {
    throw new Error('รูปแบบอีเมลไม่ถูกต้อง');
  }

  const duplicateId = params.existingEnrollments.some(
    (e) => e.studentId.toLowerCase() === studentId.toLowerCase()
  );
  if (duplicateId) {
    throw new Error(`รหัสนักศึกษา ${studentId} มีอยู่ในรายวิชานี้แล้ว`);
  }

  const duplicateEmail = params.existingEnrollments.some(
    (e) => normalizeEmail(e.email) === normalizedEmail
  );
  if (duplicateEmail) {
    throw new Error(`อีเมล ${normalizedEmail} มีอยู่ในรายวิชานี้แล้ว`);
  }

  const enrollmentId = `${params.courseId}__${normalizedEmail}`;
  const studentUid = await resolveExistingUidByEmail(normalizedEmail);

  try {
    await setDoc(doc(db, 'enrollments', enrollmentId), {
      enrollmentId,
      courseId: params.courseId,
      studentUid,
      studentId,
      studentNumber,
      fullName,
      email: normalizedEmail,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `enrollments/${enrollmentId}`
    );
  }

  let allowlistAdded = false;
  let allowlistInactiveWarning = false;
  if (params.autoAllowlist) {
    const allowRes = await ensureStudentAllowlist({
      normalizedEmail,
      teacherUid: params.teacherUid,
      teacherEmail: params.teacherEmail,
    });
    allowlistAdded = allowRes.added;
    allowlistInactiveWarning = allowRes.inactiveWarning;
  }

  return {
    uidLinked: studentUid !== null,
    allowlistAdded,
    allowlistInactiveWarning,
  };
}

export interface BulkImportParseResult {
  validRows: {
    lineNumber: number;
    studentNumber: number;
    studentId: string;
    fullName: string;
    email: string;
  }[];
  errors: string[];
}

export function parseBulkEnrollmentText(
  rawText: string,
  existingEnrollments: EnrollmentRecord[]
): BulkImportParseResult {
  const lines = rawText.split(/\r?\n/);
  const existingIds = new Set(
    existingEnrollments.map((e) => e.studentId.toLowerCase())
  );
  const existingEmails = new Set(
    existingEnrollments.map((e) => normalizeEmail(e.email))
  );
  const batchIds = new Set<string>();
  const batchEmails = new Set<string>();

  const validRows: BulkImportParseResult['validRows'] = [];
  const errors: string[] = [];

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const parts = trimmed.split(',').map((p) => p.trim());
    if (parts.length < 4) {
      errors.push(
        `บรรทัดที่ ${lineNumber}: ข้อมูลไม่ครบ 4 ช่อง (เลขที่, รหัสนักศึกษา, ชื่อ-สกุล, อีเมล)`
      );
      return;
    }

    const [numStr, studentId, fullName, rawEmail] = parts;
    const studentNumber = Number(numStr);
    const email = normalizeEmail(rawEmail);

    if (!Number.isFinite(studentNumber) || studentNumber < 1) {
      errors.push(`บรรทัดที่ ${lineNumber}: เลขที่ "${numStr}" ไม่ถูกต้อง`);
      return;
    }
    if (!studentId || studentId.length > 32) {
      errors.push(`บรรทัดที่ ${lineNumber}: รหัสนักศึกษาไม่ถูกต้อง`);
      return;
    }
    if (!fullName || fullName.length > 120) {
      errors.push(`บรรทัดที่ ${lineNumber}: ชื่อ-สกุลไม่ถูกต้อง`);
      return;
    }
    if (!isValidEmailFormat(email)) {
      errors.push(`บรรทัดที่ ${lineNumber}: อีเมล "${rawEmail}" ไม่ถูกต้อง`);
      return;
    }

    const idKey = studentId.toLowerCase();
    if (existingIds.has(idKey) || batchIds.has(idKey)) {
      errors.push(
        `บรรทัดที่ ${lineNumber}: รหัสนักศึกษา ${studentId} ซ้ำในรายวิชาหรือในชุดข้อมูล`
      );
      return;
    }
    if (existingEmails.has(email) || batchEmails.has(email)) {
      errors.push(
        `บรรทัดที่ ${lineNumber}: อีเมล ${email} ซ้ำในรายวิชาหรือในชุดข้อมูล`
      );
      return;
    }

    batchIds.add(idKey);
    batchEmails.add(email);
    validRows.push({
      lineNumber,
      studentNumber,
      studentId,
      fullName,
      email,
    });
  });

  return { validRows, errors };
}

export async function removeEnrollmentCleanly(params: {
  enrollment: EnrollmentRecord;
  courseGroups: GroupRecord[];
}): Promise<void> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');

  const possibleKeys = new Set<string>([
    toPendingMemberToken(params.enrollment.email),
  ]);
  if (params.enrollment.studentUid) {
    possibleKeys.add(params.enrollment.studentUid);
  }

  const assignedGroup = params.courseGroups.find((g) =>
    g.memberUids.some((m) => possibleKeys.has(m))
  );

  if (!assignedGroup) {
    try {
      await deleteDoc(doc(db, 'enrollments', params.enrollment.enrollmentId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `enrollments/${params.enrollment.enrollmentId}`
      );
    }
    return;
  }

  const remainingMembers = assignedGroup.memberUids.filter(
    (m) => !possibleKeys.has(m)
  );
  const wasLeader = possibleKeys.has(assignedGroup.leaderUid);

  if (wasLeader && remainingMembers.length > 0) {
    throw new Error(
      `นักศึกษารายนี้เป็นตัวแทนกลุ่ม "${assignedGroup.name}" กรุณาเปลี่ยนตัวแทนกลุ่มก่อนลบรายชื่อ`
    );
  }

  const batch = writeBatch(db);
  const groupRef = doc(db, 'groups', assignedGroup.groupId);
  if (remainingMembers.length === 0) {
    batch.delete(groupRef);
  } else {
    batch.update(groupRef, {
      memberUids: remainingMembers,
      updatedAt: serverTimestamp(),
    });
  }
  batch.delete(doc(db, 'enrollments', params.enrollment.enrollmentId));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `enrollments/${params.enrollment.enrollmentId}`
    );
  }
}

export async function fetchCourseGroups(
  courseId: string
): Promise<GroupRecord[]> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');
  try {
    const q = query(
      collection(db, 'groups'),
      where('courseId', '==', courseId),
      limit(100)
    );
    const snap = await getDocs(q);
    const groups = snap.docs.map((d) => {
      const data = d.data();
      return {
        groupId: String(data.groupId ?? d.id),
        courseId: String(data.courseId ?? courseId),
        name: String(data.name ?? ''),
        memberUids: Array.isArray(data.memberUids)
          ? data.memberUids.map(String)
          : [],
        leaderUid: String(data.leaderUid ?? ''),
        createdBy: String(data.createdBy ?? ''),
        createdAtIso: timestampToIso(data.createdAt),
        updatedAtIso: timestampToIso(data.updatedAt),
      };
    });
    return groups.sort((a, b) => a.name.localeCompare(b.name, 'th'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'groups');
  }
}

export async function createGroup(params: {
  courseId: string;
  name: string;
  memberKeys: string[];
  leaderKey: string;
  teacherUid: string;
  existingGroups: GroupRecord[];
}): Promise<void> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');
  const name = params.name.trim();
  if (!name) throw new Error('กรุณากรอกชื่อกลุ่ม');
  if (params.memberKeys.length === 0) {
    throw new Error('กรุณาเลือกสมาชิกอย่างน้อย 1 คน');
  }
  if (!params.leaderKey || !params.memberKeys.includes(params.leaderKey)) {
    throw new Error('กรุณากำหนดตัวแทนส่งรายงาน 1 คนจากสมาชิกในกลุ่ม');
  }

  for (const existing of params.existingGroups) {
    const conflict = params.memberKeys.find((k) =>
      existing.memberUids.includes(k)
    );
    if (conflict) {
      throw new Error(
        `พบนักศึกษาที่สังกัดอยู่ในกลุ่ม "${existing.name}" แล้ว (1 คนอยู่ได้เพียง 1 กลุ่มต่อรายวิชา)`
      );
    }
  }

  const groupRef = doc(collection(db, 'groups'));
  const groupId = groupRef.id;

  try {
    await setDoc(groupRef, {
      groupId,
      courseId: params.courseId,
      name,
      memberUids: params.memberKeys,
      leaderUid: params.leaderKey,
      createdBy: params.teacherUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groups/${groupId}`);
  }
}

export async function updateGroup(params: {
  groupId: string;
  courseId: string;
  name: string;
  memberKeys: string[];
  leaderKey: string;
  existingGroups: GroupRecord[];
}): Promise<void> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');
  const name = params.name.trim();
  if (!name) throw new Error('กรุณากรอกชื่อกลุ่ม');
  if (params.memberKeys.length === 0) {
    throw new Error('กรุณาเลือกสมาชิกอย่างน้อย 1 คน');
  }
  if (!params.leaderKey || !params.memberKeys.includes(params.leaderKey)) {
    throw new Error('กรุณากำหนดตัวแทนส่งรายงาน 1 คนจากสมาชิกในกลุ่ม');
  }

  for (const existing of params.existingGroups) {
    if (existing.groupId === params.groupId) continue;
    const conflict = params.memberKeys.find((k) =>
      existing.memberUids.includes(k)
    );
    if (conflict) {
      throw new Error(
        `พบนักศึกษาที่สังกัดอยู่ในกลุ่ม "${existing.name}" แล้ว (1 คนอยู่ได้เพียง 1 กลุ่มต่อรายวิชา)`
      );
    }
  }

  try {
    await updateDoc(doc(db, 'groups', params.groupId), {
      name,
      memberUids: params.memberKeys,
      leaderUid: params.leaderKey,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `groups/${params.groupId}`);
  }
}

export async function deleteGroup(groupId: string): Promise<void> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');
  try {
    await deleteDoc(doc(db, 'groups', groupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `groups/${groupId}`);
  }
}

export interface StudentCourseGroupView {
  course: CourseRecord;
  myEnrollment: EnrollmentRecord;
  group: GroupRecord | null;
  groupMembers: {
    memberKey: string;
    studentNumber: number;
    studentId: string;
    fullName: string;
    email: string;
    isMe: boolean;
    isLeader: boolean;
  }[];
}

export async function fetchStudentCoursesAndGroups(params: {
  uid: string;
  email: string;
}): Promise<StudentCourseGroupView[]> {
  if (!db) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase');
  const normalizedEmail = normalizeEmail(params.email);
  const pendingToken = toPendingMemberToken(normalizedEmail);

  let myEnrollments: EnrollmentRecord[] = [];
  try {
    const q = query(
      collection(db, 'enrollments'),
      where('email', '==', normalizedEmail),
      limit(50)
    );
    const snap = await getDocs(q);
    myEnrollments = snap.docs.map((d) => {
      const data = d.data();
      return {
        enrollmentId: String(data.enrollmentId ?? d.id),
        courseId: String(data.courseId ?? ''),
        studentUid:
          typeof data.studentUid === 'string' ? data.studentUid : null,
        studentId: String(data.studentId ?? ''),
        studentNumber: Number(data.studentNumber ?? 0),
        fullName: String(data.fullName ?? ''),
        email: String(data.email ?? normalizedEmail),
        createdAtIso: timestampToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'enrollments');
  }

  const results: StudentCourseGroupView[] = [];

  for (const myEnrollment of myEnrollments) {
    const courseId = myEnrollment.courseId;
    let courseSnap;
    try {
      courseSnap = await getDoc(doc(db, 'courses', courseId));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `courses/${courseId}`);
    }
    if (!courseSnap.exists()) continue;

    const cData = courseSnap.data();
    const course: CourseRecord = {
      courseId: String(cData.courseId ?? courseSnap.id),
      name: String(cData.name ?? ''),
      courseCode: String(cData.courseCode ?? ''),
      term: String(cData.term ?? ''),
      academicYear: String(cData.academicYear ?? ''),
      teacherIds: Array.isArray(cData.teacherIds)
        ? cData.teacherIds.map(String)
        : [],
      createdBy: String(cData.createdBy ?? ''),
      createdAtIso: timestampToIso(cData.createdAt),
      updatedAtIso: timestampToIso(cData.updatedAt),
    };

    const [courseEnrollments, courseGroups] = await Promise.all([
      fetchCourseEnrollments(courseId),
      fetchCourseGroups(courseId),
    ]);

    const myGroup =
      courseGroups.find(
        (g) =>
          g.memberUids.includes(params.uid) ||
          g.memberUids.includes(pendingToken)
      ) ?? null;

    const enrollmentByKey = new Map<string, EnrollmentRecord>();
    for (const enr of courseEnrollments) {
      enrollmentByKey.set(getEnrollmentMemberKey(enr), enr);
      enrollmentByKey.set(toPendingMemberToken(enr.email), enr);
      if (enr.studentUid) {
        enrollmentByKey.set(enr.studentUid, enr);
      }
    }

    const groupMembers = myGroup
      ? myGroup.memberUids
          .map((memberKey) => {
            const enr = enrollmentByKey.get(memberKey);
            const isMe =
              memberKey === params.uid ||
              memberKey === pendingToken ||
              (enr !== undefined && normalizeEmail(enr.email) === normalizedEmail);
            return {
              memberKey,
              studentNumber: enr?.studentNumber ?? 0,
              studentId: enr?.studentId ?? '-',
              fullName: enr?.fullName ?? memberKey,
              email: enr?.email ?? '',
              isMe,
              isLeader: myGroup.leaderUid === memberKey,
            };
          })
          .sort((a, b) => a.studentNumber - b.studentNumber)
      : [];

    results.push({
      course,
      myEnrollment,
      group: myGroup,
      groupMembers,
    });
  }

  return results.sort((a, b) =>
    a.course.courseCode.localeCompare(b.course.courseCode, 'th')
  );
}
