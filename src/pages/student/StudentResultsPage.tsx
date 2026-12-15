import { useState } from 'react';
import { Eye, Lock } from 'lucide-react';
import {
  MOCK_ASSIGNMENTS,
  MOCK_COURSES,
  MOCK_GROUPS,
  MOCK_STUDENT_RESULTS,
} from '../../data/mockData';
import { formatThaiDateTimeBE } from '../../utils/dateFormat';
import { EmptyState } from '../../components/common/EmptyState';

export function StudentResultsPage() {
  const [courseFilter, setCourseFilter] = useState<string>('all');

  const filteredResults = MOCK_STUDENT_RESULTS.filter((res) =>
    courseFilter === 'all' ? true : res.courseId === courseFilter
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="student-result-course"
            className="text-sm font-medium text-slate-700"
          >
            เลือกรายวิชา:
          </label>
          <select
            id="student-result-course"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">ทุกรายวิชา</option>
            {MOCK_COURSES.map((course) => (
              <option key={course.courseId} value={course.courseId}>
                {course.courseCode} — {course.name}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500">
          แสดงเฉพาะคะแนนที่อาจารย์เปิดเผยแล้วเท่านั้น (ข้อมูลจำลอง)
        </div>
      </div>

      {filteredResults.length === 0 ? (
        <EmptyState
          title="ยังไม่มีรายการผลคะแนนในรายวิชานี้"
          description="ยังไม่มีงานที่ตรวจให้คะแนนหรือเปิดเผยผลคะแนนสำหรับรายวิชาที่เลือก"
          actionLabel="แสดงผลคะแนนทั้งหมด"
          onAction={() => setCourseFilter('all')}
        />
      ) : (
        <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">งาน / รายวิชา</th>
                  <th className="py-3 px-4">กลุ่ม</th>
                  <th className="py-3 px-4 text-right">คะแนนกลุ่ม</th>
                  <th className="py-3 px-4 text-right">% ประเมินเฉลี่ย</th>
                  <th className="py-3 px-4 text-right">คะแนนรายบุคคล</th>
                  <th className="py-3 px-4">สถานะการเปิดเผย</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredResults.map((result) => {
                  const assignment = MOCK_ASSIGNMENTS.find(
                    (a) => a.assignmentId === result.assignmentId
                  );
                  const course = MOCK_COURSES.find(
                    (c) => c.courseId === result.courseId
                  );
                  const group = MOCK_GROUPS.find(
                    (g) => g.groupId === result.groupId
                  );
                  const canShowFinal =
                    result.isPublished && result.isEvalComplete;

                  return (
                    <tr
                      key={result.resultId}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">
                          {assignment?.title ?? '-'}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {course?.courseCode}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {group?.name ?? '-'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-700 tabular-nums whitespace-nowrap">
                        {canShowFinal &&
                        result.awardedGroupScore !== undefined
                          ? `${result.awardedGroupScore.toFixed(1)} / ${result.maxScore}`
                          : `— / ${result.maxScore}`}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-700 tabular-nums whitespace-nowrap">
                        {canShowFinal &&
                        result.averagePeerPercent !== undefined
                          ? `${result.averagePeerPercent.toFixed(2)}%`
                          : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {canShowFinal &&
                        result.individualScore !== undefined
                          ? `${result.individualScore.toFixed(2)} / ${result.maxScore}`
                          : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {canShowFinal ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 whitespace-nowrap">
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              เปิดเผยแล้ว
                              {result.publishedAt
                                ? ` · ${formatThaiDateTimeBE(result.publishedAt)}`
                                : ''}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-slate-500 whitespace-nowrap">
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {!result.isPublished
                                ? 'อาจารย์ยังไม่เปิดเผยคะแนน'
                                : 'รอผลประเมินเพื่อนครบทุกคน'}
                            </span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-200 md:hidden">
            {filteredResults.map((result) => {
              const assignment = MOCK_ASSIGNMENTS.find(
                (a) => a.assignmentId === result.assignmentId
              );
              const course = MOCK_COURSES.find(
                (c) => c.courseId === result.courseId
              );
              const group = MOCK_GROUPS.find(
                (g) => g.groupId === result.groupId
              );
              const canShowFinal = result.isPublished && result.isEvalComplete;

              return (
                <div key={result.resultId} className="p-4 space-y-2.5">
                  <div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {course?.courseCode} · {group?.name}
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-900">
                      {assignment?.title ?? '-'}
                    </div>
                  </div>

                  {canShowFinal ? (
                    <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs tabular-nums">
                      <div>
                        <div className="text-slate-500">คะแนนกลุ่ม</div>
                        <div className="mt-0.5 font-medium text-slate-900">
                          {result.awardedGroupScore?.toFixed(1)}/{result.maxScore}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">% ประเมิน</div>
                        <div className="mt-0.5 font-medium text-slate-900">
                          {result.averagePeerPercent?.toFixed(2)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">คะแนนที่ได้</div>
                        <div className="mt-0.5 font-semibold text-blue-800">
                          {result.individualScore?.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {!result.isPublished
                          ? 'อาจารย์ยังไม่เปิดเผยคะแนน'
                          : 'รอผลประเมินเพื่อนครบทุกคน'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
