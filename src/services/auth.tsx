import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { caretakers, patients } from '../data/journal';
import type { Caretaker, Patient } from '../types';

/** Mock identity. A real deployment would federate to BankID / SITHS here and
 *  keep the same shape, so components never learn which is in use.
 *
 *  Two kinds of session, because the portal serves both sides of the same note:
 *    • staff   – writes notes in /for-vardpersonal
 *    • patient – reads their own journal in /e-tjanster
 *  They are separate fields rather than a union so the journalföring code can
 *  keep asking for `user` and get a caretaker or nothing. */

interface AuthState {
  user: Caretaker | null;
  patient: Patient | null;
  /** Whoever is signed in, for the header. */
  displayName: string | null;
  signIn: (caretakerId: string) => void;
  signInAsPatient: (patientId: string) => void;
  signOut: () => void;
}

const Ctx = createContext<AuthState | null>(null);

const STAFF_KEY = 'vardportal.user.v1';
const PATIENT_KEY = 'vardportal.patient.v1';

function read<T>(key: string, lookup: (id: string) => T | undefined): T | null {
  try {
    const id = localStorage.getItem(key);
    return id ? lookup(id) ?? null : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Caretaker | null>(() =>
    read(STAFF_KEY, (id) => caretakers.find((c) => c.id === id)),
  );
  const [patient, setPatient] = useState<Patient | null>(() =>
    read(PATIENT_KEY, (id) => patients.find((p) => p.id === id)),
  );

  const signIn = useCallback((caretakerId: string) => {
    const found = caretakers.find((c) => c.id === caretakerId) ?? null;
    setUser(found);
    setPatient(null);
    try {
      localStorage.removeItem(PATIENT_KEY);
      if (found) localStorage.setItem(STAFF_KEY, found.id);
    } catch { /* ignore */ }
  }, []);

  const signInAsPatient = useCallback((patientId: string) => {
    const found = patients.find((p) => p.id === patientId) ?? null;
    setPatient(found);
    setUser(null);
    try {
      localStorage.removeItem(STAFF_KEY);
      if (found) localStorage.setItem(PATIENT_KEY, found.id);
    } catch { /* ignore */ }
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    setPatient(null);
    try {
      localStorage.removeItem(STAFF_KEY);
      localStorage.removeItem(PATIENT_KEY);
    } catch { /* ignore */ }
  }, []);

  const value = useMemo(
    () => ({
      user,
      patient,
      displayName: user?.name ?? patient?.name ?? null,
      signIn,
      signInAsPatient,
      signOut,
    }),
    [user, patient, signIn, signInAsPatient, signOut],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
