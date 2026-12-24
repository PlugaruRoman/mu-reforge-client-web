import { createHash } from 'crypto';
import { describe, expect, it } from 'vitest';
import { EN_TEXT, i18n, t, type TextKey } from './index';

/**
 * Pins what `t(key)` returns for every key in every language, switching the
 * language through the engine, plus each language's selector metadata. Moving
 * text between files must leave every hash as it is.
 */

const KEYS = (Object.keys(EN_TEXT) as TextKey[]).sort();

function languageHash(code: string): string {
  i18n.setLanguage(code);
  expect(i18n.language).toBe(code);

  const layer = i18n.current;
  const pack = layer.dataPack;
  const hash = createHash('sha256');
  hash.update(
    JSON.stringify([
      layer.name, layer.code, layer.aliases ?? [], layer.label, layer.region, layer.font ?? '',
      pack ? [pack.folder, pack.suffix, pack.encoding ?? '', !!pack.repairs, !!pack.itemNames, !!pack.dialogPages] : null,
    ])
  );
  for (const key of KEYS) hash.update(`${key}\t${t(key)}\t${i18n.translated(key)}\n`);
  return hash.digest('hex').slice(0, 16);
}

describe('text golden', () => {
  it('every key reads the same line in every language', () => {
    const was = i18n.language;
    const hashes = Object.fromEntries(i18n.languages.map(l => [l.code, languageHash(l.code)]));
    i18n.setLanguage(was);

    expect(KEYS.length).toBe(3937);
    expect(hashes).toEqual({
      en: '20e0e3cc0d0d77de',
      bg: '14b8adb8a96c6d2f',
      zh: '5083f9699f93d213',
      fr: 'a02cf49a111c8e7a',
      de: '67ec3e88b3f480cf',
      it: '25afec1be6e1ff21',
      ja: 'cd88d8d43a5525f2',
      ko: '18b2174295b3ae9a',
      pl: '4c729c91468f6e41',
      pt: '02c08b829e570e66',
      ro: '362ae62c1ea1f53b',
      ru: '1affa6496f2cd11a',
      es: '9e5d748e8b5060dc',
      th: 'cfbaa73a678fc695',
      vi: 'fdbe9b9988003f0e',
      ar: '4be1558a32bcb7d5',
      bn: '6cc0011bf6905d4a',
      ca: 'c62daf1859b81add',
      cs: 'ddaa2076c55f991e',
      el: '09b0fd1068fb0201',
      eu: 'f59d76945b8d8e80',
      fa: 'd03e669b9ce0f429',
      fil: '29a93a7f97540cb2',
      hi: '72b2ba73d0c16074',
      hu: '8c4a32ef34659f7e',
      id: 'd860d73b857b5502',
      'sr-Latn': '38857ca624e20bcc',
      tr: '44e50fedc214f3f0',
      uk: 'a77eb17ef7c35480',
      ur: '5b08aba88b8f8165',
      'zh-Hant': '126d134f54ffc21d',
    });
  });
});
