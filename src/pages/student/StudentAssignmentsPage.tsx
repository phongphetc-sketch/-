import { useState } from 'react';
import {
  MOCK_ASSIGNMENTS,
  MOCK_COURSES,
  MOCK_GROUPS,
  MOCK_STUDENT_PROFILE,
  MOCK_SUBMISSIONS,
} from '../../data/mockData';
import {
  Assignment,
  AssignmentStatus,
  SubmissionStatus,
} from '../../types/domain';
import { formatThaiDateTimeBE } from '../../utils/dateFormat';
import {
  AssignmentStatusText,
  SubmissionStatusText,
} from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { DetailDrawer } from '../../components/common/DetailDrawer';

export function StudentAssignmentsPage() {
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [selectedAssignment, setSelectedAssignment] =
    useState<Assignment | null>(null);

  const myGroups = MOCK_GROUPS.filter((g) =>
    g.members.some((m) => m.uid === MOCK_STUDENT_PROFILE.uid)
  );
  const myCourseIds = new Set(myGroups.map((g) => g.courseId));

  const visibleAssignments = MOCK_ASSIGNMENTS.filter((a) => {
    if (!myCourseIds.has(a.courseId)) return false;
    if (a.status === AssignmentStatus.Draft) return false;
    if (courseFilter !== 'all' && a.courseId !== courseFilter) return false;
    return true;
  });

  const selectedGroup = selectedAssignment
    ? myGroups.find((g) => g.courseId === selectedAssignment.courseId)
    : undefined;
  const selectedSubmission = selectedAssignment
    ? MOCK_SUBMISSIONS.find(
        (s) =>
          s.assignmentId === selectedAssignment.assignmentId &&
          s.groupId === selectedGroup?.groupId
      )
    : undefined;

  return (
    <div className="space-y-5">
      {/* Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="student-assignment-course"
            className="text-sm font-medium text-slate-700"
          >
            รายวิชา:
          </label>
          <select
            id="student-assignment-course"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">ทุกรายวิชาที่สังกัดกลุ่ม</option>
            {MOCK_COURSES.map((course) => (
              <option key={course.courseId} value={course.courseId}>
                {course.courseCode} — {course.name}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500">
          หมายเหตุ: เฉพาะตัวแทนกลุ่มเท่านั้นที่จะอัปโหลด PDF ใน Module 4
        </div>
      </div>

      {visibleAssignments.length === 0 ? (
        <EmptyState
          title="ยังไม่มีงานที่มอบหมายในรายวิชานี้"
          description="รายวิชาที่เลือกยังไม่มีงานที่เผยแพร่ หรือคุณยังไม่ได้ถูกจัดเข้ากลุ่มในรายวิชานี้"
          actionLabel="แสดงงานทั้งหมด"
          onAction={() => setCourseFilter('all')}
        />
      ) : (
        <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">ชื่องาน / รายวิชา</th>
                  <th className="py-3 px-4">กำหนดส่ง (พ.ศ.)</th>
                  <th className="py-3 px-4">บทบาทในกลุ่ม</th>
                  <th className="py-3 px-4">สถานะงาน</th>
                  <th className="py-3 px-4">สถานะส่งไฟล์</th>
                  <th className="py-3 px-4 text-right">รายละเอียด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {visibleAssignments.map((assignment) => {
                  const course = MOCK_COURSES.find(
                    (c) => c.courseId === assignment.courseId
                  );
                  const group = myGroups.find(
                    (g) => g.courseId === assignment.courseId
                  );
                  const submission = MOCK_SUBMISSIONS.find(
                    (s) =>
                      s.assignmentId === assignment.assignmentId &&
                      s.groupId === group?.groupId
                  );
                  const isLeader =
                    group?.leaderUid === MOCK_STUDENT_PROFILE.uid;

                  return (
                    <tr
                      key={assignment.assignmentId}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">
                          {assignment.title}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {course?.courseCode} · {group?.name}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatThaiDateTimeBE(assignment.deadlineAt)}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {isLeader ? (
                          <span className="font-medium text-blue-700">
                            ตัวแทนกลุ่ม (ผู้ส่ง)
                          </span>
                        ) : (
                          <span className="text-slate-600">สมาชิกกลุ่ม</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <AssignmentStatusText status={assignment.status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <SubmissionStatusText
                          status={
                            submission?.status ?? SubmissionStatus.NotSubmitted
                          }
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedAssignment(assignment)}
                          className="text-sm font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap"
                        >
                          เปิดดู
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-200 md:hidden">
            {visibleAssignments.map((assignment) => {
              const course = MOCK_COURSES.find(
                (c) => c.courseId === assignment.courseId
              );
              const group = myGroups.find(
                (g) => g.courseId === assignment.courseId
              );
              const submission = MOCK_SUBMISSIONS.find(
                (s) =>
                  s.assignmentId === assignment.assignmentId &&
                  s.groupId === group?.groupId
              );
              const isLeader = group?.leaderUid === MOCK_STUDENT_PROFILE.uid;

              return (
                <div key={assignment.assignmentId} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {course?.courseCode} · {group?.name}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-900">
                        {assignment.title}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedAssignment(assignment)}
                      className="text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer shrink-0"
                    >
                      เปิดดู
                    </button>
                  </div>
                  <div className="text-xs text-slate-600 tabular-nums">
                    กำหนดส่ง {formatThaiDateTimeBE(assignment.deadlineAt)} ·{' '}
                    {isLeader ? 'ตัวแทนกลุ่ม' : 'สมาชิกกลุ่ม'}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <AssignmentStatusText status={assignment.status} />
                    <SubmissionStatusText
                      status={
                        submission?.status ?? SubmissionStatus.NotSubmitted
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <DetailDrawer
        open={selectedAssignment !== null}
        onClose={() => setSelectedAssignment(null)}
        title={selectedAssignment?.title ?? ''}
        subtitle={
          selectedAssignment
            ? `${
                MOCK_COURSES.find(
                  (c) => c.courseId === selectedAssignment.courseId
                )?.name ?? ''
              }`
            : undefined
        }
      >
        {selectedAssignment && (
          <div className="space-y-5 text-sm">
            <div>
              <div className="text-xs font-medium text-slate-500">
                รายละเอียดงาน
              </div>
              <p className="mt-1.5 text-slate-700 leading-relaxed">
                {selectedAssignment.description}
              </p>
            </div>

            <dl className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/50">
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">กลุ่มของฉัน</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {selectedGroup?.name ?? '-'}
                </dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">กำหนดส่ง (พ.ศ.)</dt>
                <dd className="text-slate-900 tabular-nums text-right">
                  {formatThaiDateTimeBE(selectedAssignment.deadlineAt, 'long')}
                </dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">สถานะการส่งของกลุ่ม</dt>
                <dd>
                  <SubmissionStatusText
                    status={
                      selectedSubmission?.status ??
                      SubmissionStatus.NotSubmitted
                    }
                  />
                </dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">ไฟล์ล่าสุด (จำลอง)</dt>
                <dd className="font-mono text-xs text-slate-900 text-right break-all">
                  {selectedSubmission?.fileName ?? 'ยังไม่มีการส่งไฟล์'}
                </dd>
              </div>
              {selectedSubmission?.submittedAt && (
                <div className="px-4 py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">เวลาส่งล่าสุด (พ.ศ.)</dt>
                  <dd className="text-slate-900 tabular-nums text-right">
                    {formatThaiDateTimeBE(selectedSubmission.submittedAt, 'long')}
                  </dd>
                </div>
              )}
            </dl>

            <p className="text-xs text-slate-500 leading-relaxed">
              ระบบอัปโหลดไฟล์ PDF จริงไปยัง Google Drive ผ่านตัวแทนกลุ่มจะเปิดใช้งานใน Module 4
            </p>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
