import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  createCourse,
  enrollSingleStudent,
  fetchCourseEnrollments,
  fetchCourseGroups,
  fetchTeacherCourses,
  parseBulkEnrollmentText,
  removeEnrollmentCleanly,
  updateCourse,
} from '../../services/courseGroupService';
import {
  CourseRecord,
  EnrollmentRecord,
  GroupRecord,
  TeacherRoute,
} from '../../types/domain';
import { formatThaiDateTimeBE } from '../../utils/dateFormat';
import { EmptyState } from '../../components/common/EmptyState';

interface TeacherCoursesPageProps {
  selectedCourseId: string | null;
  onSelectCourse: (courseId: string | null) => void;
  onNavigate: (route: TeacherRoute) => void;
}

export function TeacherCoursesPage({
  selectedCourseId,
  onSelectCourse,
  onNavigate,
}: TeacherCoursesPageProps) {
  const { user, isFirebaseConfigured } = useAuth();

  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [courseError, setCourseError] = useState<string | null>(null);
  const [courseSuccess, setCourseSuccess] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Course Create / Edit form
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseCodeInput, setCourseCodeInput] = useState('');
  const [courseNameInput, setCourseNameInput] = useState('');
  const [termInput, setTermInput] = useState('2');
  const [academicYearInput, setAcademicYearInput] = useState('2569');
  const [savingCourse, setSavingCourse] = useState(false);

  // Enrollments for selected course
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [courseGroups, setCourseGroups] = useState<GroupRecord[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [enrollTab, setEnrollTab] = useState<'single' | 'bulk'>('single');
  const [autoAllowlist, setAutoAllowlist] = useState(true);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [enrollSuccess, setEnrollSuccess] = useState<string | null>(null);

  // Single student form
  const [studentNumberInput, setStudentNumberInput] = useState('1');
  const [studentIdInput, setStudentIdInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [submittingStudent, setSubmittingStudent] = useState(false);

  // Bulk paste import
  const [bulkText, setBulkText] = useState('');
  const [bulkErrors, setBulkErrors] = useState<string[]>([]);
  const [submittingBulk, setSubmittingBulk] = useState(false);

  // Delete confirmation
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadCourses = useCallback(async () => {
    if (!user || !isFirebaseConfigured) {
      setLoadingCourses(false);
      return;
    }
    setLoadingCourses(true);
    setCourseError(null);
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
      setCourseError(
        'ไม่สามารถโหลดข้อมูลรายวิชาได้ กรุณาตรวจสอบการเชื่อมต่อและ Firestore Rules'
      );
    } finally {
      setLoadingCourses(false);
    }
  }, [user, isFirebaseConfigured, selectedCourseId, onSelectCourse]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const loadSelectedCourseDetails = useCallback(async () => {
    if (!selectedCourseId || !isFirebaseConfigured) {
      setEnrollments([]);
      setCourseGroups([]);
      return;
    }
    setLoadingEnrollments(true);
    setEnrollError(null);
    try {
      const [enrList, grpList] = await Promise.all([
        fetchCourseEnrollments(selectedCourseId),
        fetchCourseGroups(selectedCourseId),
      ]);
      setEnrollments(enrList);
      setCourseGroups(grpList);
      const nextNum =
        enrList.length > 0
          ? Math.max(...enrList.map((e) => e.studentNumber)) + 1
          : 1;
      setStudentNumberInput(String(nextNum));
    } catch {
      setEnrollError('ไม่สามารถโหลดรายชื่อนักศึกษาในรายวิชานี้ได้');
    } finally {
      setLoadingEnrollments(false);
    }
  }, [selectedCourseId, isFirebaseConfigured]);

  useEffect(() => {
    loadSelectedCourseDetails();
  }, [loadSelectedCourseDetails]);

  const activeCourse =
    courses.find((c) => c.courseId === selectedCourseId) ?? null;

  const filteredCourses = courses.filter((course) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      course.courseCode.toLowerCase().includes(q) ||
      course.name.toLowerCase().includes(q)
    );
  });

  const openCreateCourseForm = () => {
    setEditingCourseId(null);
    setCourseCodeInput('');
    setCourseNameInput('');
    setTermInput('2');
    setAcademicYearInput('2569');
    setCourseError(null);
    setCourseSuccess(null);
    setShowCourseForm(true);
  };

  const openEditCourseForm = (course: CourseRecord) => {
    setEditingCourseId(course.courseId);
    setCourseCodeInput(course.courseCode);
    setCourseNameInput(course.name);
    setTermInput(course.term);
    setAcademicYearInput(course.academicYear);
    setCourseError(null);
    setCourseSuccess(null);
    setShowCourseForm(true);
  };

  const handleSaveCourse = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setCourseError(null);
    setCourseSuccess(null);
    setSavingCourse(true);
    try {
      if (editingCourseId) {
        await updateCourse({
          courseId: editingCourseId,
          courseCode: courseCodeInput,
          name: courseNameInput,
          term: termInput,
          academicYear: academicYearInput,
        });
        setCourseSuccess('บันทึกการแก้ไขรายวิชาเรียบร้อยแล้ว');
      } else {
        const created = await createCourse({
          courseCode: courseCodeInput,
          name: courseNameInput,
          term: termInput,
          academicYear: academicYearInput,
          teacherUid: user.uid,
        });
        onSelectCourse(created.courseId);
        setCourseSuccess(
          `สร้างรายวิชา ${created.courseCode} เรียบร้อยแล้ว`
        );
      }
      setShowCourseForm(false);
      setEditingCourseId(null);
      await loadCourses();
    } catch (error) {
      setCourseError(
        error instanceof Error ? error.message : 'ไม่สามารถบันทึกรายวิชาได้'
      );
    } finally {
      setSavingCourse(false);
    }
  };

  const handleAddSingleStudent = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || !activeCourse) return;
    setEnrollError(null);
    setEnrollSuccess(null);
    setSubmittingStudent(true);
    try {
      const res = await enrollSingleStudent({
        courseId: activeCourse.courseId,
        studentNumber: Number(studentNumberInput),
        studentId: studentIdInput,
        fullName: fullNameInput,
        email: emailInput,
        existingEnrollments: enrollments,
        teacherUid: user.uid,
        teacherEmail: user.email,
        autoAllowlist,
      });

      setStudentIdInput('');
      setFullNameInput('');
      setEmailInput('');

      const notes: string[] = ['เพิ่มนักศึกษาลงในรายวิชาเรียบร้อยแล้ว'];
      if (res.uidLinked) {
        notes.push('ผูก UID อัตโนมัติแล้ว');
      } else {
        notes.push('รอผูก UID เมื่อนักศึกษาเข้าสู่ระบบครั้งแรก');
      }
      if (res.allowlistAdded) {
        notes.push('เพิ่มเข้าสู่ Allowlist แล้ว');
      }
      if (res.allowlistInactiveWarning) {
        notes.push('คำเตือน: อีเมลนี้ถูกปิดใช้งานอยู่ใน Allowlist');
      }
      setEnrollSuccess(notes.join(' · '));
      await loadSelectedCourseDetails();
    } catch (error) {
      setEnrollError(
        error instanceof Error ? error.message : 'ไม่สามารถเพิ่มนักศึกษาได้'
      );
    } finally {
      setSubmittingStudent(false);
    }
  };

  const handleBulkImport = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || !activeCourse) return;
    setEnrollError(null);
    setEnrollSuccess(null);
    setBulkErrors([]);

    const parsed = parseBulkEnrollmentText(bulkText, enrollments);
    if (parsed.errors.length > 0) {
      setBulkErrors(parsed.errors);
      if (parsed.validRows.length === 0) {
        return;
      }
    }
    if (parsed.validRows.length === 0) {
      setEnrollError('กรุณาวางข้อมูลนักศึกษาอย่างน้อย 1 บรรทัด');
      return;
    }

    setSubmittingBulk(true);
    let addedCount = 0;
    let allowlistAddedCount = 0;
    const runtimeErrors: string[] = [...parsed.errors];
    const currentList = [...enrollments];

    try {
      for (const row of parsed.validRows) {
        try {
          const res = await enrollSingleStudent({
            courseId: activeCourse.courseId,
            studentNumber: row.studentNumber,
            studentId: row.studentId,
            fullName: row.fullName,
            email: row.email,
            existingEnrollments: currentList,
            teacherUid: user.uid,
            teacherEmail: user.email,
            autoAllowlist,
          });
          addedCount += 1;
          if (res.allowlistAdded) allowlistAddedCount += 1;
          currentList.push({
            enrollmentId: `${activeCourse.courseId}__${row.email}`,
            courseId: activeCourse.courseId,
            studentUid: null,
            studentId: row.studentId,
            studentNumber: row.studentNumber,
            fullName: row.fullName,
            email: row.email,
          });
        } catch (err) {
          runtimeErrors.push(
            `บรรทัดที่ ${row.lineNumber}: ${
              err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ'
            }`
          );
        }
      }

      setBulkErrors(runtimeErrors);
      if (addedCount > 0) {
        setEnrollSuccess(
          `นำเข้านักศึกษาสำเร็จ ${addedCount} คน (เพิ่ม Allowlist ใหม่ ${allowlistAddedCount} อีเมล)`
        );
        if (runtimeErrors.length === 0) {
          setBulkText('');
        }
        await loadSelectedCourseDetails();
      }
    } finally {
      setSubmittingBulk(false);
    }
  };

  const handleConfirmRemoveEnrollment = async (enrollment: EnrollmentRecord) => {
    setEnrollError(null);
    setEnrollSuccess(null);
    setRemovingId(enrollment.enrollmentId);
    try {
      await removeEnrollmentCleanly({ enrollment, courseGroups });
      setConfirmRemoveId(null);
      setEnrollSuccess(`ลบ ${enrollment.fullName} ออกจากรายวิชาแล้ว`);
      await loadSelectedCourseDetails();
    } catch (error) {
      setEnrollError(
        error instanceof Error ? error.message : 'ไม่สามารถลบรายชื่อได้'
      );
    } finally {
      setRemovingId(null);
    }
  };

  const findStudentGroupName = (enrollment: EnrollmentRecord): string | null => {
    const pendingKey = `pending:${enrollment.email.toLowerCase()}`;
    const grp = courseGroups.find(
      (g) =>
        g.memberUids.includes(pendingKey) ||
        (enrollment.studentUid !== null &&
          g.memberUids.includes(enrollment.studentUid))
    );
    return grp?.name ?? null;
  };

  return (
    <div className="space-y-8">
      {/* Courses Header & Toolbar */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหารหัสวิชา หรือชื่อรายวิชา"
              aria-label="ค้นหารายวิชา"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={openCreateCourseForm}
            className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>สร้างรายวิชาใหม่</span>
          </button>
        </div>

        {courseError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{courseError}</span>
          </div>
        )}

        {courseSuccess && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{courseSuccess}</span>
          </div>
        )}

        {/* Create / Edit Course Inline Panel */}
        {showCourseForm && (
          <form
            onSubmit={handleSaveCourse}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editingCourseId ? 'แก้ไขข้อมูลรายวิชา' : 'สร้างรายวิชาใหม่'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCourseForm(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                ยกเลิก
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label
                  htmlFor="course-code"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  รหัสวิชา
                </label>
                <input
                  id="course-code"
                  type="text"
                  required
                  value={courseCodeInput}
                  onChange={(e) => setCourseCodeInput(e.target.value)}
                  placeholder="CS3102"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="course-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  ชื่อรายวิชา
                </label>
                <input
                  id="course-name"
                  type="text"
                  required
                  value={courseNameInput}
                  onChange={(e) => setCourseNameInput(e.target.value)}
                  placeholder="วิศวกรรมซอฟต์แวร์"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="course-term"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  ภาคการศึกษา
                </label>
                <input
                  id="course-term"
                  type="text"
                  required
                  value={termInput}
                  onChange={(e) => setTermInput(e.target.value)}
                  placeholder="2"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="course-year"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  ปีการศึกษา (พ.ศ.)
                </label>
                <input
                  id="course-year"
                  type="text"
                  required
                  value={academicYearInput}
                  onChange={(e) => setAcademicYearInput(e.target.value)}
                  placeholder="2569"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCourseForm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={savingCourse}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:bg-slate-300 cursor-pointer"
              >
                {savingCourse && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>{editingCourseId ? 'บันทึกการแก้ไข' : 'บันทึกรายวิชา'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Courses Table */}
        {loadingCourses ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
            กำลังโหลดรายวิชาจาก Firestore...
          </div>
        ) : filteredCourses.length === 0 ? (
          <EmptyState
            title="ยังไม่มีรายวิชา"
            description={
              courses.length === 0
                ? 'เริ่มต้นด้วยการสร้างรายวิชาแรกของคุณ เพื่อเพิ่มรายชื่อนักศึกษาและจัดกลุ่ม'
                : 'ไม่พบรายวิชาที่ตรงกับคำค้นหา'
            }
            actionLabel={courses.length === 0 ? 'สร้างรายวิชาใหม่' : 'ล้างคำค้นหา'}
            onAction={() => {
              if (courses.length === 0) {
                openCreateCourseForm();
              } else {
                setSearchQuery('');
              }
            }}
          />
        ) : (
          <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">รหัสวิชา</th>
                    <th className="py-3 px-4">ชื่อรายวิชา</th>
                    <th className="py-3 px-4">ภาค/ปีการศึกษา (พ.ศ.)</th>
                    <th className="py-3 px-4">อัปเดตล่าสุด</th>
                    <th className="py-3 px-4 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredCourses.map((course) => {
                    const isSelected = course.courseId === selectedCourseId;
                    return (
                      <tr
                        key={course.courseId}
                        className={`transition-colors ${
                          isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-medium text-slate-800 tabular-nums whitespace-nowrap">
                          {course.courseCode}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-900">
                          {course.name}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                          {course.term}/{course.academicYear}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {course.updatedAtIso
                            ? formatThaiDateTimeBE(course.updatedAtIso)
                            : '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course.courseId)}
                            className={`text-xs font-medium cursor-pointer ${
                              isSelected
                                ? 'text-blue-800 underline'
                                : 'text-blue-700 hover:text-blue-900'
                            }`}
                          >
                            {isSelected ? 'กำลังจัดการนักศึกษา' : 'จัดการนักศึกษา'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectCourse(course.courseId);
                              onNavigate('teacher-groups');
                            }}
                            className="text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                          >
                            จัดกลุ่ม
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditCourseForm(course)}
                            aria-label={`แก้ไขรายวิชา ${course.courseCode}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>แก้ไข</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-200 md:hidden">
              {filteredCourses.map((course) => {
                const isSelected = course.courseId === selectedCourseId;
                return (
                  <div
                    key={course.courseId}
                    className={`p-4 space-y-2.5 ${
                      isSelected ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs text-slate-500 tabular-nums">
                          {course.courseCode} · ภาค {course.term}/{course.academicYear}
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-slate-900">
                          {course.name}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditCourseForm(course)}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer shrink-0"
                      >
                        แก้ไข
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course.courseId)}
                        className="font-medium text-blue-700 hover:text-blue-900 cursor-pointer"
                      >
                        {isSelected ? 'กำลังจัดการนักศึกษา' : 'จัดการนักศึกษา'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCourse(course.courseId);
                          onNavigate('teacher-groups');
                        }}
                        className="font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                      >
                        ไปยังหน้าจัดกลุ่ม
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Selected Course: Student Enrollments */}
      {activeCourse && (
        <section className="space-y-5 border-t border-slate-200 pt-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-medium text-blue-700">
                รายชื่อนักศึกษาในรายวิชา (Enrollment)
              </div>
              <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                {activeCourse.courseCode} — {activeCourse.name}
              </h2>
              <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                ภาค {activeCourse.term}/{activeCourse.academicYear} · ลงทะเบียนแล้ว{' '}
                {enrollments.length} คน · จัดกลุ่มแล้ว {courseGroups.length} กลุ่ม
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('teacher-groups')}
              className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>จัดการกลุ่มวิชานี้</span>
            </button>
          </div>

          {/* Add / Bulk Import Panel */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start"
                role="group"
                aria-label="รูปแบบการเพิ่มนักศึกษา"
              >
                <button
                  type="button"
                  onClick={() => {
                    setEnrollTab('single');
                    setEnrollError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    enrollTab === 'single'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>เพิ่มรายคน</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEnrollTab('bulk');
                    setEnrollError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    enrollTab === 'bulk'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>นำเข้าหลายคน (CSV / วางข้อความ)</span>
                </button>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoAllowlist}
                  onChange={(e) => setAutoAllowlist(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>
                  เพิ่มอีเมลเข้าสู่ Allowlist (สิทธิ์ student) อัตโนมัติหากยังไม่มี
                </span>
              </label>
            </div>

            {enrollTab === 'single' ? (
              <form
                onSubmit={handleAddSingleStudent}
                className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-2">
                  <label
                    htmlFor="enr-number"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    เลขที่
                  </label>
                  <input
                    id="enr-number"
                    type="number"
                    min={1}
                    max={9999}
                    required
                    value={studentNumberInput}
                    onChange={(e) => setStudentNumberInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="enr-student-id"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    รหัสนักศึกษา
                  </label>
                  <input
                    id="enr-student-id"
                    type="text"
                    required
                    value={studentIdInput}
                    onChange={(e) => setStudentIdInput(e.target.value)}
                    placeholder="66010001"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="enr-fullname"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    ชื่อ-สกุล
                  </label>
                  <input
                    id="enr-fullname"
                    type="text"
                    required
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    placeholder="นายสมชาย ใจดี"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="enr-email"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    อีเมล Google
                  </label>
                  <input
                    id="enr-email"
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="somchai@gmail.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-1">
                  <button
                    type="submit"
                    disabled={submittingStudent}
                    className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:bg-slate-300 cursor-pointer whitespace-nowrap"
                  >
                    {submittingStudent ? '...' : 'เพิ่ม'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleBulkImport} className="space-y-3">
                <div>
                  <label
                    htmlFor="enr-bulk-text"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    วางข้อมูลรายบรรทัด รูปแบบ:{' '}
                    <span className="font-mono text-slate-600">
                      เลขที่, รหัสนักศึกษา, ชื่อ-สกุล, อีเมล
                    </span>
                  </label>
                  <textarea
                    id="enr-bulk-text"
                    rows={4}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={
                      '1, 66010001, นายสมชาย ใจดี, somchai@gmail.com\n2, 66010002, นางสาวสมหญิง รักเรียน, somying@gmail.com'
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    ระบบจะตรวจรหัสนักศึกษาและอีเมลซ้ำในรายวิชาให้อัตโนมัติ
                  </span>
                  <button
                    type="submit"
                    disabled={submittingBulk}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:bg-slate-300 cursor-pointer whitespace-nowrap"
                  >
                    {submittingBulk && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {submittingBulk ? 'กำลังนำเข้า...' : 'นำเข้ารายชื่อ'}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {enrollError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{enrollError}</span>
              </div>
            )}

            {bulkErrors.length > 0 && (
              <div
                role="alert"
                className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 space-y-1"
              >
                <div className="font-semibold">
                  พบรายการที่ไม่สามารถนำเข้าได้:
                </div>
                <ul className="list-disc pl-4 space-y-0.5">
                  {bulkErrors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {enrollSuccess && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{enrollSuccess}</span>
              </div>
            )}
          </div>

          {/* Enrollments List */}
          {loadingEnrollments ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
              กำลังโหลดรายชื่อนักศึกษา...
            </div>
          ) : enrollments.length === 0 ? (
            <EmptyState
              title="ยังไม่มีรายชื่อนักศึกษา"
              description="เพิ่มรายชื่อนักศึกษาทีละคนหรือนำเข้าแบบหลายบรรทัดด้านบน เพื่อเตรียมจัดกลุ่มในรายวิชานี้"
            />
          ) : (
            <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">เลขที่</th>
                      <th className="py-3 px-4">รหัสนักศึกษา</th>
                      <th className="py-3 px-4">ชื่อ-สกุล</th>
                      <th className="py-3 px-4">อีเมล</th>
                      <th className="py-3 px-4">สถานะบัญชี / กลุ่ม</th>
                      <th className="py-3 px-4 text-right">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {enrollments.map((enr) => {
                      const groupName = findStudentGroupName(enr);
                      const isConfirming = confirmRemoveId === enr.enrollmentId;
                      return (
                        <tr
                          key={enr.enrollmentId}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3 px-4 text-slate-600 tabular-nums">
                            {enr.studentNumber}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-800 tabular-nums">
                            {enr.studentId}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {enr.fullName}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-600">
                            {enr.email}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <div className="text-slate-700">
                              {enr.studentUid
                                ? 'ผูก UID แล้ว'
                                : 'รอเข้าสู่ระบบครั้งแรก'}
                            </div>
                            {groupName && (
                              <div className="text-blue-700 mt-0.5">
                                {groupName}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {isConfirming ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={removingId === enr.enrollmentId}
                                  onClick={() =>
                                    handleConfirmRemoveEnrollment(enr)
                                  }
                                  className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                                >
                                  {groupName
                                    ? 'ยืนยันลบ (นำออกจากกลุ่มด้วย)'
                                    : 'ยืนยันลบ'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveId(null)}
                                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  ยกเลิก
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmRemoveId(enr.enrollmentId)
                                }
                                aria-label={`ลบ ${enr.fullName}`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-900 cursor-pointer"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>ลบ</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-200 md:hidden">
                {enrollments.map((enr) => {
                  const groupName = findStudentGroupName(enr);
                  const isConfirming = confirmRemoveId === enr.enrollmentId;
                  return (
                    <div key={enr.enrollmentId} className="p-4 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-semibold text-slate-900">
                          {enr.studentNumber}. {enr.fullName}
                        </div>
                        {!isConfirming && (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(enr.enrollmentId)}
                            className="text-xs font-medium text-red-700 cursor-pointer"
                          >
                            ลบ
                          </button>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 font-mono tabular-nums">
                        {enr.studentId} · {enr.email}
                      </div>
                      <div className="text-xs text-slate-500">
                        {enr.studentUid
                          ? 'ผูก UID แล้ว'
                          : 'รอเข้าสู่ระบบครั้งแรก'}
                        {groupName ? ` · ${groupName}` : ''}
                      </div>
                      {isConfirming && (
                        <div className="pt-1 flex items-center gap-2">
                          <button
                            type="button"
                            disabled={removingId === enr.enrollmentId}
                            onClick={() => handleConfirmRemoveEnrollment(enr)}
                            className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                          >
                            {groupName
                              ? 'ยืนยันลบ (นำออกจากกลุ่มด้วย)'
                              : 'ยืนยันลบ'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(null)}
                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
