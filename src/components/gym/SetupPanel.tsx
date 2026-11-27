import { FORMS } from '../../lib/conjugation';
import type { FormId, VerbType } from '../../lib/conjugation';
import { GROUP_LABEL, type HelpLevel, type Prefs, type QuestionKind, type SessionLength } from './types';

interface Props {
  prefs: Prefs;
  onChange: (prefs: Prefs) => void;
  onStart: () => void;
}

const LENGTHS: { value: SessionLength; label: string }[] = [
  { value: 20, label: '20 questions' },
  { value: 50, label: '50 questions' },
  { value: 0, label: 'Endless' },
];

const HELP: { value: HelpLevel; label: string; note: string }[] = [
  { value: 'beginner', label: 'Beginner', note: 'Furigana, romaji and verb group' },
  { value: 'normal', label: 'Normal', note: 'Furigana and verb group' },
  { value: 'challenge', label: 'Challenge', note: 'No hints at all' },
];

const MODES: { value: QuestionKind; label: string }[] = [
  { value: 'typing', label: 'Type answers' },
  { value: 'recognition', label: 'Choose form' },
];

const chip = (selected: boolean) =>
  `min-h-[44px] px-4 py-2 rounded-md border text-sm font-medium cursor-pointer select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
    selected
      ? 'bg-accent border-accent text-white shadow-[0_0_0_1px_var(--color-accent)]'
      : 'bg-surface-2 border-border text-fg-secondary hover:border-border-strong hover:text-fg'
  }`;

export function SetupPanel({ prefs, onChange, onStart }: Props) {
  const toggleForm = (id: FormId) =>
    onChange({
      ...prefs,
      forms: prefs.forms.includes(id) ? prefs.forms.filter((f) => f !== id) : [...prefs.forms, id],
    });

  const toggleGroup = (group: VerbType) =>
    onChange({
      ...prefs,
      groups: prefs.groups.includes(group) ? prefs.groups.filter((g) => g !== group) : [...prefs.groups, group],
    });

  const toggleKind = (kind: QuestionKind) =>
    onChange({
      ...prefs,
      kinds: prefs.kinds.includes(kind) ? prefs.kinds.filter((k) => k !== kind) : [...prefs.kinds, kind],
    });

  const ready = prefs.forms.length > 0 && prefs.groups.length > 0 && prefs.kinds.length > 0;
  const minutes = prefs.length === 0 ? null : Math.round((prefs.length * 12) / 60);

  const preset = (next: Partial<Prefs>) => onChange({ ...prefs, ...next });

  return (
    <section className="animate-fade-in space-y-7">
      <header>
        <h2 className="font-display text-3xl font-bold tracking-tight">Conjugation Gym</h2>
        <p className="text-fg-secondary mt-2">
          Conjugate verbs into the form shown. Type the answer in kana, or pick the form from four options.
        </p>
      </header>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Quick start</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => preset({ groups: ['u', 'ru', 'irr'], forms: FORMS.map((f) => f.id), level: 'N5' })}
            className={chip(false)}
          >
            N5 review
          </button>
          <button type="button" onClick={() => preset({ groups: ['irr'], level: 'all' })} className={chip(false)}>
            Irregulars only
          </button>
        </div>
      </div>

      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Forms</legend>
        <div className="flex flex-wrap gap-2">
          {FORMS.map((form) => {
            const selected = prefs.forms.includes(form.id);
            return (
              <button
                key={form.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleForm(form.id)}
                className={`${chip(selected)} flex flex-col items-start gap-0.5`}
              >
                <span className="font-display text-base leading-none">{form.label}</span>
                <span className={`text-[11px] leading-tight ${selected ? 'text-white/75' : 'text-muted'}`}>{form.hint}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Verb groups</legend>
        <div className="flex flex-wrap gap-2">
          {(['u', 'ru', 'irr'] as VerbType[]).map((group) => (
            <button
              key={group}
              type="button"
              aria-pressed={prefs.groups.includes(group)}
              onClick={() => toggleGroup(group)}
              className={chip(prefs.groups.includes(group))}
            >
              {GROUP_LABEL[group]}
            </button>
          ))}
          <span className="self-center text-xs text-muted">{prefs.level === 'N5' ? 'N5 verbs only' : 'All verbs'}</span>
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Question type</legend>
        <div className="flex flex-wrap gap-2">
          {MODES.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={prefs.kinds.includes(option.value)}
              onClick={() => toggleKind(option.value)}
              className={chip(prefs.kinds.includes(option.value))}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted mt-2">
          {prefs.kinds.length === 2
            ? 'Both — questions alternate randomly'
            : prefs.kinds[0] === 'typing'
              ? 'Type the form in kana'
              : 'Pick the form, no typing'}
        </p>
      </fieldset>

      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Session length</legend>
        <div className="flex flex-wrap gap-2">
          {LENGTHS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={prefs.length === option.value}
              onClick={() => onChange({ ...prefs, length: option.value })}
              className={chip(prefs.length === option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Help level</legend>
        <div className="grid sm:grid-cols-3 gap-2">
          {HELP.map((option) => {
            const selected = prefs.help === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange({ ...prefs, help: option.value })}
                className={`min-h-[44px] px-4 py-3 rounded-md border text-left cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
                  selected
                    ? 'bg-accent-soft border-accent text-fg'
                    : 'bg-surface-2 border-border text-fg-secondary hover:border-border-strong hover:text-fg'
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <span
                    aria-hidden
                    className={`grid place-items-center w-4 h-4 rounded-full border text-[10px] leading-none ${
                      selected ? 'bg-accent border-accent text-white' : 'border-border-strong'
                    }`}
                  >
                    {selected ? '✓' : ''}
                  </span>
                  {option.label}
                </span>
                <span className={`block text-xs mt-1 ml-6 ${selected ? 'text-fg-secondary' : 'text-muted'}`}>{option.note}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-3">
        <button
          type="button"
          onClick={onStart}
          disabled={!ready}
          className="w-full min-h-[52px] px-6 rounded-lg bg-accent text-white text-lg font-semibold cursor-pointer transition-colors hover:bg-accent/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Start
        </button>
        <p className="text-sm text-muted text-center">
          {ready
            ? prefs.length === 0
              ? 'Endless · go until you stop'
              : `${prefs.length} questions · about ${minutes} minutes`
            : 'Pick at least one form, one verb group and one question type.'}
        </p>
      </div>
    </section>
  );
}
