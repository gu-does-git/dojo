import type { FormId, FormSpec, Verb, VerbType } from '../../lib/conjugation';

export type HelpLevel = 'beginner' | 'normal' | 'challenge';
export type QuestionKind = 'typing' | 'recognition';
export type SessionLength = 20 | 50 | 0;
export type LevelFilter = 'all' | 'N5';

export interface Prefs {
  forms: FormId[];
  groups: VerbType[];
  length: SessionLength;
  help: HelpLevel;
  level: LevelFilter;
  kinds: QuestionKind[];
}

export interface GymQuestion {
  verb: Verb;
  form: FormSpec;
  promptForm: FormId;
  kind: QuestionKind;
  options: FormSpec[];
}

export interface Attempt {
  verb: Verb;
  form: FormSpec;
  promptForm: FormId;
  kind: GymQuestion['kind'];
  correct: boolean;
  ms: number;
  given: string;
}

export interface Feedback {
  given: string;
}

export const GROUP_LABEL: Record<VerbType, string> = {
  u: 'Godan',
  ru: 'Ichidan',
  irr: 'Irregular',
};

export const GROUP_TONE: Record<VerbType, string> = {
  u: 'text-gold',
  ru: 'text-accent-text',
  irr: 'text-success',
};

export const formLabel = (hint: string) => hint.charAt(0).toUpperCase() + hint.slice(1);

export const promptFormFor = (form: FormId): FormId => (form === 'dictionary' ? 'masu' : 'dictionary');

export const DEFAULT_PREFS: Prefs = {
  forms: ['dictionary', 'masu', 'masen', 'mashita', 'masen-deshita', 'te', 'naide', 'ta', 'nakatta', 'nai'],
  groups: ['u', 'ru', 'irr'],
  length: 20,
  help: 'normal',
  level: 'all',
  kinds: ['typing', 'recognition'],
};
