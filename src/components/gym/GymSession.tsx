import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Icon } from '@iconify/react';
import confetti from 'canvas-confetti';

import { FORMS, VERBS } from '../../lib/conjugation';
import type { FormId, FormSpec, Verb } from '../../lib/conjugation';
import { SetupPanel } from './SetupPanel';
import { QuestionCard } from './QuestionCard';
import { SummaryPanel } from './SummaryPanel';
import { DEFAULT_PREFS, promptFormFor, type Attempt, type Feedback, type GymQuestion, type Prefs } from './types';

type Screen = 'setup' | 'question' | 'summary';

const PREFS_KEY = 'dojo.gym.prefs.v2';
const HELP_DEFAULT = {
  beginner: { furi: true, romaji: true },
  normal: { furi: true, romaji: false },
  challenge: { furi: false, romaji: false },
};

function parsePrefs(stored: string): Prefs | null {
  try {
    const raw = JSON.parse(stored || 'null') as Partial<Prefs> | null;
    if (!raw) return null;
    const formIds = new Set<string>(FORMS.map((f) => f.id));
    const forms = (Array.isArray(raw.forms) ? raw.forms : []).filter((id) => formIds.has(id)) as FormId[];
    const groups = (Array.isArray(raw.groups) ? raw.groups : []).filter((g) => g === 'u' || g === 'ru' || g === 'irr');
    if (forms.length === 0 || groups.length === 0) return null;
    const length = raw.length === 50 || raw.length === 0 ? raw.length : 20;
    const help = raw.help === 'beginner' || raw.help === 'challenge' ? raw.help : 'normal';
    const level = raw.level === 'N5' ? 'N5' : 'all';
    const kinds = (Array.isArray(raw.kinds) ? raw.kinds : []).filter((k) => k === 'typing' || k === 'recognition');
    if (kinds.length === 0) return null;
    return { forms, groups, length, help, level, kinds };
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribePrefs = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};
const prefsSnapshot = () => {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(PREFS_KEY) ?? '';
  } catch {
    return '';
  }
};
const serverPrefsSnapshot = () => '';

function savePrefs(next: Prefs) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    emit();
  } catch {
    // Storage can be unavailable (private mode); preferences simply stay in memory.
  }
}

function recognitionOptions(correct: FormSpec): FormSpec[] {
  const others = FORMS.filter((f) => f.id !== correct.id);
  const picks = [correct];
  while (picks.length < 4 && others.length > 0) picks.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
  for (let i = picks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [picks[i], picks[j]] = [picks[j], picks[i]];
  }
  return picks;
}

function makeQuestion(prefs: Prefs, prev?: GymQuestion): GymQuestion | null {
  const pool: Verb[] = VERBS.filter((v) => prefs.groups.includes(v.type) && (prefs.level === 'all' || v.jlpt === 'N5'));
  const forms = FORMS.filter((f) => prefs.forms.includes(f.id));
  if (pool.length === 0 || forms.length === 0) return null;
  let verb = pool[Math.floor(Math.random() * pool.length)];
  let form = forms[Math.floor(Math.random() * forms.length)];
  for (let attempt = 0; attempt < 10; attempt++) {
    if (!prev || verb.kanji !== prev.verb.kanji || form.id !== prev.form.id) break;
    verb = pool[Math.floor(Math.random() * pool.length)];
    form = forms[Math.floor(Math.random() * forms.length)];
  }
  const kind = prefs.kinds.length === 1 ? prefs.kinds[0] : Math.random() < 0.5 ? 'recognition' : 'typing';
  return {
    verb,
    form,
    promptForm: promptFormFor(form.id),
    kind,
    options: kind === 'recognition' ? recognitionOptions(form) : [],
  };
}

function buildQueue(prefs: Prefs, count: number): GymQuestion[] {
  const out: GymQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const question = makeQuestion(prefs, out[out.length - 1]);
    if (!question) break;
    out.push(question);
  }
  return out;
}

