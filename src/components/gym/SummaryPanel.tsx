import { FORMS, conjugate } from '../../lib/conjugation';
import { FuriganaText } from '../FuriganaText';
import { formLabel, GROUP_LABEL, type Attempt } from './types';

interface Props {
  attempts: Attempt[];
  durationMs: number;
  onReview: () => void;
  onNew: () => void;
}

const clock = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function Stat({ value, label, tone = 'text-fg' }: { value: string; label: string; tone?: string }) {
  return (
    <div className="text-center">
      <div className={`text-2xl sm:text-3xl font-bold tabular-nums ${tone}`}>{value}</div>
      <div className="text-xs text-muted uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}

export function SummaryPanel({ attempts, durationMs, onReview, onNew }: Props) {
  const total = attempts.length;
  const correct = attempts.filter((a) => a.correct).length;
  const accuracy = total ? Math.round((correct / total) * 100) : 0;
  const avg = total ? attempts.reduce((sum, a) => sum + a.ms, 0) / total / 1000 : 0;
  let streak = 0;
  let bestStreak = 0;
  for (const a of attempts) {
    streak = a.correct ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }

  const byForm = FORMS.map((form) => {
    const rows = attempts.filter((a) => a.form.id === form.id);
    return {
      form,
      count: rows.length,
      pct: rows.length ? Math.round((rows.filter((a) => a.correct).length / rows.length) * 100) : null,
    };
  }).filter((row) => row.count > 0);

  const spots = new Map<string, { form: Attempt['form']; group: Attempt['verb']['type']; count: number; correct: number }>();
  for (const a of attempts) {
    const key = `${a.form.id}|${a.verb.type}`;
    const spot = spots.get(key) ?? { form: a.form, group: a.verb.type, count: 0, correct: 0 };
    spot.count += 1;
    spot.correct += a.correct ? 1 : 0;
    spots.set(key, spot);
  }
  const weak = [...spots.values()]
    .filter((s) => s.count >= 3 && s.correct / s.count < 0.8)
    .toSorted((a, b) => a.correct / a.count - b.correct / b.count || b.count - a.count)[0];
  const weakPct = weak ? Math.round((weak.correct / weak.count) * 100) : 0;

  const missed = attempts.filter((a) => !a.correct).slice(0, 40);

  return (
    <section className="animate-slide-up space-y-7">
      <header className="text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight">Session complete</h2>
        <p className="text-fg-secondary mt-1">
          {correct} of {total} correct.
        </p>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-lg bg-surface-2 border border-border p-5">
        <Stat value={`${accuracy}%`} label="Accuracy" tone={accuracy >= 80 ? 'text-success' : 'text-error'} />
        <Stat value={clock(durationMs)} label="Time" />
        <Stat value={`${avg.toFixed(1)}s`} label="Per answer" />
        <Stat value={String(bestStreak)} label="Best streak" tone="text-gold" />
      </div>

      {weak && (
        <p className="rounded-md bg-gold-soft border border-gold/30 px-4 py-3 text-sm text-gold">
          Weak spot · {weak.form.label} with {GROUP_LABEL[weak.group]} · {weakPct}%
        </p>
      )}

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Per form</h2>
        <ul className="list-none m-0 p-0 divide-y divide-border rounded-lg border border-border bg-surface-2">
          {byForm.map(({ form, count, pct }) => (
            <li key={form.id} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
              <span>
                <span className="font-display text-base">{form.label}</span>
                <span className="text-muted ml-2">{formLabel(form.hint)}</span>
              </span>
              <span className="tabular-nums">
                <span className={(pct ?? 0) >= 80 ? 'text-success' : 'text-error'}>{pct}%</span>
                <span className="text-muted ml-2">{count}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Missed questions</h2>
        {missed.length === 0 ? (
          <p className="text-sm text-success">Nothing missed. Clean run.</p>
        ) : (
          <ul className="list-none m-0 p-0 space-y-2">
            {missed.map((a, i) => {
              const answer = conjugate(a.verb, a.form.id);
              return (
                <li key={`${a.form.id}-${i}`} className="rounded-md border border-border bg-surface p-3 text-sm">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-base">
                      <FuriganaText word={a.verb.kanji} reading={a.verb.kana} showFuri={false} />
                    </span>
                    <span className="text-muted">
                      {a.form.label} · {formLabel(a.form.hint)}
                    </span>
                    <span className="ml-auto text-error">{a.given}</span>
                    <span className="text-success">{answer.kana}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={onReview}
          disabled={missed.length === 0}
          className="flex-1 min-h-[48px] px-5 rounded-lg bg-surface-3 border border-border-strong font-semibold text-fg cursor-pointer transition-colors hover:border-muted disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Review mistakes
        </button>
        <button
          type="button"
          onClick={onNew}
          className="flex-1 min-h-[48px] px-5 rounded-lg bg-accent text-white font-semibold cursor-pointer transition-colors hover:bg-accent/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          New session
        </button>
      </div>
    </section>
  );
}
