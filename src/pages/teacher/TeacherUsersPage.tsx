import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  UserCheck,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  createAllowedUser,
  fetchAllowedUsers,
  isValidEmailFormat,
  normalizeEmail,
  toggleAllowedUserActive,
} from '../../services/authService';
import { AllowedUserEntry, UserRole } from '../../types/domain';
import { formatThaiDateTimeBE } from '../../utils/dateFormat';
import { EmptyState } from '../../components/common/EmptyState';

export function TeacherUsersPage() {
  const { user, isFirebaseConfigured } = useAuth();
  const [entries, setEntries] = useState<AllowedUserEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [emailInput, setEmailInput] = useState('');
  const [roleInput, setRoleInput] = useState<UserRole>(UserRole.Student);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const [pendingToggleEmail, setPendingToggleEmail] = useState<string | null>(
    null
  );
  const [togglingEmail, setTogglingEmail] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    if (!isFirebaseConfigured || !user || user.role !== UserRole.Teacher) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const list = await fetchAllowedUsers();
      setEntries(list);
    } catch {
      setLoadError(
        'ไม่สามารถโหลดรายการ Allowlist ได้ กรุณาตรวจสอบว่าได้ตั้งค่า Firestore และ deploy firestore.rules แล้ว'
      );
    } finally {
      setLoading(false);
    }
  }, [isFirebaseConfigured, user]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  // Strict authorization guard inside component
  if (!user || user.role !== UserRole.Teacher) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
        หน้านี้จำกัดสิทธิ์เฉพาะอาจารย์ที่ได้รับอนุญาตเท่านั้น
      </div>
    );
  }

  if (!isFirebaseConfigured) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950 space-y-2">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" />
          <span>ยังไม่สามารถจัดการ Allowlist ได้ในขณะนี้</span>
        </div>
        <p className="text-amber-900 leading-relaxed">
          กรุณาตั้งค่า Firebase Web Config และยืนยัน Location ของ Firestore Database ก่อนใช้งานหน้าจัดการผู้ใช้งานจริง
        </p>
      </div>
    );
  }

  const handleAddUser = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const normalized = normalizeEmail(emailInput);
    if (!isValidEmailFormat(normalized)) {
      setFormError('กรุณากรอกอีเมลให้ถูกต้อง');
      return;
    }
    if (normalized === normalizeEmail(user.email)) {
      setFormError('ไม่สามารถแก้ไขสิทธิ์ของบัญชีตนเองได้');
      return;
    }

    setSubmitting(true);
    try {
      await createAllowedUser({
        email: normalized,
        role: roleInput,
        createdByUid: user.uid,
        actorEmail: user.email,
      });
      setEmailInput('');
      setRoleInput(UserRole.Student);
      setFormSuccess(`เพิ่มอีเมล ${normalized} เข้าสู่ Allowlist เรียบร้อยแล้ว`);
      await loadEntries();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'ไม่สามารถเพิ่มผู้ใช้งานได้ กรุณาตรวจสอบสิทธิ์ Firestore Rules'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmToggle = async (entry: AllowedUserEntry) => {
    setFormError(null);
    setFormSuccess(null);
    setTogglingEmail(entry.email);
    try {
      await toggleAllowedUserActive({
        targetEmail: entry.email,
        targetRole: entry.role,
        nextIsActive: !entry.isActive,
        actorEmail: user.email,
      });
      setPendingToggleEmail(null);
      setFormSuccess(
        !entry.isActive
          ? `เปิดใช้งานบัญชี ${entry.email} แล้ว`
          : `ปิดใช้งานบัญชี ${entry.email} แล้ว`
      );
      await loadEntries();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'ไม่สามารถอัปเดตสถานะผู้ใช้งานได้'
      );
    } finally {
      setTogglingEmail(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Allowlist Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            เพิ่มอีเมลเข้าสู่ Allowlist
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            ระบบจะแปลงอีเมลเป็นตัวพิมพ์เล็กอัตโนมัติ รองรับบัญชี Google / Gmail ทั่วไป (ไม่สามารถแก้ไขสิทธิ์ของตนเองหรือบัญชีอาจารย์อื่นได้)
          </p>
        </div>

        <form
          onSubmit={handleAddUser}
          className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-6">
            <label
              htmlFor="allowlist-email"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              อีเมล Google
            </label>
            <input
              id="allowlist-email"
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="student@gmail.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="allowlist-role"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              บทบาท (Role)
            </label>
            <select
              id="allowlist-role"
              value={roleInput}
              onChange={(e) => setRoleInput(e.target.value as UserRole)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value={UserRole.Student}>นักศึกษา (Student)</option>
              <option value={UserRole.Teacher}>อาจารย์ (Teacher)</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:bg-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserPlus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{submitting ? 'กำลังบันทึก...' : 'เพิ่มใน Allowlist'}</span>
            </button>
          </div>
        </form>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {formSuccess && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{formSuccess}</span>
          </div>
        )}
      </section>

      {/* Allowlist Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">
            รายชื่อใน Allowlist ({entries.length})
          </h2>
          <button
            type="button"
            onClick={loadEntries}
            disabled={loading}
            className="text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer disabled:text-slate-400"
          >
            รีเฟรชรายการ
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
            กำลังโหลดรายการผู้ใช้งานจาก Firestore...
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900"
          >
            {loadError}
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            title="ยังไม่มีรายการใน Allowlist"
            description="ยังไม่มีอีเมลที่ถูกเพิ่มผ่านหน้าจอนี้"
          />
        ) : (
          <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">อีเมล</th>
                    <th className="py-3 px-4">บทบาท</th>
                    <th className="py-3 px-4">สถานะ</th>
                    <th className="py-3 px-4">วันที่บันทึก (พ.ศ.)</th>
                    <th className="py-3 px-4 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {entries.map((entry) => {
                    const isSelf =
                      normalizeEmail(entry.email) === normalizeEmail(user.email);
                    const isTeacherEntry = entry.role === UserRole.Teacher;
                    const canToggle = !isSelf && !isTeacherEntry;
                    const isConfirming = pendingToggleEmail === entry.email;

                    return (
                      <tr
                        key={entry.email}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-900">
                          {entry.email}
                          {isSelf && (
                            <span className="ml-2 font-sans text-slate-500">
                              (บัญชีของคุณ)
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {isTeacherEntry ? 'อาจารย์ (Teacher)' : 'นักศึกษา (Student)'}
                        </td>
                        <td className="py-3.5 px-4">
                          {entry.isActive ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>ใช้งานได้</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                              <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>ปิดใช้งาน</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {entry.createdAtIso
                            ? formatThaiDateTimeBE(entry.createdAtIso)
                            : '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {!canToggle ? (
                            <span className="text-xs text-slate-400">
                              {isSelf ? 'ห้ามแก้ตนเอง' : 'จัดการผ่าน Console'}
                            </span>
                          ) : isConfirming ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={togglingEmail === entry.email}
                                onClick={() => handleConfirmToggle(entry)}
                                className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                              >
                                {entry.isActive ? 'ยืนยันปิดใช้งาน' : 'ยืนยันเปิดใช้งาน'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingToggleEmail(null)}
                                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingToggleEmail(entry.email)}
                              className="text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer"
                            >
                              {entry.isActive ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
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
              {entries.map((entry) => {
                const isSelf =
                  normalizeEmail(entry.email) === normalizeEmail(user.email);
                const isTeacherEntry = entry.role === UserRole.Teacher;
                const canToggle = !isSelf && !isTeacherEntry;
                const isConfirming = pendingToggleEmail === entry.email;

                return (
                  <div key={entry.email} className="p-4 space-y-2">
                    <div className="font-mono text-xs font-medium text-slate-900 break-all">
                      {entry.email}
                      {isSelf ? ' (บัญชีของคุณ)' : ''}
                    </div>
                    <div className="text-xs text-slate-600">
                      {isTeacherEntry ? 'อาจารย์ (Teacher)' : 'นักศึกษา (Student)'} ·{' '}
                      {entry.isActive ? 'ใช้งานได้' : 'ปิดใช้งาน'}
                    </div>
                    {canToggle && (
                      <div className="pt-1">
                        {isConfirming ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={togglingEmail === entry.email}
                              onClick={() => handleConfirmToggle(entry)}
                              className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                            >
                              {entry.isActive ? 'ยืนยันปิดใช้งาน' : 'ยืนยันเปิดใช้งาน'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingToggleEmail(null)}
                              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingToggleEmail(entry.email)}
                            className="text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer"
                          >
                            {entry.isActive ? 'ปิดใช้งานบัญชีนี้' : 'เปิดใช้งานบัญชีนี้'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
