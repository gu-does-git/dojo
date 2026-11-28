import { describe, expect, it } from 'bun:test';
import { toHiragana } from 'wanakana';
import pastForm from '../../content/drills/past-form.json';
import teForm from '../../content/drills/te-form.json';
import { VERBS } from '../../data/verbs';
import { conjugate, type FormId } from './index';

function verb(kanji: string) {
  const found = VERBS.find((v) => v.kanji === kanji);
  if (!found) throw new Error(`Missing verb in lexicon: ${kanji}`);
  return found;
}

const CASES: Array<{ verb: string; form: FormId; kanji: string; kana: string }> = [
  { verb: '書く', form: 'dictionary', kanji: '書く', kana: 'かく' },
  { verb: '食べる', form: 'dictionary', kanji: '食べる', kana: 'たべる' },
  { verb: 'する', form: 'dictionary', kanji: 'する', kana: 'する' },
  { verb: '来る', form: 'dictionary', kanji: '来る', kana: 'くる' },
  { verb: 'ある', form: 'dictionary', kanji: 'ある', kana: 'ある' },
  { verb: '行く', form: 'dictionary', kanji: '行く', kana: 'いく' },

  { verb: '書く', form: 'masu', kanji: '書きます', kana: 'かきます' },
  { verb: '書く', form: 'masen', kanji: '書きません', kana: 'かきません' },
  { verb: '書く', form: 'mashita', kanji: '書きました', kana: 'かきました' },
  { verb: '書く', form: 'masen-deshita', kanji: '書きませんでした', kana: 'かきませんでした' },
  { verb: '書く', form: 'te', kanji: '書いて', kana: 'かいて' },
  { verb: '書く', form: 'naide', kanji: '書かないで', kana: 'かかないで' },
  { verb: '書く', form: 'ta', kanji: '書いた', kana: 'かいた' },
  { verb: '書く', form: 'nakatta', kanji: '書かなかった', kana: 'かかなかった' },
  { verb: '書く', form: 'nai', kanji: '書かない', kana: 'かかない' },

  { verb: '食べる', form: 'masu', kanji: '食べます', kana: 'たべます' },
  { verb: '食べる', form: 'masen', kanji: '食べません', kana: 'たべません' },
  { verb: '食べる', form: 'mashita', kanji: '食べました', kana: 'たべました' },
  { verb: '食べる', form: 'masen-deshita', kanji: '食べませんでした', kana: 'たべませんでした' },
  { verb: '食べる', form: 'te', kanji: '食べて', kana: 'たべて' },
  { verb: '食べる', form: 'naide', kanji: '食べないで', kana: 'たべないで' },
  { verb: '食べる', form: 'ta', kanji: '食べた', kana: 'たべた' },
  { verb: '食べる', form: 'nakatta', kanji: '食べなかった', kana: 'たべなかった' },
  { verb: '食べる', form: 'nai', kanji: '食べない', kana: 'たべない' },

  { verb: 'する', form: 'masu', kanji: 'します', kana: 'します' },
  { verb: 'する', form: 'masen', kanji: 'しません', kana: 'しません' },
  { verb: 'する', form: 'mashita', kanji: 'しました', kana: 'しました' },
  { verb: 'する', form: 'masen-deshita', kanji: 'しませんでした', kana: 'しませんでした' },
  { verb: 'する', form: 'te', kanji: 'して', kana: 'して' },
  { verb: 'する', form: 'naide', kanji: 'しないで', kana: 'しないで' },
  { verb: 'する', form: 'ta', kanji: 'した', kana: 'した' },
  { verb: 'する', form: 'nakatta', kanji: 'しなかった', kana: 'しなかった' },
  { verb: 'する', form: 'nai', kanji: 'しない', kana: 'しない' },

  { verb: '来る', form: 'masu', kanji: '来ます', kana: 'きます' },
  { verb: '来る', form: 'masen', kanji: '来ません', kana: 'きません' },
  { verb: '来る', form: 'mashita', kanji: '来ました', kana: 'きました' },
  { verb: '来る', form: 'masen-deshita', kanji: '来ませんでした', kana: 'きませんでした' },
  { verb: '来る', form: 'te', kanji: '来て', kana: 'きて' },
  { verb: '来る', form: 'naide', kanji: '来ないで', kana: 'こないで' },
  { verb: '来る', form: 'ta', kanji: '来た', kana: 'きた' },
  { verb: '来る', form: 'nakatta', kanji: '来なかった', kana: 'こなかった' },
  { verb: '来る', form: 'nai', kanji: '来ない', kana: 'こない' },

  { verb: '行く', form: 'masu', kanji: '行きます', kana: 'いきます' },
  { verb: '行く', form: 'nai', kanji: '行かない', kana: 'いかない' },
  { verb: '行く', form: 'te', kanji: '行って', kana: 'いって' },
  { verb: '行く', form: 'ta', kanji: '行った', kana: 'いった' },
  { verb: '持って行く', form: 'te', kanji: '持って行って', kana: 'もっていって' },
  { verb: '持って行く', form: 'ta', kanji: '持って行った', kana: 'もっていった' },
  { verb: 'ある', form: 'te', kanji: 'あって', kana: 'あって' },
  { verb: 'ある', form: 'ta', kanji: 'あった', kana: 'あった' },
  { verb: 'ある', form: 'nai', kanji: 'ない', kana: 'ない' },
  { verb: 'ある', form: 'naide', kanji: 'ないで', kana: 'ないで' },
  { verb: 'ある', form: 'nakatta', kanji: 'なかった', kana: 'なかった' },
  { verb: '勉強する', form: 'masu', kanji: '勉強します', kana: 'べんきょうします' },
  { verb: '勉強する', form: 'ta', kanji: '勉強した', kana: 'べんきょうした' },
];

