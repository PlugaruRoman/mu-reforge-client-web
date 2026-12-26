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

    expect(KEYS.length).toBe(4177);
    expect(hashes).toEqual({
      en: '679b84477589f658',
      bg: '2620b27687c88534',
      zh: 'f73da506a207bf08',
      fr: '4823aae8519694c2',
      de: '4963b9ab37faa34c',
      it: '44fb3aa6616aa9fb',
      ja: '4fe7b072a55e5069',
      ko: '68d8b9ad73432464',
      pl: '0f2387582c3618d4',
      pt: '515800fee417a2cb',
      ro: 'fb5fc4ea9636820b',
      ru: 'd4488b013a8dce49',
      es: '461794baf769d23e',
      th: '99baa07867805321',
      vi: '027c1432141e61d1',
      ar: '13908b35c2fd2cb7',
      bn: 'c1f7e08760b2e8a2',
      ca: '6a724df4ed1738d9',
      cs: '7df29a58f9f9f4ec',
      el: 'fad6d79be23ab8d9',
      eu: 'f5c9674412186fac',
      fa: '718f71d8c35fd92f',
      fil: '290f9b63196a1a18',
      hi: '5e3de679ed6db1c6',
      hu: 'a0cba911fec1e8c5',
      id: '3894349fdd13e4a6',
      'sr-Latn': '262ae8ab25a367c5',
      tr: 'e8f8039917997fbb',
      uk: '542bb1d1e6ae80e5',
      ur: '7ae5454850d87793',
      'zh-Hant': '27feef61f9d79868',
    });
  });
});
