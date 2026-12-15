import { AlertCircle, KeyRound, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function LoginPage() {
  const {
    status,
    authError,
    isSigningIn,
    isFirebaseConfigured,
    missingFirebaseEnvKeys,
    signInWithGoogle,
  } = useAuth();

  const isSetupPending = !isFirebaseConfigured || status === 'setup_pending';

  return (
    <div className="min-h-screen flex flex-col justify-center bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="text-xs font-medium text-blue-700">
            Security Level 2 · Team / Internal
          </div>
          <h1 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 leading-snug">
            ระบบส่งรายงานและประเมินสมาชิกกลุ่ม
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            ระบบอนุญาตเฉพาะบัญชีอีเมลที่ได้รับสิทธิ์ใน Allowlist จากอาจารย์หรือผู้ดูแลระบบเท่านั้น
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-900"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{authError}</span>
            </div>
          )}

          <div className="mt-6">
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={!isFirebaseConfigured || isSigningIn}
              className={`w-full flex items-center justify-center gap-2.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                !isFirebaseConfigured || isSigningIn
                  ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  : 'bg-slate-900 text-white hover:bg-slate-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900'
              }`}
            >
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {!isFirebaseConfigured
                  ? 'เข้าสู่ระบบด้วย Google (รอตั้งค่า Firebase)'
                  : isSigningIn
                    ? 'กำลังเปิดหน้าต่างเข้าสู่ระบบ Google...'
                    : 'เข้าสู่ระบบด้วย Google'}
              </span>
            </button>
          </div>

          <p className="mt-4 text-xs text-slate-500 leading-relaxed">
            รองรับบัญชี Google / Gmail ทั่วไปที่ได้รับการเพิ่มเข้าสู่ Allowlist แล้ว โดยระบบจะกำหนดบทบาทเป็นอาจารย์หรือนักศึกษาอัตโนมัติตามสิทธิ์ที่บันทึกไว้
          </p>
        </div>

        {isSetupPending && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-5 text-sm text-amber-950 space-y-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-semibold text-amber-950">
                  สถานะการตั้งค่า: รอเชื่อมต่อ Firebase ของโครงการ
                </h2>
                <p className="mt-1 text-xs text-amber-900 leading-relaxed">
                  ยังไม่มีค่า Firebase Web App config หรือฐานข้อมูล Firestore ยังไม่พร้อมใช้งาน (ยังไม่สร้างฐานข้อมูลจนกว่าเจ้าของโครงการจะยืนยัน Location{' '}
                  <span className="font-mono font-medium">asia-southeast1</span>)
                </p>
              </div>
            </div>

            {missingFirebaseEnvKeys.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-white/80 p-3 text-xs">
                <div className="font-medium text-slate-800">
                  ตัวแปรสภาพแวดล้อมที่ต้องกำหนด (ดูแม่แบบใน <span className="font-mono">.env.example</span>):
                </div>
                <ul className="mt-1.5 space-y-1 font-mono text-slate-700">
                  {missingFirebaseEnvKeys.map((key) => (
                    <li key={key}>{key}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="text-xs text-amber-900 leading-relaxed space-y-1">
              <div className="font-semibold">
                ขั้นตอน Bootstrap อาจารย์คนแรก (ทำผ่าน Firebase Console เท่านั้น):
              </div>
              <ol className="list-decimal pl-4 space-y-1">
                <li>
                  เปิด Google Provider ใน Firebase Authentication และเพิ่มโดเมนใช้งานใน Authorized domains
                </li>
                <li>
                  ยืนยัน Location (<span className="font-mono">asia-southeast1</span>) และสร้าง Firestore Database พร้อม deploy ไฟล์ <span className="font-mono">firestore.rules</span>
                </li>
                <li>
                  เข้าสู่ระบบด้วย Google 1 ครั้งเพื่อรับ Auth UID จาก Firebase Console &rarr; Authentication &rarr; Users
                </li>
                <li>
                  เพิ่มเอกสารแรกใน <span className="font-mono">allowedUsers/&lt;email&gt;</span> และ <span className="font-mono">users/&lt;uid&gt;</span> โดยกำหนด <span className="font-mono">role: &quot;teacher&quot;</span> และ <span className="font-mono">isActive: true</span>
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