describe('conjugate', () => {
  for (const { verb: verbKanji, form, kanji: expectedKanji, kana } of CASES) {
    it(`${verbKanji} · ${form}`, () => {
      const result = conjugate(verb(verbKanji), form);
      expect(result.kanji).toBe(expectedKanji);
      expect(result.kana).toBe(kana);
    });
  }

  it('explains regular, ichidan, irregular and composed forms', () => {
    expect(conjugate(verb('書く'), 'ta').rule).toBe('Group 1 · く → いた');
    expect(conjugate(verb('食べる'), 'ta').rule).toBe('Group 2 · drop る + た');
    expect(conjugate(verb('行く'), 'te').rule).toBe('Exception: 行く → 行って');
    expect(conjugate(verb('ある'), 'nai').rule).toBe('Exception: ある → ない');
    expect(conjugate(verb('書く'), 'masen-deshita').rule).toBe('ます-stem + ませんでした');
    expect(conjugate(verb('書く'), 'nakatta').rule).toBe('ない form − い + かった');
  });

  it('never changes the verb in dictionary form', () => {
    for (const entry of VERBS) {
      expect(conjugate(entry, 'dictionary')).toEqual({
        kanji: entry.kanji,
        kana: entry.kana,
        rule: 'Dictionary form — the base nothing is derived from',
      });
    }
  });
});

describe('drill golden data', () => {
  const golden: Array<{ form: FormId; question: { prompt: string; answer: string; answerRomaji: string } }> = [
    ...pastForm.questions.map((question) => ({ form: 'ta' as FormId, question })),
    ...teForm.questions.map((question) => ({ form: 'te' as FormId, question })),
  ];

  it('covers all 100 drill questions', () => {
    expect(pastForm.questions).toHaveLength(50);
    expect(teForm.questions).toHaveLength(50);
    expect(golden).toHaveLength(100);
  });

  for (const { form, question } of golden) {
    it(`${form} · ${question.prompt}`, () => {
      const result = conjugate(verb(question.prompt), form);
      expect(result.kanji).toBe(question.answer);
      expect(result.kana).toBe(toHiragana(question.answerRomaji));
    });
  }
});
