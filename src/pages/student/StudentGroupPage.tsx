import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchStudentCoursesAndGroups,
  StudentCourseGroupView,
} from '../../services/courseGroupService';
import { EmptyState } from '../../components/common/EmptyState';

export function StudentGroupPage() {
  const { user, isFirebaseConfigured } = useAuth();
  const [items, setItems] = useState<StudentCourseGroupView[]>([]);
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMyGroups = useCallback(async () => {
    if (!user || !isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchStudentCoursesAndGroups({
        uid: user.uid,
        email: user.email,
      });
      setItems(list);
    } catch {
      setError(
        'ไม่สามารถโหลดข้อมูลรายวิชาและกลุ่มของคุณได้ กรุณาตรวจสอบการเชื่อมต่อหรือสิทธิ์การเข้าถึง'
      );
    } finally {
      setLoading(false);
    }
  }, [user, isFirebaseConfigured]);

  useEffect(() => {
    loadMyGroups();
  }, [loadMyGroups]);

  const filteredItems = items.filter((item) =>
    courseFilter === 'all' ? true : item.course.courseId === courseFilter
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="student-group-course"
            className="text-sm font-medium text-slate-700"
          >
            เลือกรายวิชา:
          </label>
          <select
            id="student-group-course"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">ทุกรายวิชา ({items.length} วิชา)</option>
            {items.map((item) => (
              <option
                key={item.course.courseId}
                value={item.course.courseId}
              >
                {item.course.courseCode} — {item.course.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={loadMyGroups}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer disabled:text-slate-400"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>รีเฟรชข้อมูล</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
          กำลังโหลดข้อมูลกลุ่มของคุณ...
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title="ยังไม่มีข้อมูลรายวิชาหรือกลุ่มของคุณ"
          description="คุณยังไม่ได้ถูกเพิ่มเข้าสู่รายวิชาหรือยังไม่ได้รับการจัดกลุ่มจากอาจารย์ประจำวิชา"
          actionLabel={courseFilter !== 'all' ? 'แสดงทุกรายวิชา' : undefined}
          onAction={
            courseFilter !== 'all' ? () => setCourseFilter('all') : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          {filteredItems.map((item) => (
            <section
              key={item.course.courseId}
              className="border border-slate-200 rounded-xl bg-white overflow-hidden"
            >
              <div className="border-b border-slate-200 px-5 py-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {item.course.courseCode} · {item.course.name} · ภาค{' '}
                    {item.course.term}/{item.course.academicYear}
                  </div>
                  <h2 className="mt-0.5 text-base font-semibold text-slate-900">
                    {item.group ? item.group.name : 'ยังไม่ได้จัดกลุ่ม'}
                  </h2>
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {item.group
                    ? `สมาชิก ${item.groupMembers.length} คน`
                    : `เลขที่ ${item.myEnrollment.studentNumber} · รหัส ${item.myEnrollment.studentId}`}
                </div>
              </div>

              {!item.group ? (
                <div className="px-5 py-6 text-sm text-slate-600">
                  อาจารย์ประจำวิชายังไม่ได้จัดคุณเข้ากลุ่มในรายวิชานี้ กรุณารออาจารย์ดำเนินการจัดกลุ่ม
                </div>
              ) : (
                <>
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                          <th className="py-2.5 px-5">เลขที่</th>
                          <th className="py-2.5 px-5">รหัสนักศึกษา</th>
                          <th className="py-2.5 px-5">ชื่อ-สกุล</th>
                          <th className="py-2.5 px-5 text-right">
                            บทบาทในกลุ่ม
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-sm">
                        {item.groupMembers.map((member) => (
                          <tr key={member.memberKey}>
                            <td className="py-3 px-5 text-slate-600 tabular-nums">
                              {member.studentNumber || '-'}
                            </td>
                            <td className="py-3 px-5 font-mono text-xs text-slate-700 tabular-nums">
                              {member.studentId}
                            </td>
                            <td className="py-3 px-5 font-medium text-slate-900">
                              {member.fullName}
                              {member.isMe && (
                                <span className="ml-2 text-xs font-normal text-slate-500">
                                  (คุณ)
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-5 text-right text-xs">
                              {member.isLeader ? (
                                <span className="font-semibold text-blue-700">
                                  ตัวแทนส่งรายงาน
                                </span>
                              ) : (
                                <span className="text-slate-500">
                                  สมาชิกกลุ่ม
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y divide-slate-200 sm:hidden">
                    {item.groupMembers.map((member) => (
                      <div key={member.memberKey} className="p-4 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-slate-900">
                            {member.fullName}
                            {member.isMe ? ' (คุณ)' : ''}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              member.isLeader
                                ? 'text-blue-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {member.isLeader ? 'ตัวแทนส่งรายงาน' : 'สมาชิก'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          เลขที่ {member.studentNumber || '-'} · รหัส{' '}
                          {member.studentId}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
