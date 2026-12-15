import { ArrowRight } from 'lucide-react';
import {
  MOCK_ASSIGNMENTS,
  MOCK_COURSES,
  MOCK_GROUPS,
  MOCK_STUDENT_PEER_EVALS,
  MOCK_STUDENT_PROFILE,
  MOCK_STUDENT_RESULTS,
  MOCK_SUBMISSIONS,
} from '../../data/mockData';
import {
  AssignmentStatus,
  PeerEvalStatus,
  StudentRoute,
  SubmissionStatus,
} from '../../types/domain';
import { formatThaiDateTimeBE } from '../../utils/dateFormat';
import {
  AssignmentStatusText,
  PeerEvalStatusText,
  SubmissionStatusText,
} from '../../components/common/StatusText';

interface StudentDashboardPageProps {
  onNavigate: (route: StudentRoute) => void;
}

export function StudentDashboardPage({
  onNavigate,
}: StudentDashboardPageProps) {
  const myGroups = MOCK_GROUPS.filter((g) =>
    g.members.some((m) => m.uid === MOCK_STUDENT_PROFILE.uid)
  );
  const myCourseIds = new Set(myGroups.map((g) => g.courseId));
  const visibleAssignments = MOCK_ASSIGNMENTS.filter(
    (a) =>
      myCourseIds.has(a.courseId) && a.status !== AssignmentStatus.Draft
  );
  const openAssignmentsCount = visibleAssignments.filter(
    (a) => a.status === AssignmentStatus.Open
  ).length;
  const pendingPeerEvals = MOCK_STUDENT_PEER_EVALS.filter(
    (e) => e.evalStatus === PeerEvalStatus.Pending
  );
  const publishedResultsCount = MOCK_STUDENT_RESULTS.filter(
    (r) => r.isPublished
  ).length;

  const summaryItems = [
    {
      label: 'กลุ่มเรียนของฉัน',
      value: myGroups.length,
      unit: 'กลุ่ม',
      route: 'student-group' as StudentRoute,
    },
    {
      label: 'งานที่เปิดรับส่ง',
      value: openAssignmentsCount,
      unit: 'งาน',
      route: 'student-assignments' as StudentRoute,
    },
    {
      label: 'รอประเมินเพื่อน',
      value: pendingPeerEvals.length,
      unit: 'งาน',
      route: 'student-peer-eval' as StudentRoute,
    },
    {
      label: 'ผลคะแนนที่เปิดเผยแล้ว',
      value: publishedResultsCount,
      unit: 'รายการ',
      route: 'student-results' as StudentRoute,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Compact KPI Row */}
      <section aria-label="สรุปสถานะของนักศึกษา">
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

      {/* Active Assignments Overview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">
            งานและสถานะการส่งของกลุ่ม
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('student-assignments')}
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>ดูทั้งหมด</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border border-slate-200 rounded-xl bg-white divide-y divide-slate-200">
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
              <div
                key={assignment.assignmentId}
                className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 tabular-nums">
                    {course?.courseCode} · {group?.name} ·{' '}
                    {isLeader ? 'บทบาท: ตัวแทนกลุ่ม' : 'บทบาท: สมาชิกกลุ่ม'}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">
                    {assignment.title}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    กำหนดส่ง {formatThaiDateTimeBE(assignment.deadlineAt)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 shrink-0">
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
      </section>

      {/* Peer Evaluation Reminder List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">
            รายการประเมินสมาชิกกลุ่ม
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('student-peer-eval')}
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>ไปหน้าประเมินเพื่อน</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border border-slate-200 rounded-xl bg-white divide-y divide-slate-200">
          {MOCK_STUDENT_PEER_EVALS.map((evalSummary) => {
            const assignment = MOCK_ASSIGNMENTS.find(
              (a) => a.assignmentId === evalSummary.assignmentId
            );
            const course = MOCK_COURSES.find(
              (c) => c.courseId === evalSummary.courseId
            );
            return (
              <div
                key={evalSummary.assignmentId}
                className="px-4 py-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {assignment?.title ?? '-'}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {course?.courseCode} · ประเมินเพื่อนแล้ว{' '}
                    {evalSummary.submittedCount}/{evalSummary.totalRequiredCount}{' '}
                    คน
                  </div>
                </div>
                <div className="shrink-0">
                  <PeerEvalStatusText status={evalSummary.evalStatus} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
