import { VERBS } from '../../data/verbs';

export type VerbType = 'u' | 'ru' | 'irr';

export interface Verb {
  kanji: string;
  kana: string;
  type: VerbType;
  eng: string;
  jlpt: 'N5' | 'N4';
}

export type FormId = 'dictionary' | 'masu' | 'masen' | 'mashita' | 'masen-deshita' | 'te' | 'naide' | 'ta' | 'nakatta' | 'nai';

export interface FormSpec {
  id: FormId;
  label: string;
  hint: string;
}

export interface Conjugated {
  kana: string;
  kanji: string;
  rule: string;
}

export const FORMS: FormSpec[] = [
  { id: 'dictionary', label: '辞書形', hint: 'dictionary · plain present' },
  { id: 'masu', label: 'ます', hint: 'polite present' },
  { id: 'masen', label: 'ません', hint: 'polite negative' },
  { id: 'mashita', label: 'ました', hint: 'polite past' },
  { id: 'masen-deshita', label: 'ませんでした', hint: 'polite past negative' },
  { id: 'te', label: 'て', hint: 'te form' },
  { id: 'naide', label: 'ないで', hint: 'te form negative' },
  { id: 'ta', label: 'た', hint: 'ta form · plain past' },
  { id: 'nakatta', label: 'なかった', hint: 'ta form negative · plain past negative' },
  { id: 'nai', label: 'ない', hint: 'nai form · plain negative' },
];

export { VERBS };

type StemKind = 'masu' | 'nai' | 'te' | 'ta';

interface Stem {
  kanji: string;
  kana: string;
  rule: string;
}

const GODAN_ENDINGS: Record<StemKind, Record<string, string>> = {
  masu: { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' },
  nai: { う: 'わ', く: 'か', ぐ: 'が', す: 'さ', つ: 'た', ぬ: 'な', ぶ: 'ば', む: 'ま', る: 'ら' },
  te: { う: 'って', つ: 'って', る: 'って', む: 'んで', ぶ: 'んで', ぬ: 'んで', く: 'いて', ぐ: 'いで', す: 'して' },
  ta: { う: 'った', つ: 'った', る: 'った', む: 'んだ', ぶ: 'んだ', ぬ: 'んだ', く: 'いた', ぐ: 'いだ', す: 'した' },
};

const SURU: Record<StemKind, Stem> = {
  masu: { kanji: 'し', kana: 'し', rule: '' },
  nai: { kanji: 'しない', kana: 'しない', rule: '' },
  te: { kanji: 'して', kana: 'して', rule: '' },
  ta: { kanji: 'した', kana: 'した', rule: '' },
};

const KURU: Record<StemKind, Stem> = {
  masu: { kanji: '来', kana: 'き', rule: '' },
  nai: { kanji: '来ない', kana: 'こない', rule: '' },
  te: { kanji: '来て', kana: 'きて', rule: '' },
  ta: { kanji: '来た', kana: 'きた', rule: '' },
};

function base(verb: Verb, kind: StemKind): Stem {
  if (verb.type === 'irr') {
    const suffix = verb.kanji.endsWith('する') ? SURU[kind] : KURU[kind];
    const kanji = verb.kanji.slice(0, -2) + suffix.kanji;
    const full = kind === 'masu' ? `${kanji}ます` : kanji;
    return { kanji, kana: verb.kana.slice(0, -2) + suffix.kana, rule: `Exception: ${verb.kanji} → ${full}` };
  }

  if (verb.type === 'ru') {
    const suffix = kind === 'masu' ? '' : kind === 'nai' ? 'ない' : kind === 'te' ? 'て' : 'た';
    return {
      kanji: verb.kanji.slice(0, -1) + suffix,
      kana: verb.kana.slice(0, -1) + suffix,
      rule: `Group 2 · drop る + ${kind === 'masu' ? 'ます' : suffix}`,
    };
  }

  if (verb.kanji.endsWith('行く') && (kind === 'te' || kind === 'ta')) {
    const suffix = kind === 'te' ? '行って' : '行った';
    return {
      kanji: verb.kanji.slice(0, -2) + suffix,
      kana: verb.kana.slice(0, -2) + (kind === 'te' ? 'いって' : 'いった'),
      rule: `Exception: 行く → ${suffix}`,
    };
  }

  if (verb.kanji === 'ある' && kind === 'nai') {
    return { kanji: 'ない', kana: 'ない', rule: 'Exception: ある → ない' };
  }

  const last = verb.kana.slice(-1);
  const ending = GODAN_ENDINGS[kind][last];
  if (!ending) throw new Error(`Unsupported godan ending: ${verb.kanji}`);
  const rule =
    kind === 'masu'
      ? `Group 1 · ${last} → ${ending} + ます`
      : kind === 'nai'
        ? `Group 1 · ${last} → ${ending}ない`
        : `Group 1 · ${last} → ${ending}`;
  const suffix = kind === 'nai' ? `${ending}ない` : ending;
  return { kanji: verb.kanji.slice(0, -1) + suffix, kana: verb.kana.slice(0, -1) + suffix, rule };
}

export function conjugate(verb: Verb, form: FormId): Conjugated {
  if (form === 'dictionary') {
    return { kanji: verb.kanji, kana: verb.kana, rule: 'Dictionary form — the base nothing is derived from' };
  }

  if (form === 'nai' || form === 'te' || form === 'ta') return base(verb, form);

  if (form === 'masu') {
    const masu = base(verb, 'masu');
    return { kanji: `${masu.kanji}ます`, kana: `${masu.kana}ます`, rule: masu.rule };
  }

  if (form === 'naide' || form === 'nakatta') {
    const nai = base(verb, 'nai');
    return form === 'naide'
      ? { kanji: `${nai.kanji}で`, kana: `${nai.kana}で`, rule: 'ない form + で' }
      : {
          kanji: `${nai.kanji.slice(0, -1)}かった`,
          kana: `${nai.kana.slice(0, -1)}かった`,
          rule: 'ない form − い + かった',
        };
  }

  const masu = base(verb, 'masu');
  const suffix = form === 'masen' ? 'ません' : form === 'mashita' ? 'ました' : 'ませんでした';
  return { kanji: masu.kanji + suffix, kana: masu.kana + suffix, rule: `ます-stem + ${suffix}` };
}
