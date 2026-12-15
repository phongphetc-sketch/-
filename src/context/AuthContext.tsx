import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
  missingFirebaseEnvKeys,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  AuthStatus,
  AuthorizedUser,
  DenialReason,
} from '../types/domain';
import { verifyAndSyncAuthorizedUser } from '../services/authService';

interface AuthContextValue {
  status: AuthStatus;
  user: AuthorizedUser | null;
  denialReason: DenialReason | null;
  authError: string | null;
  isSigningIn: boolean;
  isFirebaseConfigured: boolean;
  missingFirebaseEnvKeys: string[];
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearDenialToLogin: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'คุณได้ปิดหน้าต่างเข้าสู่ระบบ Google ก่อนดำเนินการเสร็จสิ้น';
    case 'auth/popup-blocked':
      return 'เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาตป๊อปอัปแล้วลองใหม่อีกครั้ง';
    case 'auth/unauthorized-domain':
      return 'โดเมนนี้ยังไม่ได้เพิ่มใน Authorized domains ของ Firebase Authentication';
    case 'auth/network-request-failed':
      return 'ไม่สามารถเชื่อมต่อเครือข่ายได้ กรุณาตรวจสอบอินเทอร์เน็ต';
    default:
      return 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่อีกครั้ง';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(
    isFirebaseConfigured ? 'loading' : 'unconfigured'
  );
  const [user, setUser] = useState<AuthorizedUser | null>(null);
  const [denialReason, setDenialReason] = useState<DenialReason | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setStatus('unconfigured');
      setUser(null);
      return;
    }

    let cancelled = false;
    testFirestoreConnection();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (cancelled) return;

      if (!firebaseUser) {
        setUser(null);
        setStatus((prev) =>
          prev === 'access_denied' || prev === 'setup_pending'
            ? prev
            : 'signed_out'
        );
        return;
      }

      setStatus('loading');
      setAuthError(null);

      try {
        const result = await verifyAndSyncAuthorizedUser(firebaseUser);
        if (cancelled) return;

        if (result.ok) {
          setDenialReason(null);
          setUser(result.user);
          setStatus('authenticated');
        } else {
          setUser(null);
          setDenialReason(result.reason);
          if (result.databaseUnavailable) {
            setAuthError(
              result.detail ??
                'ยังไม่สามารถติดต่อฐานข้อมูล Firestore ได้ กรุณาตรวจสอบว่าได้สร้างฐานข้อมูลและตั้งค่า Rules แล้ว'
            );
            setStatus('setup_pending');
          } else {
            setStatus('access_denied');
          }
          // Fail closed: sign out unauthorized session immediately
          if (auth) {
            await signOut(auth);
          }
        }
      } catch (error) {
        if (cancelled) return;
        setUser(null);
        setDenialReason('permission_error');
        setAuthError(
          error instanceof Error
            ? 'เกิดข้อผิดพลาดระหว่างตรวจสอบสิทธิ์กับฐานข้อมูล'
            : 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ'
        );
        setStatus('access_denied');
        if (auth) {
          await signOut(auth);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setAuthError('ยังไม่ได้ตั้งค่า Firebase Web Config');
      return;
    }
    setAuthError(null);
    setDenialReason(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setUser(null);
    setDenialReason(null);
    setAuthError(null);
    if (auth) {
      await signOut(auth);
    }
    setStatus(isFirebaseConfigured ? 'signed_out' : 'unconfigured');
    window.location.hash = '#/login';
  }, []);

  const clearDenialToLogin = useCallback(() => {
    setDenialReason(null);
    setAuthError(null);
    setStatus(isFirebaseConfigured ? 'signed_out' : 'unconfigured');
    window.location.hash = '#/login';
  }, []);

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        denialReason,
        authError,
        isSigningIn,
        isFirebaseConfigured,
        missingFirebaseEnvKeys,
        signInWithGoogle,
        signOutUser,
        clearDenialToLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