function missedQueue(attempts: Attempt[]): GymQuestion[] {
  const seen = new Set<string>();
  const out: GymQuestion[] = [];
  for (const a of attempts) {
    if (a.correct || out.length >= 40) continue;
    const key = `${a.verb.kanji}|${a.form.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      verb: a.verb,
      form: a.form,
      promptForm: a.promptForm ?? promptFormFor(a.form.id),
      kind: a.kind,
      options: a.kind === 'recognition' ? recognitionOptions(a.form) : [],
    });
  }
  return out;
}

export default function GymSession() {
  const storedPrefs = useSyncExternalStore(subscribePrefs, prefsSnapshot, serverPrefsSnapshot);
  const prefs = useMemo(() => parsePrefs(storedPrefs) ?? DEFAULT_PREFS, [storedPrefs]);
  const [screen, setScreen] = useState<Screen>('setup');
  const [queue, setQueue] = useState<GymQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [result, setResult] = useState<Feedback | null>(null);
  const [durationMs, setDurationMs] = useState(0);

  const [review, setReview] = useState(false);
  const [showFuri, setShowFuri] = useState(HELP_DEFAULT.normal.furi);
  const [showRomaji, setShowRomaji] = useState(HELP_DEFAULT.normal.romaji);
  const startRef = useRef(0);
  const advanceRef = useRef<() => void>(() => {});

  const start = (reviewList?: GymQuestion[]) => {
    const nextQueue = reviewList ?? buildQueue(prefs, prefs.length === 0 ? 5 : prefs.length);
    if (nextQueue.length === 0) return;
    const defaults = HELP_DEFAULT[prefs.help];
    setQueue(nextQueue);
    setIndex(0);
    setAttempts([]);
    setResult(null);
    setReview(!!reviewList);
    setShowFuri(defaults.furi);
    setShowRomaji(defaults.romaji);
    startRef.current = performance.now();
    setScreen('question');
  };

  const advance = useCallback(() => {
    setResult(null);
    if (index + 1 < queue.length) {
      setIndex(index + 1);
      return;
    }
    if (!review && prefs.length === 0) {
      const extra: GymQuestion[] = [];
      for (let n = 0; n < 5; n++) {
        const previous = extra[extra.length - 1] ?? queue[index];
        const question = makeQuestion(prefs, previous);
        if (question) extra.push(question);
      }
      if (extra.length === 0) return;
      setQueue([...queue, ...extra]);
      setIndex(index + 1);
      return;
    }
    setDurationMs(performance.now() - startRef.current);
    setScreen('summary');
  }, [index, prefs, queue, review]);

  useEffect(() => {
    advanceRef.current = advance;
  });

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => advanceRef.current(), 5000);
    return () => clearTimeout(timer);
  }, [result]);

  const handleAnswer = useCallback(
    (correct: boolean, given: string, ms: number) => {
      const question = queue[index];
      if (!question) return;
      setAttempts((prev) => [
        ...prev,
        {
          verb: question.verb,
          form: question.form,
          promptForm: question.promptForm,
          kind: question.kind,
          correct,
          ms,
          given,
        },
      ]);
      if (correct) advanceRef.current();
      else setResult({ given });
    },
    [index, queue],
  );

  const backToSetup = useCallback(() => {
    setScreen('setup');
    setQueue([]);
    setAttempts([]);
    setResult(null);
    setReview(false);
  }, []);

  const finish = useCallback(() => {
    setResult(null);
    if (attempts.length === 0) {
      backToSetup();
      return;
    }
    setDurationMs(performance.now() - startRef.current);
    setScreen('summary');
  }, [attempts.length, backToSetup]);

  useEffect(() => {
    if (screen !== 'summary' || attempts.length === 0) return;
    if (attempts.filter((a) => a.correct).length / attempts.length < 0.8) return;
    confetti({
      particleCount: 120,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#8f9ae0', '#b8952f', '#4e9a6d'],
      disableForReducedMotion: true,
    });
  }, [screen, attempts]);

  useEffect(() => {
    const isField = (target: EventTarget | null) =>
      target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]') !== null;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (screen === 'question') {
          if (attempts.length > 0 && !window.confirm('Leave this session? Your progress will be lost.')) return;
          backToSetup();
        } else if (screen === 'summary') {
          backToSetup();
        }
        return;
      }
      if (e.key === 'Enter') {
        if (screen === 'setup') {
          if (isField(e.target) || e.target instanceof HTMLButtonElement) return;
          e.preventDefault();
          start();
        } else if (
          screen === 'question' &&
          result &&
          !e.defaultPrevented &&
          !isField(e.target) &&
          !(e.target instanceof HTMLButtonElement)
        ) {
          e.preventDefault();
          advanceRef.current();
        }
        return;
      }
      if (screen !== 'question' || isField(e.target)) return;
      if (e.key === 'f') setShowFuri((v) => !v);
      if (e.key === 'r') setShowRomaji((v) => !v);
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const current = queue[index];
  const total = review || prefs.length > 0 ? queue.length : 0;
  const correctCount = attempts.filter((a) => a.correct).length;
  const wrongCount = attempts.length - correctCount;
  const accuracy = attempts.length ? Math.round((correctCount / attempts.length) * 100) : null;

  return (
    <div>
      <h1 className="sr-only">Conjugation Gym</h1>

      {screen === 'setup' && <SetupPanel prefs={prefs} onChange={savePrefs} onStart={() => start()} />}

      {screen === 'question' && current && (
        <>
          <div className="flex items-center justify-between gap-4 mb-3 text-sm">
            <button
              type="button"
              onClick={finish}
              className="text-xs text-muted hover:text-fg-secondary cursor-pointer underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
            >
              Finish session
            </button>
            <div className="flex items-center gap-4 tabular-nums">
              <span aria-label={`${correctCount} correct`} className="inline-flex items-center gap-1 text-success font-semibold">
                <Icon icon="mdi:check-circle" className="w-4 h-4" />
                {correctCount}
              </span>
              <span aria-label={`${wrongCount} incorrect`} className="inline-flex items-center gap-1 text-error font-semibold">
                <Icon icon="mdi:close-circle" className="w-4 h-4" />
                {wrongCount}
              </span>
              {accuracy !== null && <span className="text-fg-secondary">{accuracy}%</span>}
            </div>
          </div>
          {attempts[attempts.length - 1]?.correct && (
            <p key={attempts.length} role="status" className="sr-only">
              Correct
            </p>
          )}
          <QuestionCard
            key={index}
            question={current}
            index={index}
            total={total}
            help={prefs.help}
            showFuri={showFuri}
            showRomaji={showRomaji}
            result={result}
            onAnswer={handleAnswer}
            onAdvance={() => advanceRef.current()}
          />
        </>
      )}

      {screen === 'summary' && (
        <SummaryPanel
          attempts={attempts}
          durationMs={durationMs}
          onReview={() => start(missedQueue(attempts))}
          onNew={backToSetup}
        />
      )}

      <footer className="mt-10 pt-4 border-t border-border text-xs text-muted flex flex-wrap gap-x-4 gap-y-2">
        {screen === 'setup' ? (
          <span>
            <kbd className="px-1.5 py-0.5 rounded bg-surface-2 border border-border font-mono">Enter</kbd> start
          </span>
        ) : (
          <>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-2 border border-border font-mono">Enter</kbd> submit / continue
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-2 border border-border font-mono">F</kbd> furigana
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-2 border border-border font-mono">R</kbd> romaji
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-2 border border-border font-mono">Esc</kbd> setup
            </span>
            {current?.kind === 'recognition' && (
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-surface-2 border border-border font-mono">1–4</kbd> choose
              </span>
            )}
          </>
        )}
      </footer>
    </div>
  );
}
