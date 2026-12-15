import { useState } from 'react';
import {
  MOCK_ASSIGNMENTS,
  MOCK_COURSES,
  MOCK_GROUPS,
  MOCK_STUDENT_PEER_EVALS,
} from '../../data/mockData';
import { PeerEvalStatus, PeerEvaluationSummary } from '../../types/domain';
import { PeerEvalStatusText } from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { DetailDrawer } from '../../components/common/DetailDrawer';

type EvalFilter = 'all' | 'pending' | 'done';

export function StudentPeerEvalPage() {
  const [filter, setFilter] = useState<EvalFilter>('all');
  const [selectedEval, setSelectedEval] =
    useState<PeerEvaluationSummary | null>(null);

  const filteredEvals = MOCK_STUDENT_PEER_EVALS.filter((item) => {
    if (filter === 'pending') return item.evalStatus === PeerEvalStatus.Pending;
    if (filter === 'done') return item.evalStatus !== PeerEvalStatus.Pending;
    return true;
  });

  const filterTabs: { value: EvalFilter; label: string }[] = [
    { value: 'all', label: 'ทั้งหมด' },
    { value: 'pending', label: 'รอประเมิน' },
    { value: 'done', label: 'ประเมินแล้ว' },
  ];

  return (
    <div className="space-y-5">
      {/* Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start"
          role="group"
          aria-label="กรองรายการประเมินเพื่อน"
        >
          {filterTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filter === tab.value
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500">
          สมาชิกประเมินเพื่อนร่วมกลุ่มทุกคนยกเว้นตนเอง (0–100%)
        </div>
      </div>

      {filteredEvals.length === 0 ? (
        <EmptyState
          title="ไม่มีรายการประเมินเพื่อนในหมวดนี้"
          description="ยังไม่มีงานที่ต้องประเมินสมาชิกกลุ่มในตัวกรองที่เลือก"
          actionLabel="แสดงรายการทั้งหมด"
          onAction={() => setFilter('all')}
        />
      ) : (
        <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">ชื่องาน / รายวิชา</th>
                  <th className="py-3 px-4">กลุ่ม</th>
                  <th className="py-3 px-4 text-right">ความคืบหน้า</th>
                  <th className="py-3 px-4">สถานะ</th>
                  <th className="py-3 px-4 text-right">รายชื่อเพื่อน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredEvals.map((item) => {
                  const assignment = MOCK_ASSIGNMENTS.find(
                    (a) => a.assignmentId === item.assignmentId
                  );
                  const course = MOCK_COURSES.find(
                    (c) => c.courseId === item.courseId
                  );
                  const group = MOCK_GROUPS.find(
                    (g) => g.groupId === item.groupId
                  );
                  return (
                    <tr
                      key={item.assignmentId}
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
                        {item.submittedCount} / {item.totalRequiredCount} คน
                      </td>
                      <td className="py-3.5 px-4">
                        <PeerEvalStatusText status={item.evalStatus} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedEval(item)}
                          className="text-sm font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap"
                        >
                          ดูรายชื่อ
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-200 md:hidden">
            {filteredEvals.map((item) => {
              const assignment = MOCK_ASSIGNMENTS.find(
                (a) => a.assignmentId === item.assignmentId
              );
              const course = MOCK_COURSES.find(
                (c) => c.courseId === item.courseId
              );
              const group = MOCK_GROUPS.find(
                (g) => g.groupId === item.groupId
              );
              return (
                <div key={item.assignmentId} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {course?.courseCode} · {group?.name}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-900">
                        {assignment?.title ?? '-'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedEval(item)}
                      className="text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer shrink-0"
                    >
                      ดูรายชื่อ
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <PeerEvalStatusText status={item.evalStatus} />
                    <span className="text-slate-600 tabular-nums">
                      ประเมินแล้ว {item.submittedCount}/{item.totalRequiredCount}{' '}
                      คน
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <DetailDrawer
        open={selectedEval !== null}
        onClose={() => setSelectedEval(null)}
        title={
          selectedEval
            ? MOCK_ASSIGNMENTS.find(
                (a) => a.assignmentId === selectedEval.assignmentId
              )?.title ?? ''
            : ''
        }
        subtitle={
          selectedEval
            ? MOCK_GROUPS.find((g) => g.groupId === selectedEval.groupId)?.name
            : undefined
        }
      >
        {selectedEval && (
          <div className="space-y-4 text-sm">
            <div className="text-xs text-slate-600 leading-relaxed">
              รายชื่อสมาชิกในกลุ่มที่ต้องประเมิน (ระบบตัดชื่อของคุณออกโดยอัตโนมัติ)
            </div>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 bg-white">
              {selectedEval.targets.map((target) => (
                <div
                  key={target.evaluateeUid}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      {target.evaluateeName}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      รหัส {target.evaluateeStudentId}
                    </div>
                  </div>
                  <div className="text-right tabular-nums text-xs">
                    {target.hasEvaluated ? (
                      <span className="font-medium text-emerald-700">
                        ตัวอย่างคะแนน {target.mockPreviewScorePercent}%
                      </span>
                    ) : (
                      <span className="text-amber-700">รอประเมิน</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              หมายเหตุ: ฟอร์มให้คะแนน 0–100% และการยืนยันส่งผลประเมินแบบล็อกแก้ไขจะเชื่อมต่อกับ Firestore ใน Module 5
            </p>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
