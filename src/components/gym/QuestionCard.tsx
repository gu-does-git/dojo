import { useCallback, useEffect, useRef, useState } from 'react';
import { bind, toHiragana, toRomaji, unbind } from 'wanakana';
import { conjugate } from '../../lib/conjugation';
import type { FormSpec } from '../../lib/conjugation';
import { FuriganaText } from '../FuriganaText';
import { formLabel, GROUP_LABEL, GROUP_TONE, type Feedback, type GymQuestion, type HelpLevel } from './types';

interface Props {
  question: GymQuestion;
  index: number;
  total: number;
  help: HelpLevel;
  showFuri: boolean;
  showRomaji: boolean;
  result: Feedback | null;
  onAnswer: (correct: boolean, given: string, ms: number) => void;
  onAdvance: () => void;
}

function Diff({ given, expected }: { given: string; expected: string }) {
  const g = toHiragana(given.trim());
  let i = 0;
  while (i < g.length && g[i] === expected[i]) i++;
  return (
    <span className="font-display text-lg">
      {g.slice(0, i)}
      <mark className="bg-error-bg text-error rounded-sm px-0.5 underline decoration-error decoration-2 underline-offset-4">
        {g.slice(i) || '·'}
      </mark>
    </span>
  );
}

export function QuestionCard({ question, index, total, help, showFuri, showRomaji, result, onAnswer, onAdvance }: Props) {
  const { verb, form, kind, options } = question;
  const answer = conjugate(verb, form.id);
  const prompt = conjugate(verb, question.promptForm);
  const [value, setValue] = useState('');
  const [left, setLeft] = useState(5);
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const started = useRef(0);

  useEffect(() => {
    started.current = performance.now();
    const el = inputRef.current;
    if (el) {
      bind(el);
      el.focus();
      return () => unbind(el);
    }
    cardRef.current?.focus();
  }, []);

  const submit = useCallback(() => {
    if (result) return;
    const raw = (inputRef.current?.value ?? '').trim();
    if (!raw) return;
    // wanakana turns づ/ぢ romaji into ず/じ, so normalize both sides before comparing.
    const normalized = toHiragana(raw).replaceAll('づ', 'ず').replaceAll('ぢ', 'じ');
    const expected = answer.kana.replaceAll('づ', 'ず').replaceAll('ぢ', 'じ');
    const correct = normalized === expected;
    onAnswer(correct, raw, Math.round(performance.now() - started.current));
  }, [answer.kana, onAnswer, result]);

  const pick = useCallback(
    (option: FormSpec) => {
      if (result) return;
      onAnswer(option.id === form.id, option.label, Math.round(performance.now() - started.current));
    },
    [form.id, onAnswer, result],
  );

  useEffect(() => {
    if (kind !== 'recognition' || result) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const n = Number.parseInt(e.key, 10);
      const option = options[n - 1];
      if (n >= 1 && n <= 4 && option) {
        e.preventDefault();
        pick(option);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [kind, options, pick, result]);

  const pct = total > 0 ? (index / total) * 100 : ((index % 5) / 5) * 100;

  useEffect(() => {
    if (!result) return;
    const tick = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(tick);
  }, [result]);

  return (
    <section
      ref={cardRef}
      tabIndex={-1}
      className={`animate-fade-in outline-none rounded-lg p-4 transition-[filter] duration-500 motion-reduce:animate-none motion-reduce:transition-none ${
        result ? 'bg-error-bg [filter:drop-shadow(0_0_26px_var(--color-error-glow))]' : ''
      }`}
      aria-label={kind === 'recognition' ? 'Recognition question' : `${form.label} · ${formLabel(form.hint)}`}
    >
      <div className="flex items-baseline justify-between text-sm text-muted mb-2">
        <span className="tabular-nums">{total > 0 ? `${index + 1} / ${total}` : 'Endless'}</span>
        {kind === 'recognition' && <span>Recognition</span>}
      </div>
      <div
        role="progressbar"
        aria-label="Session progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        className="h-1.5 rounded-pill bg-surface-2 overflow-hidden mb-8"
      >
        <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>

      {kind === 'recognition' ? (
        <div className="text-center">
          <p className="text-sm text-fg-secondary mb-4">Which form is this?</p>
          <p className={`text-4xl sm:text-5xl ${help !== 'challenge' ? GROUP_TONE[verb.type] : 'text-fg'}`}>
            <FuriganaText word={answer.kanji} reading={answer.kana} showFuri={showFuri} />
          </p>
          {showRomaji && <p className="mt-2 text-sm text-muted">{toRomaji(answer.kana)}</p>}
          <p className="mt-3 text-base text-fg-secondary">
            {verb.kanji} <span className="text-muted">· {verb.eng}</span>
          </p>
          {help !== 'challenge' && <p className="mt-1 text-sm text-muted">{GROUP_LABEL[verb.type]}</p>}
          <div className="grid sm:grid-cols-2 gap-2 mt-6 text-left">
            {options.map((option, i) => (
              <button
                key={option.id}
                type="button"
                disabled={!!result}
                onClick={() => pick(option)}
                className="min-h-[44px] px-4 py-3 rounded-md border border-border bg-surface-2 text-sm font-medium text-fg-secondary cursor-pointer transition-colors hover:border-border-strong hover:text-fg disabled:opacity-60 disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className="text-muted mr-2">{i + 1}</span>
                <span lang="ja" className="text-fg">
                  {option.label}
                </span>
                <span className="ml-2 text-xs text-muted">{formLabel(option.hint)}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center">
          <p className="inline-flex items-baseline gap-2 rounded-pill border border-accent-mid bg-accent-soft px-4 py-1.5 mb-7">
            <span lang="ja" className="font-display text-xl leading-none text-fg">
              {form.label}
            </span>
            <span className="text-xs text-fg-secondary">{formLabel(form.hint)}</span>
          </p>
          <p className={`text-4xl sm:text-5xl ${help !== 'challenge' ? GROUP_TONE[verb.type] : 'text-fg'}`}>
            <FuriganaText word={prompt.kanji} reading={prompt.kana} showFuri={showFuri} />
          </p>
          {showRomaji && <p className="mt-2 text-sm text-muted">{toRomaji(prompt.kana)}</p>}
          <p className="mt-3 text-base text-fg-secondary">{verb.eng}</p>
          {help !== 'challenge' && <p className="mt-1 text-sm text-muted">{GROUP_LABEL[verb.type]}</p>}
          <div className="flex gap-2 mt-6">
            <input
              ref={inputRef}
              defaultValue=""
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submit();
                }
              }}
              disabled={!!result}
              aria-label={`Answer in kana: ${form.label}, ${form.hint}`}
              placeholder="Type in kana"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="flex-1 min-h-[52px] px-4 text-lg bg-surface-2 border-2 border-border-strong rounded-lg text-fg placeholder:text-muted outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg transition-colors motion-reduce:transition-none disabled:opacity-60"
            />
            <button
              type="button"
              onClick={submit}
              disabled={!value.trim() || !!result}
              className="min-w-[88px] min-h-[52px] px-4 rounded-lg bg-accent text-white font-semibold cursor-pointer transition-colors hover:bg-accent/80 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Check
            </button>
          </div>
        </div>
      )}

      <div aria-live="polite" className="mt-6">
        {result && (
          <div className="rounded-md p-4 animate-slide-up">
            <p className="text-error font-semibold">Not quite</p>
            {kind === 'recognition' && <p className="text-sm text-fg-secondary mt-1">You picked: {result.given}</p>}
            <div className="mt-2 text-base">
              <span className="text-muted text-sm mr-2">Answer</span>
              <FuriganaText word={answer.kanji} reading={answer.kana} showFuri={showFuri} />
              {showRomaji && <span className="text-muted text-sm ml-2">{toRomaji(answer.kana)}</span>}
            </div>
            {kind === 'typing' && (
              <p className="mt-2 text-fg-secondary">
                <span className="text-muted text-sm mr-2">You wrote</span>
                <Diff given={result.given} expected={answer.kana} />
              </p>
            )}
            <p className="mt-2 text-sm text-muted">{answer.rule}</p>
            {kind === 'recognition' && (
              <p className="mt-1 text-sm text-muted">
                Correct form: {form.label} · {formLabel(form.hint)}
              </p>
            )}
            <button
              type="button"
              onClick={onAdvance}
              className="mt-4 min-h-[44px] px-5 rounded-md bg-surface-3 border border-border-strong text-sm font-semibold text-fg cursor-pointer hover:border-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span aria-hidden className="relative inline-flex w-2 h-2 mr-2 align-middle">
                <span key={left} className="absolute inset-0 rounded-full bg-gold animate-ping motion-reduce:animate-none" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-gold" />
              </span>
              Continue
              <span aria-hidden className="ml-2 font-normal text-muted">
                {left > 0 ? `· continuing in ${left}s…` : '· continuing…'}
              </span>
            </button>
            <p className="mt-2 text-xs text-muted">Enter to skip</p>
          </div>
        )}
      </div>
    </section>
  );
}
