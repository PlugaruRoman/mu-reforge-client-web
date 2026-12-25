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

    expect(KEYS.length).toBe(4012);
    expect(hashes).toEqual({
      en: '5f70e30d086e0d7f',
      bg: '7d9c58c347e46512',
      zh: 'a87c7de860682e5b',
      fr: 'f79cc9ae3c8f2d06',
      de: 'e43e5a0bbfcb5f6a',
      it: 'fe6265c603fbb494',
      ja: 'c0fba50cc0632897',
      ko: '8b4e5511a2cc8d62',
      pl: '3dafed2c797bb329',
      pt: '72b0b3efef47a855',
      ro: '83d95f5871a236bc',
      ru: '59a2ac4348eee1fc',
      es: 'acb1746b38357892',
      th: 'e8a46911123bda47',
      vi: 'd931b68cc48b4b59',
      ar: '952e252c4f53c56e',
      bn: '731b89a61c42138a',
      ca: 'bf58c4182a836866',
      cs: 'b28c899500dcb4f7',
      el: '3f98e309862eba62',
      eu: '55bd5cf3eecab975',
      fa: '7782d887e5ccbf0d',
      fil: '9ae325e8cea6c595',
      hi: '1898904e10249431',
      hu: '9acf05a36bc63b4e',
      id: '4b9ac13d1cb15868',
      'sr-Latn': '321dfa6db5e502a6',
      tr: '261eedd6f8640966',
      uk: '76c658923b554630',
      ur: 'b907c33086a8868c',
      'zh-Hant': 'da695fc2094ed85b',
    });
  });
});
