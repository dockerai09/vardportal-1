import { useCallback, useEffect, useRef, useState } from 'react';

/* Wraps the browser SpeechRecognition API for Swedish dictation.
 * Unsupported browsers get `supported: false` and the UI falls back to typing —
 * dictation is an accelerator here, never the only way in.
 *
 * Two modes:
 *   • one-shot   – the caretaker dictates a summary after the visit
 *   • autoRestart – ambient capture that has to survive a whole conversation.
 *     Chrome ends the session after a few seconds of silence, and a pause
 *     between two people talking is exactly that, so the session is restarted
 *     until the user actually stops it. */

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
}

function getEngine(): (new () => SpeechRecognitionLike) | null {
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface Options {
  /** Keep listening across the engine's own silence timeouts. */
  autoRestart?: boolean;
}

export function useDictation(onFinal: (text: string) => void, options: Options = {}) {
  const { autoRestart = false } = options;

  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);

  const ref = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef(onFinal);
  /** What the user asked for, as opposed to what the engine is doing. */
  const wanted = useRef(false);
  /** Lets a finished session start the next one without the callback
   *  having to close over itself. */
  const respawn = useRef<() => void>(() => {});

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  const supported = getEngine() !== null;

  const spawn = useCallback(() => {
    const Engine = getEngine();
    if (!Engine) {
      setError('Webbläsaren stöder inte diktering. Skriv texten i stället.');
      return;
    }

    const rec = new Engine();
    rec.lang = 'sv-SE';
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (e: any) => {
      let final = '';
      let partial = '';
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const chunk = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += chunk;
        else partial += chunk;
      }
      setInterim(partial);
      if (final.trim()) onFinalRef.current(final.trim());
    };

    rec.onerror = (e: any) => {
      // Silence is not a failure during a conversation — let onend restart.
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      setError(
        e.error === 'not-allowed'
          ? 'Mikrofonen blockerades. Tillåt mikrofon i webbläsaren.'
          : 'Dikteringen avbröts. Försök igen eller skriv texten.',
      );
      wanted.current = false;
      setListening(false);
    };

    rec.onend = () => {
      setInterim('');
      if (autoRestart && wanted.current) {
        // A new instance is more reliable than restarting a finished one.
        respawn.current();
        return;
      }
      setListening(false);
    };

    ref.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      /* start() throws if a session is already running – it will end and respawn */
    }
  }, [autoRestart]);

  useEffect(() => {
    respawn.current = spawn;
  }, [spawn]);

  const start = useCallback(() => {
    setError(null);
    wanted.current = true;
    spawn();
  }, [spawn]);

  const stop = useCallback(() => {
    wanted.current = false;
    ref.current?.stop();
    ref.current = null;
    setListening(false);
    setInterim('');
  }, []);

  useEffect(
    () => () => {
      wanted.current = false;
      ref.current?.abort();
    },
    [],
  );

  return { supported, listening, interim, error, start, stop };
}
