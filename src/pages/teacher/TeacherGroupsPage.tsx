import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  createGroup,
  deleteGroup,
  fetchCourseEnrollments,
  fetchCourseGroups,
  fetchTeacherCourses,
  getEnrollmentMemberKey,
  toPendingMemberToken,
  updateGroup,
} from '../../services/courseGroupService';
import {
  CourseRecord,
  EnrollmentRecord,
  GroupRecord,
  TeacherRoute,
} from '../../types/domain';
import { EmptyState } from '../../components/common/EmptyState';

interface TeacherGroupsPageProps {
  selectedCourseId: string | null;
  onSelectCourse: (courseId: string | null) => void;
  onNavigate: (route: TeacherRoute) => void;
}

export function TeacherGroupsPage({
  selectedCourseId,
  onSelectCourse,
  onNavigate,
}: TeacherGroupsPageProps) {
  const { user, isFirebaseConfigured } = useAuth();

  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [groups, setGroups] = useState<GroupRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Create / Edit Group Form
  const [showForm, setShowForm] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupNameInput, setGroupNameInput] = useState('');
  const [selectedMemberKeys, setSelectedMemberKeys] = useState<string[]>([]);
  const [leaderKeyInput, setLeaderKeyInput] = useState<string>('');
  const [savingGroup, setSavingGroup] = useState(false);

  // Delete confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadCourses = useCallback(async () => {
    if (!user || !isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchTeacherCourses(user.uid);
      setCourses(list);
      if (list.length > 0 && !selectedCourseId) {
        onSelectCourse(list[0].courseId);
      } else if (
        selectedCourseId &&
        !list.some((c) => c.courseId === selectedCourseId)
      ) {
        onSelectCourse(list[0]?.courseId ?? null);
      }
    } catch {
      setError('ไม่สามารถโหลดข้อมูลรายวิชาได้');
    } finally {
      setLoading(false);
    }
  }, [user, isFirebaseConfigured, selectedCourseId, onSelectCourse]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const loadCourseGroupsAndEnrollments = useCallback(async () => {
    if (!selectedCourseId || !isFirebaseConfigured) {
      setEnrollments([]);
      setGroups([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [enrList, grpList] = await Promise.all([
        fetchCourseEnrollments(selectedCourseId),
        fetchCourseGroups(selectedCourseId),
      ]);
      setEnrollments(enrList);
      setGroups(grpList);
    } catch {
      setError('ไม่สามารถโหลดข้อมูลกลุ่มและรายชื่อนักศึกษาได้');
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId, isFirebaseConfigured]);

  useEffect(() => {
    loadCourseGroupsAndEnrollments();
  }, [loadCourseGroupsAndEnrollments]);

  // Map memberKey (and pending token / studentUid) -> EnrollmentRecord
  const enrollmentByKey = new Map<string, EnrollmentRecord>();
  for (const enr of enrollments) {
    enrollmentByKey.set(getEnrollmentMemberKey(enr), enr);
    enrollmentByKey.set(toPendingMemberToken(enr.email), enr);
    if (enr.studentUid) {
      enrollmentByKey.set(enr.studentUid, enr);
    }
  }

  // Find which group an enrollment currently belongs to (excluding editingGroupId when editing)
  const getOtherGroupForEnrollment = (
    enr: EnrollmentRecord,
    excludeGroupId: string | null
  ): GroupRecord | null => {
    const pendingToken = toPendingMemberToken(enr.email);
    return (
      groups.find(
        (g) =>
          g.groupId !== excludeGroupId &&
          (g.memberUids.includes(pendingToken) ||
            (enr.studentUid !== null && g.memberUids.includes(enr.studentUid)))
      ) ?? null
    );
  };

  const openCreateForm = () => {
    setEditingGroupId(null);
    setGroupNameInput(`กลุ่ม ${groups.length + 1}`);
    setSelectedMemberKeys([]);
    setLeaderKeyInput('');
    setError(null);
    setSuccess(null);
    setShowForm(true);
  };

  const openEditForm = (group: GroupRecord) => {
    setEditingGroupId(group.groupId);
    setGroupNameInput(group.name);
    setSelectedMemberKeys([...group.memberUids]);
    setLeaderKeyInput(group.leaderUid);
    setError(null);
    setSuccess(null);
    setShowForm(true);
  };

  const toggleMemberKey = (key: string) => {
    setSelectedMemberKeys((prev) => {
      const exists = prev.includes(key);
      const next = exists ? prev.filter((k) => k !== key) : [...prev, key];
      if (!next.includes(leaderKeyInput)) {
        setLeaderKeyInput(next[0] ?? '');
      }
      return next;
    });
  };

  const handleSaveGroup = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || !selectedCourseId) return;
    setError(null);
    setSuccess(null);
    setSavingGroup(true);
    try {
      if (editingGroupId) {
        await updateGroup({
          groupId: editingGroupId,
          courseId: selectedCourseId,
          name: groupNameInput,
          memberKeys: selectedMemberKeys,
          leaderKey: leaderKeyInput,
          existingGroups: groups,
        });
        setSuccess(`แก้ไขกลุ่ม "${groupNameInput.trim()}" เรียบร้อยแล้ว`);
      } else {
        await createGroup({
          courseId: selectedCourseId,
          name: groupNameInput,
          memberKeys: selectedMemberKeys,
          leaderKey: leaderKeyInput,
          teacherUid: user.uid,
          existingGroups: groups,
        });
        setSuccess(`สร้างกลุ่ม "${groupNameInput.trim()}" เรียบร้อยแล้ว`);
      }
      setShowForm(false);
      setEditingGroupId(null);
      await loadCourseGroupsAndEnrollments();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลกลุ่มได้'
      );
    } finally {
      setSavingGroup(false);
    }
  };

  const handleDeleteGroup = async (group: GroupRecord) => {
    setError(null);
    setSuccess(null);
    setDeletingId(group.groupId);
    try {
      await deleteGroup(group.groupId);
      setConfirmDeleteId(null);
      setSuccess(`ลบกลุ่ม "${group.name}" เรียบร้อยแล้ว`);
      await loadCourseGroupsAndEnrollments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถลบกลุ่มได้');
    } finally {
      setDeletingId(null);
    }
  };

  if (!loading && courses.length === 0) {
    return (
      <EmptyState
        title="ยังไม่มีรายวิชาสำหรับจัดกลุ่ม"
        description="กรุณาสร้างรายวิชาและเพิ่มรายชื่อนักศึกษาในหน้า 'รายวิชา' ก่อนเริ่มจัดกลุ่มนักศึกษา"
        actionLabel="ไปยังหน้ารายวิชา"
        onAction={() => onNavigate('teacher-courses')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Course Selection & Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="teacher-group-course-select"
            className="text-sm font-medium text-slate-700"
          >
            เลือกรายวิชา:
          </label>
          <select
            id="teacher-group-course-select"
            value={selectedCourseId ?? ''}
            onChange={(e) => {
              onSelectCourse(e.target.value || null);
              setShowForm(false);
              setSuccess(null);
              setError(null);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none max-w-full"
          >
            {courses.map((course) => (
              <option key={course.courseId} value={course.courseId}>
                {course.courseCode} — {course.name} ({course.term}/
                {course.academicYear})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={!selectedCourseId || enrollments.length === 0}
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>สร้างกลุ่มใหม่</span>
        </button>
      </div>

      {selectedCourseId && (
        <div className="text-xs text-slate-500 tabular-nums">
          นักศึกษาในรายวิชา {enrollments.length} คน · จัดแล้ว {groups.length}{' '}
          กลุ่ม (1 คนอยู่ได้เพียง 1 กลุ่มต่อรายวิชา)
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Create / Edit Group Form */}
      {showForm && (
        <form
          onSubmit={handleSaveGroup}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-5"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">
              {editingGroupId ? 'แก้ไขกลุ่มและตัวแทนกลุ่ม' : 'สร้างกลุ่มใหม่'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              ยกเลิก
            </button>
          </div>

          <div>
            <label
              htmlFor="group-name-input"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              ชื่อกลุ่ม
            </label>
            <input
              id="group-name-input"
              type="text"
              required
              value={groupNameInput}
              onChange={(e) => setGroupNameInput(e.target.value)}
              placeholder="กลุ่ม 1"
              className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-700">
              เลือกสมาชิกในกลุ่มและกำหนดตัวแทนส่งรายงาน (เลือกได้ 1 คน)
            </div>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 max-h-80 overflow-y-auto">
              {enrollments.map((enr) => {
                const existingMemberKey =
                  groups
                    .find((g) => g.groupId === editingGroupId)
                    ?.memberUids.find(
                      (k) =>
                        k === enr.studentUid ||
                        k === toPendingMemberToken(enr.email)
                    ) ?? getEnrollmentMemberKey(enr);

                const otherGroup = getOtherGroupForEnrollment(
                  enr,
                  editingGroupId
                );
                const isDisabled = otherGroup !== null;
                const isChecked = selectedMemberKeys.includes(existingMemberKey);
                const isLeader = leaderKeyInput === existingMemberKey;

                return (
                  <div
                    key={enr.enrollmentId}
                    className={`px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-sm ${
                      isDisabled ? 'bg-slate-50 text-slate-400' : 'bg-white'
                    }`}
                  >
                    <label
                      className={`flex items-start gap-3 min-w-0 ${
                        isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={isDisabled}
                        checked={isChecked}
                        onChange={() => toggleMemberKey(existingMemberKey)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700"
                      />
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900">
                          {enr.studentNumber}. {enr.fullName}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {enr.studentId} · {enr.email}
                          {!enr.studentUid && ' · ยังไม่เคยเข้าสู่ระบบ'}
                        </div>
                        {otherGroup && (
                          <div className="text-xs text-amber-700 mt-0.5">
                            สังกัดอยู่ใน &quot;{otherGroup.name}&quot; แล้ว
                          </div>
                        )}
                      </div>
                    </label>

                    {isChecked && (
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-blue-800 cursor-pointer shrink-0 pl-7 sm:pl-0">
                        <input
                          type="radio"
                          name="group-leader-radio"
                          checked={isLeader}
                          onChange={() => setLeaderKeyInput(existingMemberKey)}
                          className="h-4 w-4 border-slate-300 text-blue-700"
                        />
                        <span>ตัวแทนส่งรายงาน</span>
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={savingGroup}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:bg-slate-300 cursor-pointer"
            >
              {savingGroup && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>{editingGroupId ? 'บันทึกการแก้ไข' : 'บันทึกกลุ่ม'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Content Area */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
          กำลังโหลดข้อมูลกลุ่มนักศึกษา...
        </div>
      ) : enrollments.length === 0 ? (
        <EmptyState
          title="ยังไม่มีรายชื่อนักศึกษาในรายวิชานี้"
          description="กรุณาเพิ่มรายชื่อนักศึกษาในหน้ารายวิชาก่อน จึงจะสามารถจัดกลุ่มและกำหนดตัวแทนส่งรายงานได้"
          actionLabel="ไปเพิ่มรายชื่อนักศึกษา"
          onAction={() => onNavigate('teacher-courses')}
        />
      ) : groups.length === 0 ? (
        <EmptyState
          title="ยังไม่ได้จัดกลุ่ม"
          description="รายวิชานี้มีรายชื่อนักศึกษาแล้ว กด 'สร้างกลุ่มใหม่' เพื่อจัดกลุ่มและกำหนดตัวแทนส่งรายงาน"
          actionLabel="สร้างกลุ่มใหม่"
          onAction={openCreateForm}
        />
      ) : (
        <div className="space-y-4">
          {groups.map((group) => {
            const leaderEnrollment = enrollmentByKey.get(group.leaderUid);
            const isConfirmingDelete = confirmDeleteId === group.groupId;

            return (
              <section
                key={group.groupId}
                className="border border-slate-200 rounded-xl bg-white overflow-hidden"
              >
                <div className="border-b border-slate-200 px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {group.name}
                    </h2>
                    <div className="mt-0.5 text-xs text-slate-600 tabular-nums">
                      สมาชิก {group.memberUids.length} คน · ตัวแทนส่งรายงาน:{' '}
                      <span className="font-medium text-blue-800">
                        {leaderEnrollment?.fullName ?? group.leaderUid}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          disabled={deletingId === group.groupId}
                          onClick={() => handleDeleteGroup(group)}
                          className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                        >
                          ยืนยันลบกลุ่ม
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 cursor-pointer"
                        >
                          ยกเลิก
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditForm(group)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>แก้ไขสมาชิก/ตัวแทน</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(group.groupId)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-900 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>ลบกลุ่ม</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-slate-200">
                  {group.memberUids.map((memberKey) => {
                    const enr = enrollmentByKey.get(memberKey);
                    const isLeader = group.leaderUid === memberKey;
                    return (
                      <div
                        key={memberKey}
                        className="px-5 py-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-sm"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900">
                            {enr
                              ? `${enr.studentNumber}. ${enr.fullName}`
                              : memberKey}
                          </div>
                          {enr && (
                            <div className="text-xs text-slate-500 font-mono tabular-nums">
                              {enr.studentId} · {enr.email}
                              {!enr.studentUid &&
                                ' · รอผูก UID เมื่อเข้าสู่ระบบครั้งแรก'}
                            </div>
                          )}
                        </div>
                        <div className="text-xs font-medium shrink-0">
                          {isLeader ? (
                            <span className="text-blue-700">
                              ตัวแทนส่งรายงาน
                            </span>
                          ) : (
                            <span className="text-slate-500">สมาชิก</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
