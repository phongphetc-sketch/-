import { useState } from 'react';
import {
  MOCK_ASSIGNMENTS,
  MOCK_COURSES,
  MOCK_GROUPS,
  MOCK_TEACHER_GRADING,
} from '../../data/mockData';
import { GroupGradingRecord } from '../../types/domain';
import { formatThaiDateTimeBE } from '../../utils/dateFormat';
import {
  PeerEvalStatusText,
  SubmissionStatusText,
} from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { DetailDrawer } from '../../components/common/DetailDrawer';

export function TeacherGradingPage() {
  const [assignmentFilter, setAssignmentFilter] = useState<string>('all');
  const [selectedRecord, setSelectedRecord] =
    useState<GroupGradingRecord | null>(null);

  const filteredRecords = MOCK_TEACHER_GRADING.filter((record) =>
    assignmentFilter === 'all'
      ? true
      : record.assignmentId === assignmentFilter
  );

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="grading-assignment-filter"
            className="text-sm font-medium text-slate-700"
          >
            กรองตามงาน:
          </label>
          <select
            id="grading-assignment-filter"
            value={assignmentFilter}
            onChange={(e) => setAssignmentFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none max-w-full"
          >
            <option value="all">
              งานทั้งหมด ({MOCK_TEACHER_GRADING.length} รายการ)
            </option>
            {MOCK_ASSIGNMENTS.map((assignment) => (
              <option
                key={assignment.assignmentId}
                value={assignment.assignmentId}
              >
                {assignment.title}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500">
          การบันทึกคะแนนและส่งออก Excel จะพัฒนาใน Module 6
        </div>
      </div>

      {filteredRecords.length === 0 ? (
        <EmptyState
          title="ยังไม่มีข้อมูลการส่งงานสำหรับรายการนี้"
          description="งานที่เลือกยังไม่มีกลุ่มนักศึกษาส่งรายงาน หรือยังอยู่ในสถานะฉบับร่าง"
          actionLabel="แสดงรายการทั้งหมด"
          onAction={() => setAssignmentFilter('all')}
        />
      ) : (
        <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">กลุ่ม / รายวิชา</th>
                  <th className="py-3 px-4">งานที่มอบหมาย</th>
                  <th className="py-3 px-4">การส่งรายงาน</th>
                  <th className="py-3 px-4">ประเมินเพื่อน</th>
                  <th className="py-3 px-4 text-right">คะแนนกลุ่ม</th>
                  <th className="py-3 px-4">การเปิดเผย</th>
                  <th className="py-3 px-4 text-right">ตรวจสอบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredRecords.map((record) => {
                  const group = MOCK_GROUPS.find(
                    (g) => g.groupId === record.groupId
                  );
                  const course = MOCK_COURSES.find(
                    (c) => c.courseId === record.courseId
                  );
                  const assignment = MOCK_ASSIGNMENTS.find(
                    (a) => a.assignmentId === record.assignmentId
                  );
                  return (
                    <tr
                      key={record.gradeId}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">
                          {group?.name ?? '-'}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {course?.courseCode ?? '-'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 max-w-xs">
                        <div className="truncate">
                          {assignment?.title ?? '-'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <SubmissionStatusText status={record.submissionStatus} />
                      </td>
                      <td className="py-3.5 px-4">
                        <PeerEvalStatusText status={record.peerEvalStatus} />
                        <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                          {record.peerEvalCompletedCount}/{record.peerEvalTotalCount}{' '}
                          รายการ
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {record.awardedGroupScore !== undefined
                          ? `${record.awardedGroupScore.toFixed(1)} / ${record.maxScore}`
                          : `ยังไม่ให้คะแนน (${record.maxScore})`}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {record.isPublished ? (
                          <span className="font-medium text-emerald-700">
                            เปิดเผยแล้ว
                          </span>
                        ) : (
                          <span className="text-slate-500">ยังไม่เปิดเผย</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(record)}
                          className="text-sm font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap"
                        >
                          ดูข้อมูล
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-200 lg:hidden">
            {filteredRecords.map((record) => {
              const group = MOCK_GROUPS.find(
                (g) => g.groupId === record.groupId
              );
              const course = MOCK_COURSES.find(
                (c) => c.courseId === record.courseId
              );
              const assignment = MOCK_ASSIGNMENTS.find(
                (a) => a.assignmentId === record.assignmentId
              );
              return (
                <div key={record.gradeId} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500 tabular-nums">
                        {course?.courseCode} · {assignment?.title}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-900">
                        {group?.name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedRecord(record)}
                      className="text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer shrink-0"
                    >
                      ดูข้อมูล
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <SubmissionStatusText status={record.submissionStatus} />
                    <PeerEvalStatusText status={record.peerEvalStatus} />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums pt-1 border-t border-slate-100">
                    <span>
                      คะแนนกลุ่ม:{' '}
                      {record.awardedGroupScore !== undefined
                        ? `${record.awardedGroupScore.toFixed(1)} / ${record.maxScore}`
                        : 'รอตรวจ'}
                    </span>
                    <span>
                      {record.isPublished ? 'เปิดเผยคะแนนแล้ว' : 'ยังไม่เปิดเผย'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <DetailDrawer
        open={selectedRecord !== null}
        onClose={() => setSelectedRecord(null)}
        title={
          selectedRecord
            ? MOCK_GROUPS.find((g) => g.groupId === selectedRecord.groupId)
                ?.name ?? ''
            : ''
        }
        subtitle={
          selectedRecord
            ? MOCK_ASSIGNMENTS.find(
                (a) => a.assignmentId === selectedRecord.assignmentId
              )?.title
            : undefined
        }
      >
        {selectedRecord && (
          <div className="space-y-4 text-sm">
            <dl className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/50">
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">ไฟล์รายงานจำลอง</dt>
                <dd className="font-mono text-xs text-slate-900 text-right break-all">
                  {selectedRecord.submittedFileName ?? 'ยังไม่มีไฟล์'}
                </dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">เวลาที่ส่ง (พ.ศ.)</dt>
                <dd className="text-slate-900 tabular-nums text-right">
                  {selectedRecord.submittedAt
                    ? formatThaiDateTimeBE(selectedRecord.submittedAt, 'long')
                    : '-'}
                </dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">ความคืบหน้าประเมินเพื่อน</dt>
                <dd className="text-slate-900 tabular-nums text-right">
                  {selectedRecord.peerEvalCompletedCount}/
                  {selectedRecord.peerEvalTotalCount} รายการ
                </dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">คะแนนกลุ่มที่บันทึก (จำลอง)</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {selectedRecord.awardedGroupScore !== undefined
                    ? `${selectedRecord.awardedGroupScore.toFixed(1)} / ${selectedRecord.maxScore}`
                    : 'ยังไม่ได้ให้คะแนน'}
                </dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-slate-500">สถานะการเปิดเผยคะแนน</dt>
                <dd className="text-slate-900 text-right">
                  {selectedRecord.isPublished && selectedRecord.publishedAt
                    ? `เปิดเผยเมื่อ ${formatThaiDateTimeBE(selectedRecord.publishedAt)}`
                    : 'ยังไม่เปิดเผยให้นักศึกษา'}
                </dd>
              </div>
            </dl>

            <p className="text-xs text-slate-500 leading-relaxed">
              หมายเหตุ: การเปิดดูไฟล์ PDF จาก Google Drive การกรอกคะแนนกลุ่ม และการคำนวณคะแนนรายบุคคลจะเชื่อมต่อใน Module 4–6
            </p>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
