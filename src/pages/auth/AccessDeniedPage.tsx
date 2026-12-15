import { LockKeyhole, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DenialReason } from '../../types/domain';

function getDenialMessage(reason: DenialReason | null): {
  title: string;
  description: string;
} {
  switch (reason) {
    case 'inactive':
      return {
        title: 'บัญชีนี้ถูกปิดการใช้งานชั่วคราว',
        description:
          'บัญชี Google ของคุณถูกตั้งสถานะไม่ใช้งาน (Inactive) ในระบบ จึงไม่สามารถเข้าถึงข้อมูลได้ในขณะนี้',
      };
    case 'unverified_email':
      return {
        title: 'อีเมลยังไม่ได้รับการยืนยัน',
        description:
          'บัญชีที่ใช้เข้าสู่ระบบต้องมีอีเมลที่ผ่านการยืนยันจาก Google แล้วเท่านั้น',
      };
    case 'permission_error':
      return {
        title: 'ไม่สามารถยืนยันสิทธิ์กับระบบได้',
        description:
          'เกิดข้อผิดพลาดขณะตรวจสอบรายการ Allowlist หรือสิทธิ์เข้าถึงฐานข้อมูล กรุณาลองใหม่หรือติดต่อผู้ดูแลระบบ',
      };
    case 'invalid_record':
      return {
        title: 'ข้อมูลสิทธิ์ของบัญชีไม่สมบูรณ์',
        description:
          'ข้อมูลใน Allowlist ไม่ถูกต้องตามรูปแบบที่กำหนด กรุณาติดต่อผู้ดูแลระบบเพื่อตรวจสอบ',
      };
    case 'not_allowlisted':
    default:
      return {
        title: 'ไม่มีสิทธิ์เข้าใช้งานระบบ',
        description:
          'อีเมลนี้ยังไม่อยู่ในรายการผู้ได้รับอนุญาต (Allowlist) ของระบบส่งรายงานและประเมินสมาชิกกลุ่ม',
      };
  }
}

export function AccessDeniedPage() {
  const { denialReason, authError, clearDenialToLogin, signOutUser } =
    useAuth();
  const content = getDenialMessage(denialReason);

  return (
    <div className="min-h-screen flex flex-col justify-center bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-red-50 text-red-700 border border-red-200">
          <LockKeyhole className="h-5 w-5" aria-hidden="true" />
        </div>

        <div>
          <h1 className="text-lg font-bold text-slate-900">{content.title}</h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {content.description}
          </p>
          {authError && (
            <p className="mt-2 text-xs text-red-700 leading-relaxed">
              {authError}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 leading-relaxed">
          <div className="font-semibold text-slate-800">
            ช่องทางติดต่อผู้ดูแลระบบ
          </div>
          <p className="mt-1">
            หากคุณเป็นนักศึกษาหรืออาจารย์ผู้สอนในรายวิชา กรุณาแจ้งอีเมล Google ที่ใช้เข้าสู่ระบบให้อาจารย์ประจำวิชาหรือผู้ดูแลโครงการเพิ่มเข้าสู่ Allowlist
          </p>
          <p className="mt-1.5 text-slate-500">
            สำหรับเจ้าของระบบที่เพิ่งเข้าสู่ระบบครั้งแรก: โปรดคัดลอก Auth UID จาก Firebase Console &rarr; Authentication &rarr; Users เพื่อสร้างเอกสาร Teacher คนแรกใน Firestore
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={async () => {
              await signOutUser();
              clearDenialToLogin();
            }}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>ออกจากระบบและกลับหน้าเข้าสู่ระบบ</span>
          </button>
        </div>
      </div>
    </div>
  );
}
