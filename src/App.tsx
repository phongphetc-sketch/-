import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import {
  AppRoute,
  StudentRoute,
  TeacherRoute,
  UserRole,
} from './types/domain';
import {
  AppShell,
  STUDENT_NAV_ITEMS,
  TEACHER_NAV_ITEMS,
} from './components/layout/AppShell';
import { AuthLoadingScreen } from './pages/auth/AuthLoadingScreen';
import { LoginPage } from './pages/auth/LoginPage';
import { AccessDeniedPage } from './pages/auth/AccessDeniedPage';
import { TeacherDashboardPage } from './pages/teacher/TeacherDashboardPage';
import { TeacherCoursesPage } from './pages/teacher/TeacherCoursesPage';
import { TeacherGroupsPage } from './pages/teacher/TeacherGroupsPage';
import { TeacherAssignmentsPage } from './pages/teacher/TeacherAssignmentsPage';
import { TeacherGradingPage } from './pages/teacher/TeacherGradingPage';
import { TeacherUsersPage } from './pages/teacher/TeacherUsersPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { StudentAssignmentsPage } from './pages/student/StudentAssignmentsPage';
import { StudentGroupPage } from './pages/student/StudentGroupPage';
import { StudentPeerEvalPage } from './pages/student/StudentPeerEvalPage';
import { StudentResultsPage } from './pages/student/StudentResultsPage';

const TEACHER_ROUTES: TeacherRoute[] = [
  'teacher-overview',
  'teacher-courses',
  'teacher-groups',
  'teacher-assignments',
  'teacher-grading',
  'teacher-users',
];

const STUDENT_ROUTES: StudentRoute[] = [
  'student-home',
  'student-assignments',
  'student-group',
  'student-peer-eval',
  'student-results',
];

function parseHash(): string {
  return window.location.hash.replace(/^#\/?/, '');
}

function isTeacherRoute(route: string): route is TeacherRoute {
  return TEACHER_ROUTES.includes(route as TeacherRoute);
}

function isStudentRoute(route: string): route is StudentRoute {
  return STUDENT_ROUTES.includes(route as StudentRoute);
}

function AuthenticatedApp() {
  const { status, user, signOutUser } = useAuth();
  const [rawHash, setRawHash] = useState<string>(() => parseHash());
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setRawHash(parseHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Auth loading gate — prevents any flash of protected content
  if (status === 'loading') {
    return <AuthLoadingScreen />;
  }

  // Signed-out or unconfigured — block all protected routes and show Login only
  if (
    status === 'signed_out' ||
    status === 'unconfigured' ||
    status === 'setup_pending'
  ) {
    return <LoginPage />;
  }

  // Access denied (not allowlisted, inactive, or unverified)
  if (status === 'access_denied' || !user) {
    return <AccessDeniedPage />;
  }

  const navigateTo = (nextRoute: AppRoute) => {
    setRawHash(nextRoute);
    if (window.location.hash !== `#/${nextRoute}`) {
      window.location.hash = `#/${nextRoute}`;
    }
  };

  const defaultRouteForRole: AppRoute =
    user.role === UserRole.Teacher ? 'teacher-overview' : 'student-home';

  // Enforce role boundary at router level
  const isAttemptingTeacherRoute = isTeacherRoute(rawHash);
  const isAttemptingStudentRoute = isStudentRoute(rawHash);

  if (user.role === UserRole.Student && isAttemptingTeacherRoute) {
    return (
      <AppShell
        user={user}
        activeRoute="student-home"
        pageTitle="ไม่มีสิทธิ์เข้าถึง"
        isModule1MockRoute={false}
        onNavigate={navigateTo}
        onSignOut={signOutUser}
      >
        <div className="rounded-xl border border-red-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            คุณไม่มีสิทธิ์เข้าถึงหน้าสำหรับอาจารย์
          </h2>
          <p className="text-sm text-slate-600">
            บัญชีนักศึกษาไม่สามารถเข้าถึงเมนูจัดการรายวิชาหรือจัดการผู้ใช้งานของอาจารย์ได้
          </p>
          <button
            type="button"
            onClick={() => navigateTo('student-home')}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            กลับไปยังหน้าหลักนักศึกษา
          </button>
        </div>
      </AppShell>
    );
  }

  let activeRoute: AppRoute = defaultRouteForRole;
  if (user.role === UserRole.Teacher && isAttemptingTeacherRoute) {
    activeRoute = rawHash;
  } else if (user.role === UserRole.Student && isAttemptingStudentRoute) {
    activeRoute = rawHash;
  }

  const currentNavItem = [...TEACHER_NAV_ITEMS, ...STUDENT_NAV_ITEMS].find(
    (item) => item.route === activeRoute
  );
  const pageTitle = currentNavItem?.label ?? 'ภาพรวม';

  const liveRoutes: AppRoute[] = [
    'teacher-users',
    'teacher-courses',
    'teacher-groups',
    'student-group',
  ];
  const isModule1MockRoute = !liveRoutes.includes(activeRoute);

  const renderPage = () => {
    if (user.role === UserRole.Teacher) {
      switch (activeRoute) {
        case 'teacher-overview':
          return <TeacherDashboardPage onNavigate={navigateTo} />;
        case 'teacher-courses':
          return (
            <TeacherCoursesPage
              selectedCourseId={selectedCourseId}
              onSelectCourse={setSelectedCourseId}
              onNavigate={navigateTo}
            />
          );
        case 'teacher-groups':
          return (
            <TeacherGroupsPage
              selectedCourseId={selectedCourseId}
              onSelectCourse={setSelectedCourseId}
              onNavigate={navigateTo}
            />
          );
        case 'teacher-assignments':
          return <TeacherAssignmentsPage />;
        case 'teacher-grading':
          return <TeacherGradingPage />;
        case 'teacher-users':
          return <TeacherUsersPage />;
        default:
          return <TeacherDashboardPage onNavigate={navigateTo} />;
      }
    }

    switch (activeRoute) {
      case 'student-home':
        return <StudentDashboardPage onNavigate={navigateTo} />;
      case 'student-assignments':
        return <StudentAssignmentsPage />;
      case 'student-group':
        return <StudentGroupPage />;
      case 'student-peer-eval':
        return <StudentPeerEvalPage />;
      case 'student-results':
        return <StudentResultsPage />;
      default:
        return <StudentDashboardPage onNavigate={navigateTo} />;
    }
  };

  return (
    <AppShell
      user={user}
      activeRoute={activeRoute}
      pageTitle={pageTitle}
      isModule1MockRoute={isModule1MockRoute}
      onNavigate={navigateTo}
      onSignOut={signOutUser}
    >
      {renderPage()}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
