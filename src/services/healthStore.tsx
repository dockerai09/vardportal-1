import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  Appointment,
  AppointmentKind,
  LabPanel,
  Medication,
  MessageThread,
  Vaccination,
} from '../types';
import {
  seedAppointments,
  seedLabPanels,
  seedMedications,
  seedThreads,
  seedVaccinations,
} from '../data/health';

/* One store for the person-facing hälsotjänster, same shape as noteStore:
 * localStorage today, and every mutation passes through here so a backend
 * swap is a change to this file alone.
 *
 * The flows are deliberately modelled on what other national portals ship:
 *   • förnya recept  – NHS App repeat prescriptions (order → pending → GP approves)
 *   • boka/avboka    – NHS App appointment management
 *   • provsvar       – sundhed.dk, where results release to the patient directly
 *   • inkorg         – secure messaging as in MyChart / sundhed.dk           */

const KEY = 'vardportal.health.v1';

interface HealthState {
  medications: Medication[];
  appointments: Appointment[];
  labPanels: LabPanel[];
  threads: MessageThread[];
  vaccinations: Vaccination[];
  /** Valt apotek ("nominated pharmacy" in the NHS App), per patient. */
  pharmacyByPatient: Record<string, string>;
}

const seedState = (): HealthState => ({
  medications: seedMedications,
  appointments: seedAppointments,
  labPanels: seedLabPanels,
  threads: seedThreads,
  vaccinations: seedVaccinations,
  pharmacyByPatient: {},
});

function load(): HealthState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...seedState(), ...(JSON.parse(raw) as Partial<HealthState>) };
  } catch {
    /* corrupt or unavailable storage – fall back to seed data */
  }
  return seedState();
}

export interface NewAppointment {
  patientId: string;
  facilityName: string;
  reason: string;
  start: string;
  kind: AppointmentKind;
}

interface HealthStore extends HealthState {
  requestRenewal: (medicationId: string, patientName: string) => void;
  setPharmacy: (patientId: string, pharmacy: string) => void;
  bookAppointment: (input: NewAppointment) => Appointment;
  cancelAppointment: (id: string) => void;
  sendMessage: (threadId: string, patientName: string, text: string) => void;
  startThread: (patientId: string, patientName: string, unit: string, subject: string, text: string) => MessageThread;
  markThreadRead: (threadId: string) => void;
  resetHealth: () => void;
}

const Ctx = createContext<HealthStore | null>(null);

const now = () => new Date().toISOString();

export function HealthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HealthState>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* quota or private mode – state stays in memory for this session */
    }
  }, [state]);

  /** Ordering a renewal also drops a receipt in the inbox, so the patient can
   *  see that something happened – the NHS App does the same. */
  const requestRenewal = useCallback((medicationId: string, patientName: string) => {
    setState((prev) => {
      const med = prev.medications.find((m) => m.id === medicationId);
      if (!med || med.status === 'renewal-requested') return prev;
      const thread: MessageThread = {
        id: `t-${Date.now()}`,
        patientId: med.patientId,
        subject: `Receptförnyelse: ${med.name} ${med.strength}`,
        unit: med.prescriber,
        readByPatient: true,
        messages: [
          {
            id: `tm-${Date.now()}`,
            at: now(),
            from: 'patient',
            author: patientName,
            text: `Begäran om förnyelse av recept för ${med.name} ${med.strength} (${med.dosage}) har skickats till ${med.prescriber}.`,
          },
        ],
      };
      return {
        ...prev,
        medications: prev.medications.map((m) =>
          m.id === medicationId ? { ...m, status: 'renewal-requested' as const } : m,
        ),
        threads: [thread, ...prev.threads],
      };
    });
  }, []);

  const setPharmacy = useCallback((patientId: string, pharmacy: string) => {
    setState((prev) => ({
      ...prev,
      pharmacyByPatient: { ...prev.pharmacyByPatient, [patientId]: pharmacy },
    }));
  }, []);

  const bookAppointment = useCallback((input: NewAppointment) => {
    const appt: Appointment = {
      id: `a-${Date.now()}`,
      patientId: input.patientId,
      facilityName: input.facilityName,
      caregiver: 'Tilldelas av mottagningen',
      reason: input.reason,
      start: input.start,
      durationMin: 30,
      kind: input.kind,
      status: 'booked',
    };
    setState((prev) => ({ ...prev, appointments: [appt, ...prev.appointments] }));
    return appt;
  }, []);

  /** Cancelled slots stay in the list as a record instead of vanishing –
   *  the NHS keeps them visible to discourage silent no-shows. */
  const cancelAppointment = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === id ? { ...a, status: 'cancelled' as const } : a,
      ),
    }));
  }, []);

  const sendMessage = useCallback((threadId: string, patientName: string, text: string) => {
    setState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: [
                ...t.messages,
                { id: `tm-${Date.now()}`, at: now(), from: 'patient' as const, author: patientName, text },
              ],
            }
          : t,
      ),
    }));
  }, []);

  const startThread = useCallback(
    (patientId: string, patientName: string, unit: string, subject: string, text: string) => {
      const thread: MessageThread = {
        id: `t-${Date.now()}`,
        patientId,
        subject,
        unit,
        readByPatient: true,
        messages: [{ id: `tm-${Date.now()}`, at: now(), from: 'patient', author: patientName, text }],
      };
      setState((prev) => ({ ...prev, threads: [thread, ...prev.threads] }));
      return thread;
    },
    [],
  );

  const markThreadRead = useCallback((threadId: string) => {
    setState((prev) =>
      prev.threads.some((t) => t.id === threadId && !t.readByPatient)
        ? {
            ...prev,
            threads: prev.threads.map((t) => (t.id === threadId ? { ...t, readByPatient: true } : t)),
          }
        : prev,
    );
  }, []);

  const resetHealth = useCallback(() => setState(seedState()), []);

  const value = useMemo<HealthStore>(
    () => ({
      ...state,
      requestRenewal,
      setPharmacy,
      bookAppointment,
      cancelAppointment,
      sendMessage,
      startThread,
      markThreadRead,
      resetHealth,
    }),
    [state, requestRenewal, setPharmacy, bookAppointment, cancelAppointment, sendMessage, startThread, markThreadRead, resetHealth],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useHealth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useHealth must be used inside <HealthProvider>');
  return ctx;
}
