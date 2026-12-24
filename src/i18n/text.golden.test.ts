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

    expect(KEYS.length).toBe(3933);
    expect(hashes).toEqual({
      en: 'b6586995b2dc7283',
      bg: '4eaabaf8c4f46f99',
      zh: '8c0986438e87c724',
      fr: '72e745d3934f4db2',
      de: 'ae12acfc7c5eb4b5',
      it: '380e0d6ca765f54a',
      ja: 'c313116d42536b31',
      ko: '4eb41854a947d6f8',
      pl: '630bac44770b016b',
      pt: '7daa5a791a496f21',
      ro: 'cba5ce209135984e',
      ru: '74addcec02bff7af',
      es: '3c308a6c800011f6',
      th: '54e00dc24ce62792',
      vi: '0a0bdca509e155f0',
      ar: 'fc7a3a1552960272',
      bn: '973800998bf97b62',
      ca: 'd7965fd3d554d17c',
      cs: '515933fdd3fd2ca7',
      el: 'f46d5e705c0a30cc',
      eu: '3029f0f79190fa2f',
      fa: '829267ca2e74bfd7',
      fil: '199b969281685b46',
      hi: 'ea1d95e479b6acf2',
      hu: 'c39b063bb0e36199',
      id: 'a9af26e37971362d',
      'sr-Latn': '73a2fff682391191',
      tr: 'b6477154ec4de949',
      uk: '418c679777b5753f',
      ur: 'afe666b33c8f61fa',
      'zh-Hant': 'b15ba0b95b838b36',
    });
  });
});
