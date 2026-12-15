import { ArrowRight } from 'lucide-react';
import {
  MOCK_ASSIGNMENTS,
  MOCK_COURSES,
  MOCK_GROUPS,
  MOCK_SUBMISSIONS,
  MOCK_TEACHER_GRADING,
} from '../../data/mockData';
import {
  AssignmentStatus,
  SubmissionStatus,
  TeacherRoute,
} from '../../types/domain';
import { formatThaiDateTimeBE } from '../../utils/dateFormat';
import {
  AssignmentStatusText,
  SubmissionStatusText,
} from '../../components/common/StatusText';

interface TeacherDashboardPageProps {
  onNavigate: (route: TeacherRoute) => void;
}

export function TeacherDashboardPage({
  onNavigate,
}: TeacherDashboardPageProps) {
  const openAssignments = MOCK_ASSIGNMENTS.filter(
    (a) => a.status === AssignmentStatus.Open
  );
  const pendingReviewCount = MOCK_TEACHER_GRADING.filter(
    (g) => g.awardedGroupScore === undefined
  ).length;
  const recentSubmissions = MOCK_SUBMISSIONS.filter(
    (s) => s.status !== SubmissionStatus.NotSubmitted
  ).slice(0, 4);

  const summaryItems = [
    {
      label: 'รายวิชาที่ดูแล',
      value: MOCK_COURSES.length,
      unit: 'วิชา',
      route: 'teacher-courses' as TeacherRoute,
    },
    {
      label: 'กลุ่มนักศึกษาทั้งหมด',
      value: MOCK_GROUPS.length,
      unit: 'กลุ่ม',
      route: 'teacher-groups' as TeacherRoute,
    },
    {
      label: 'งานที่กำลังเปิดรับ',
      value: openAssignments.length,
      unit: 'งาน',
      route: 'teacher-assignments' as TeacherRoute,
    },
    {
      label: 'รายงานรอตรวจให้คะแนน',
      value: pendingReviewCount,
      unit: 'รายการ',
      route: 'teacher-grading' as TeacherRoute,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Compact KPI Row */}
      <section aria-label="สรุปภาพรวมรายวิชาและงาน">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
          {summaryItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.route)}
              className="p-5 text-left hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600"
            >
              <div className="text-xs font-medium text-slate-500">
                {item.label}
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {item.value}
                </span>
                <span className="text-xs text-slate-500">{item.unit}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Upcoming Deadlines */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">
            งานที่มอบหมายล่าสุด
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('teacher-assignments')}
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>ดูทั้งหมด</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">ชื่องาน</th>
                  <th className="py-3 px-4">รายวิชา</th>
                  <th className="py-3 px-4">กำหนดส่ง (พ.ศ.)</th>
                  <th className="py-3 px-4 text-right">คะแนนเต็ม</th>
                  <th className="py-3 px-4">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {MOCK_ASSIGNMENTS.map((assignment) => {
                  const course = MOCK_COURSES.find(
                    (c) => c.courseId === assignment.courseId
                  );
                  return (
                    <tr
                      key={assignment.assignmentId}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-medium text-slate-900">
                        {assignment.title}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                        {course?.courseCode ?? '-'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatThaiDateTimeBE(assignment.deadlineAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-slate-900 tabular-nums">
                        {assignment.maxGroupScore}
                      </td>
                      <td className="py-3.5 px-4">
                        <AssignmentStatusText status={assignment.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-200 md:hidden">
            {MOCK_ASSIGNMENTS.map((assignment) => {
              const course = MOCK_COURSES.find(
                (c) => c.courseId === assignment.courseId
              );
              return (
                <div key={assignment.assignmentId} className="p-4 space-y-2">
                  <div className="text-sm font-semibold text-slate-900">
                    {assignment.title}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {course?.courseCode ?? '-'} · คะแนนเต็ม {assignment.maxGroupScore} ·{' '}
                    {formatThaiDateTimeBE(assignment.deadlineAt)}
                  </div>
                  <div>
                    <AssignmentStatusText status={assignment.status} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent Submissions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">
            การส่งรายงานล่าสุดจากกลุ่มนักศึกษา
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('teacher-grading')}
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>ไปหน้าตรวจรายงาน</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border border-slate-200 rounded-xl bg-white divide-y divide-slate-200">
          {recentSubmissions.map((sub) => {
            const group = MOCK_GROUPS.find((g) => g.groupId === sub.groupId);
            const course = MOCK_COURSES.find((c) => c.courseId === sub.courseId);
            return (
              <div
                key={sub.submissionId}
                className="px-4 py-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {sub.fileName ?? 'ไม่มีไฟล์'}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {course?.courseCode} · {group?.name} · ส่งโดย{' '}
                    {sub.submittedByName}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {sub.submittedAt && (
                    <span className="text-xs text-slate-500 tabular-nums">
                      {formatThaiDateTimeBE(sub.submittedAt)}
                    </span>
                  )}
                  <SubmissionStatusText status={sub.status} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
