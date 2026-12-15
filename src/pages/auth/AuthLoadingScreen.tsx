import { Loader2 } from 'lucide-react';

export function AuthLoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white px-6 py-8 text-center">
        <Loader2
          className="mx-auto h-7 w-7 animate-spin text-blue-700"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-base font-semibold text-slate-900">
          กำลังตรวจสอบสิทธิ์การเข้าใช้งาน
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          กรุณารอสักครู่ ระบบกำลังตรวจสอบบัญชีและ Allowlist
        </p>
      </div>
    </div>
  );
}
