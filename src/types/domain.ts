export enum UserRole {
  Teacher = 'teacher',
  Student = 'student',
}

export type TeacherRoute =
  | 'teacher-overview'
  | 'teacher-courses'
  | 'teacher-groups'
  | 'teacher-assignments'
  | 'teacher-grading'
  | 'teacher-users';

export type StudentRoute =
  | 'student-home'
  | 'student-assignments'
  | 'student-group'
  | 'student-peer-eval'
  | 'student-results';

export type AppRoute = TeacherRoute | StudentRoute;

export type AuthStatus =
  | 'unconfigured'
  | 'loading'
  | 'signed_out'
  | 'access_denied'
  | 'setup_pending'
  | 'authenticated';

export type DenialReason =
  | 'not_allowlisted'
  | 'inactive'
  | 'unverified_email'
  | 'invalid_record'
  | 'permission_error';

export interface AuthorizedUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  studentId?: string;
  isActive: boolean;
}

export interface AllowedUserEntry {
  email: string;
  role: UserRole;
  isActive: boolean;
  createdByUid: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export enum AssignmentStatus {
  Draft = 'draft',
  Open = 'open',
  Closed = 'closed',
  Published = 'published',
}

export enum SubmissionStatus {
  NotSubmitted = 'not_submitted',
  SubmittedOnTime = 'submitted_on_time',
  SubmittedLate = 'submitted_late',
}

export enum PeerEvalStatus {
  Pending = 'pending',
  Submitted = 'submitted',
  Complete = 'complete',
}

export interface MockUserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  studentId?: string;
  department: string;
}

export interface Course {
  courseId: string;
  courseCode: string;
  name: string;
  term: string;
  academicYearBE: string;
  teacherName: string;
  enrolledCount: number;
  groupCount: number;
  assignmentCount: number;
}

export interface GroupMember {
  uid: string;
  studentNumber: number;
  studentId: string;
  fullName: string;
  isLeader: boolean;
}

export interface StudentGroup {
  groupId: string;
  courseId: string;
  name: string;
  members: GroupMember[];
  leaderUid: string;
}

export interface Assignment {
  assignmentId: string;
  courseId: string;
  title: string;
  description: string;
  deadlineAt: string; // ISO 8601 timestamp
  maxGroupScore: number;
  status: AssignmentStatus;
}

export interface SubmissionRecord {
  submissionId: string;
  assignmentId: string;
  courseId: string;
  groupId: string;
  status: SubmissionStatus;
  submittedByName?: string;
  submittedAt?: string;
  isLate: boolean;
  description?: string;
  fileName?: string;
  fileSizeLabel?: string;
}

export interface PeerEvaluationSummary {
  assignmentId: string;
  courseId: string;
  groupId: string;
  totalRequiredCount: number;
  submittedCount: number;
  evalStatus: PeerEvalStatus;
  targets: {
    evaluateeUid: string;
    evaluateeName: string;
    evaluateeStudentId: string;
    hasEvaluated: boolean;
    mockPreviewScorePercent?: number;
  }[];
}

export interface GroupGradingRecord {
  gradeId: string;
  assignmentId: string;
  courseId: string;
  groupId: string;
  submissionStatus: SubmissionStatus;
  submittedFileName?: string;
  submittedAt?: string;
  peerEvalStatus: PeerEvalStatus;
  peerEvalCompletedCount: number;
  peerEvalTotalCount: number;
  maxScore: number;
  awardedGroupScore?: number;
  isPublished: boolean;
  publishedAt?: string;
}

export interface StudentResultRecord {
  resultId: string;
  assignmentId: string;
  courseId: string;
  groupId: string;
  maxScore: number;
  awardedGroupScore?: number;
  averagePeerPercent?: number;
  individualScore?: number;
  isEvalComplete: boolean;
  isPublished: boolean;
  publishedAt?: string;
}

export interface CourseRecord {
  courseId: string;
  name: string;
  courseCode: string;
  term: string;
  academicYear: string;
  teacherIds: string[];
  createdBy: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface EnrollmentRecord {
  enrollmentId: string;
  courseId: string;
  studentUid: string | null;
  studentId: string;
  studentNumber: number;
  fullName: string;
  email: string;
  createdAtIso?: string;
}

export interface GroupRecord {
  groupId: string;
  courseId: string;
  name: string;
  memberUids: string[];
  leaderUid: string;
  createdBy: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

