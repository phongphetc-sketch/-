import { useState } from 'react';
import { MOCK_ASSIGNMENTS, MOCK_COURSES } from '../../data/mockData';
import { Assignment, AssignmentStatus } from '../../types/domain';
import { formatThaiDateTimeBE } from '../../utils/dateFormat';
import { AssignmentStatusText } from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { DetailDrawer } from '../../components/common/DetailDrawer';

type StatusFilter = 'all' | AssignmentStatus;

export function TeacherAssignmentsPage() {
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedAssignment, setSelectedAssignment] =
    useState<Assignment | null>(null);

  const filteredAssignments = MOCK_ASSIGNMENTS.filter((item) => {
    const matchCourse =
      courseFilter === 'all' || item.courseId === courseFilter;
    const matchStatus =
      statusFilter === 'all' || item.status === statusFilter;
    return matchCourse && matchStatus;
  });

  const statusTabs: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'ทั้งหมด' },
    { value: AssignmentStatus.Open, label: 'เปิดรับงาน' },
    { value: AssignmentStatus.Closed, label: 'ปิดรับงาน' },
    { value: AssignmentStatus.Published, label: 'เปิดเผยคะแนน' },
    { value: AssignmentStatus.Draft, label: 'ฉบับร่าง' },
  ];

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 self-start"
          role="group"
          aria-label="กรองตามสถานะงาน"
        >
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                statusFilter === tab.value
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          aria-label="กรองตามรายวิชา"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none self-start lg:self-auto"
        >
          <option value="all">ทุกรายวิชา</option>
          {MOCK_COURSES.map((course) => (
            <option key={course.courseId} value={course.courseId}>
              {course.courseCode} — {course.name}
            </option>
          ))}
        </select>
      </div>

      {filteredAssignments.length === 0 ? (
        <EmptyState
          title="ไม่พบงานที่มอบหมาย"
          description="ไม่มีงานที่ตรงกับรายวิชาหรือสถานะที่เลือก"
          actionLabel="ล้างตัวกรอง"
          onAction={() => {
            setCourseFilter('all');
            setStatusFilter('all');
          }}
        />
      ) : (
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
                  <th className="py-3 px-4 text-right">รายละเอียด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredAssignments.map((assignment) => {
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
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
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
            {filteredAssignments.map((assignment) => {
              const course = MOCK_COURSES.find(
                (c) => c.courseId === assignment.courseId
              );
              return (
                <div key={assignment.assignmentId} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm font-semibold text-slate-900">
                      {assignment.title}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedAssignment(assignment)}
                      className="text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer shrink-0"
                    >
                      เปิดดู
                    </button>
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
      )}

      <DetailDrawer
        open={selectedAssignment !== null}
        onClose={() => setSelectedAssignment(null)}
        title={selectedAssignment?.title ?? ''}
        subtitle={
          selectedAssignment
            ? MOCK_COURSES.find(
                (c) => c.courseId === selectedAssignment.courseId
              )?.name
            : undefined
        }
      >
        {selectedAssignment && (
          <div className="space-y-4 text-sm">
            <div>
              <div className="text-xs font-medium text-slate-500">
                คำอธิบายงาน
              </div>
              <p className="mt-1.5 text-slate-700 leading-relaxed">
                {selectedAssignment.description}
              </p>
            </div>

            <dl className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/50">
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">สถานะปัจจุบัน</dt>
                <dd>
                  <AssignmentStatusText status={selectedAssignment.status} />
                </dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">กำหนดส่ง (พ.ศ.)</dt>
                <dd className="font-medium text-slate-900 tabular-nums text-right">
                  {formatThaiDateTimeBE(selectedAssignment.deadlineAt, 'long')}
                </dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">คะแนนเต็มระดับกลุ่ม</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {selectedAssignment.maxGroupScore} คะแนน
                </dd>
              </div>
            </dl>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
