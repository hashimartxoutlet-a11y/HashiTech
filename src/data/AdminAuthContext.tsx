import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

const BOOTSTRAPPED_ADMIN_EMAIL = 'hashimartxoutlet@gmail.com';

export interface AdminUser {
  uid: string;
  name: string;
  email: string;
}

interface AdminAuthContextValue {
  adminUser: AdminUser | null;
  firebaseUser: User | null;
  authLoading: boolean;
  isAuthorizedAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  refreshAdminStatus: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

async function resolveAdminAuthorization(user: User | null): Promise<AdminUser | null> {
  if (!user) return null;

  const email = (user.email ?? '').trim().toLowerCase();
  const displayName = user.displayName?.trim() || user.email || 'HashiTech Admin';

  // Permanent admin bypass for hashimartxoutlet@gmail.com
  if (email === BOOTSTRAPPED_ADMIN_EMAIL) {
    try {
      const adminDocRef = doc(db, 'admins', user.uid);
      await setDoc(
        adminDocRef,
        {
          uid: user.uid,
          email,
          name: displayName,
          role: 'admin',
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch {
      // Ignore Firestore write errors so permanent admin access is never blocked
    }

    return {
      uid: user.uid,
      name: displayName,
      email,
    };
  }

  try {
    const adminDocRef = doc(db, 'admins', user.uid);
    const adminSnap = await getDoc(adminDocRef);

    if (adminSnap.exists()) {
      const data = adminSnap.data() as { name?: string; email?: string; role?: string };
      if (data.role === 'admin') {
        return {
          uid: user.uid,
          name: data.name || displayName,
          email: data.email || email,
        };
      }
    }
  } catch (err) {
    console.warn('Unable to verify admin authorization in Firestore:', err);
  }

  return null;
}

    if (email === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified) {
      await setDoc(adminDocRef, {
        uid: user.uid,
        email,
        name: displayName,
        role: 'admin',
        createdAt: new Date().toISOString(),
      });
      return {
        uid: user.uid,
        name: displayName,
        email,
      };
    }
  } catch (err) {
    console.warn('Unable to verify admin authorization in Firestore:', err);
  }

  return null;
}

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  const evaluateUser = useCallback(async (user: User | null) => {
    setFirebaseUser(user);
    if (!user) {
      setAdminUser(null);
      setAuthLoading(false);
      return;
    }
    const authorized = await resolveAdminAuthorization(user);
    setAdminUser(authorized);
    setAuthLoading(false);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      void evaluateUser(user);
    });
    return () => unsubscribe();
  }, [evaluateUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const authorized = await resolveAdminAuthorization(cred.user);
    setFirebaseUser(cred.user);
    setAdminUser(authorized);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setFirebaseUser(null);
    setAdminUser(null);
  }, []);

  const sendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('Sign in first to send a verification email.');
    }
    await sendEmailVerification(auth.currentUser);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const refreshAdminStatus = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await evaluateUser(auth.currentUser);
  }, [evaluateUser]);

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        firebaseUser,
        authLoading,
        isAuthorizedAdmin: Boolean(adminUser),
        signIn,
        signOut,
        sendVerificationEmail,
        sendPasswordReset,
        refreshAdminStatus,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}
