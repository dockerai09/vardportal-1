import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  AuditEntry,
  CodeSuggestion,
  JournalNote,
  JournalSection,
  NoteStatus,
  TemplateId,
  Utterance,
} from '../types';
import { caretakers, patients, seedNotes } from '../data/journal';

/* Persistence is localStorage today. Every mutation goes through this store,
 * so replacing it with API calls is a change to this file alone. */

const KEY = 'vardportal.notes.v2';

function load(): JournalNote[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as JournalNote[];
  } catch {
    /* corrupt or unavailable storage – fall back to seed data */
  }
  return seedNotes;
}

interface NoteStore {
  notes: JournalNote[];
  createNote: (input: NewNote) => JournalNote;
  updateSections: (id: string, sections: JournalSection[]) => void;
  updateCodes: (id: string, codes: CodeSuggestion[]) => void;
  setStatus: (id: string, status: NoteStatus, actor: string) => void;
  removeNote: (id: string) => void;
  reset: () => void;
}

export interface NewNote {
  patientId: string;
  caretakerId: string;
  templateId: TemplateId;
  source: string;
  sections: JournalSection[];
  codes: CodeSuggestion[];
  /** Present when the note was captured live during a patient conversation. */
  utterances?: Utterance[];
}

const Ctx = createContext<NoteStore | null>(null);

const now = () => new Date().toISOString();

export function NoteProvider({ children }: { children: ReactNode }) {
  const [notes, setNotes] = useState<JournalNote[]>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(notes));
    } catch {
      /* quota or private mode – state stays in memory for this session */
    }
  }, [notes]);

  const audit = (note: JournalNote, entry: AuditEntry): JournalNote => ({ ...note, audit: [...note.audit, entry] });

  const createNote = useCallback((input: NewNote) => {
    const caretaker = caretakers.find((c) => c.id === input.caretakerId);
    const note: JournalNote = {
      id: `n-${Date.now()}`,
      patientId: input.patientId,
      caretakerId: input.caretakerId,
      templateId: input.templateId,
      createdAt: now(),
      signedAt: null,
      status: 'draft',
      source: input.source,
      ...(input.utterances?.length ? { utterances: input.utterances } : {}),
      sections: input.sections,
      codes: input.codes,
      audit: [
        {
          at: now(),
          actor: caretaker?.name ?? 'Okänd',
          action: input.utterances?.length
            ? `Utkast skapat från inspelat samtal (${input.utterances.length} repliker)`
            : 'Utkast skapat från diktering',
        },
      ],
    };
    setNotes((prev) => [note, ...prev]);
    return note;
  }, []);

  const updateSections = useCallback((id: string, sections: JournalSection[]) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, sections } : n)));
  }, []);

  const updateCodes = useCallback((id: string, codes: CodeSuggestion[]) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, codes } : n)));
  }, []);

  const setStatus = useCallback((id: string, status: NoteStatus, actor: string) => {
    const label: Record<NoteStatus, string> = {
      draft: 'Återöppnad som utkast',
      review: 'Skickad för granskning',
      signed: 'Signerade anteckningen',
    };
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id
          ? audit({ ...n, status, signedAt: status === 'signed' ? now() : null }, { at: now(), actor, action: label[status] })
          : n,
      ),
    );
  }, []);

  const removeNote = useCallback((id: string) => setNotes((prev) => prev.filter((n) => n.id !== id)), []);
  const reset = useCallback(() => setNotes(seedNotes), []);

  const value = useMemo<NoteStore>(
    () => ({ notes, createNote, updateSections, updateCodes, setStatus, removeNote, reset }),
    [notes, createNote, updateSections, updateCodes, setStatus, removeNote, reset],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useNotes() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useNotes must be used inside <NoteProvider>');
  return ctx;
}

export const patientById = (id: string) => patients.find((p) => p.id === id);
export const caretakerById = (id: string) => caretakers.find((c) => c.id === id);
