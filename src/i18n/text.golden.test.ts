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

    expect(KEYS.length).toBe(3874);
    expect(hashes).toEqual({
      en: 'd23e106a035c4249',
      bg: '2d263e24688fd2d1',
      zh: 'bb14009140f3bea6',
      fr: 'e9f0ca064a4bfecc',
      de: '9c9b27b2fccd9e22',
      it: 'c6f71a3ac5e9808d',
      ja: '203ce835da2bf417',
      ko: '00026da1fbd826bc',
      pl: '7b1c297f036d4cc8',
      pt: 'c0df6a949918f75d',
      ro: 'dd7249b72b4ef9a2',
      ru: '3fe111985c8a3b97',
      es: '745b5673387706de',
      th: '2a9e7f6008f6805f',
      vi: '11431d270cfbb41d',
      ar: 'c980871d88356fda',
      bn: '175795ddcb52fae9',
      ca: '2b17e71ecdd13592',
      cs: 'dc27c9a20c891616',
      el: 'f65d7f9aaaba441c',
      eu: '52dfa030377264fd',
      fa: '35b8990dbe3773e2',
      fil: '94a48103cd8a6903',
      hi: 'a57cd67468238e48',
      hu: 'f827fec8e99e9f15',
      id: '95b2893cf54c3bac',
      'sr-Latn': 'aa6048128945c11d',
      tr: '56b2a11798a9bca4',
      uk: '16f97b769a4002a7',
      ur: 'ef71d184710cc3ba',
      'zh-Hant': 'f3f19b7bb8f046bf',
    });
  });
});
