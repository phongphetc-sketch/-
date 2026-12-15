import { useState, type ReactNode } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  AppRoute,
  AuthorizedUser,
  StudentRoute,
  TeacherRoute,
  UserRole,
} from '../../types/domain';

export interface NavItem {
  route: AppRoute;
  label: string;
  icon: typeof LayoutDashboard;
}

export const TEACHER_NAV_ITEMS: {
  route: TeacherRoute;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { route: 'teacher-overview', label: 'ภาพรวม', icon: LayoutDashboard },
  { route: 'teacher-courses', label: 'รายวิชา', icon: BookOpen },
  { route: 'teacher-groups', label: 'กลุ่มนักศึกษา', icon: Users },
  { route: 'teacher-assignments', label: 'งานที่มอบหมาย', icon: FileText },
  {
    route: 'teacher-grading',
    label: 'ตรวจรายงานและคะแนน',
    icon: ClipboardCheck,
  },
  { route: 'teacher-users', label: 'จัดการผู้ใช้งาน', icon: ShieldCheck },
];

export const STUDENT_NAV_ITEMS: {
  route: StudentRoute;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { route: 'student-home', label: 'หน้าหลัก', icon: Home },
  { route: 'student-assignments', label: 'งานของฉัน', icon: FileText },
  { route: 'student-group', label: 'กลุ่มของฉัน', icon: Users },
  { route: 'student-peer-eval', label: 'ประเมินเพื่อน', icon: UserCheck },
  { route: 'student-results', label: 'ผลคะแนน', icon: GraduationCap },
];

interface AppShellProps {
  user: AuthorizedUser;
  activeRoute: AppRoute;
  pageTitle: string;
  isModule1MockRoute: boolean;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => Promise<void>;
  children: ReactNode;
}

export function AppShell({
  user,
  activeRoute,
  pageTitle,
  isModule1MockRoute,
  onNavigate,
  onSignOut,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: NavItem[] =
    user.role === UserRole.Teacher ? TEACHER_NAV_ITEMS : STUDENT_NAV_ITEMS;

  const roleAreaLabel =
    user.role === UserRole.Teacher
      ? 'พื้นที่สำหรับอาจารย์'
      : 'พื้นที่สำหรับนักศึกษา';

  const roleDisplayLabel =
    user.role === UserRole.Teacher ? 'อาจารย์ (Teacher)' : 'นักศึกษา (Student)';

  const handleNavClick = (route: AppRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const renderNavLinks = () => (
    <nav aria-label={roleAreaLabel} className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeRoute === item.route;
        return (
          <button
            key={item.route}
            type="button"
            onClick={() => handleNavClick(item.route)}
            aria-current={isActive ? 'page' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left ${
              isActive
                ? 'bg-blue-50 text-blue-800'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 ${
                isActive ? 'text-blue-700' : 'text-slate-500'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="px-5 py-5 border-b border-slate-200">
          <div className="text-base font-bold tracking-tight text-slate-900 leading-snug">
            ระบบส่งรายงานและประเมินสมาชิกกลุ่ม
          </div>
          <div className="mt-1.5 text-xs text-slate-500">{roleAreaLabel}</div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavLinks()}
        </div>

        <div className="border-t border-slate-200 px-4 py-4 space-y-3">
          <div>
            <div className="text-xs font-medium text-slate-500">
              {roleDisplayLabel}
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-900 truncate">
              {user.displayName}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 truncate">
              {user.email}
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header (compact) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="เปิดเมนูนำทาง"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 truncate">
              {pageTitle}
            </div>
            <div className="text-xs text-slate-500 truncate">
              {roleAreaLabel}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          aria-label="ออกจากระบบ"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>ออก</span>
        </button>
      </header>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-slate-900/40"
          role="dialog"
          aria-modal="true"
          aria-label="เมนูนำทาง"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex h-full w-72 max-w-[85vw] flex-col bg-white border-r border-slate-200 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-4">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 leading-snug">
                  ระบบส่งรายงานและประเมินสมาชิกกลุ่ม
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {roleAreaLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="ปิดเมนูนำทาง"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4">
              {renderNavLinks()}
            </div>

            <div className="border-t border-slate-200 px-4 py-4 space-y-3">
              <div>
                <div className="text-xs text-slate-500">{roleDisplayLabel}</div>
                <div className="mt-0.5 text-sm font-semibold text-slate-900 truncate">
                  {user.displayName}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 truncate">
                  {user.email}
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {isModule1MockRoute && (
          <div className="border-b border-slate-200 bg-slate-100/80 px-4 py-2 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl text-xs text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-800">
                ยืนยันตัวตนผ่าน Firebase แล้ว ({roleDisplayLabel})
              </span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>
                ข้อมูลรายวิชา กลุ่ม และคะแนนในหน้านี้ยังเป็นข้อมูลตัวอย่างจาก Module 1 (จะเชื่อมต่อฐานข้อมูลจริงใน Module 3–6)
              </span>
            </div>
          </div>
        )}

        {/* Desktop Page Header */}
        <div className="hidden lg:block border-b border-slate-200 bg-white px-8 py-4">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-6">
            <div>
              <div className="text-xs text-slate-500">
                {roleAreaLabel} / {pageTitle}
              </div>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {pageTitle}
              </h1>
            </div>
            <div className="text-right text-xs text-slate-500">
              <div className="font-medium text-slate-800">
                {user.displayName}
              </div>
              <div>{roleDisplayLabel}</div>
            </div>
          </div>
        </div>

        {/* Page Body */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
