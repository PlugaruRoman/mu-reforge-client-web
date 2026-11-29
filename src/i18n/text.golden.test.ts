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

    expect(KEYS.length).toBe(3780);
    expect(hashes).toEqual({
      en: '77df3d68236dc658',
      bg: 'b4e6997d3c5dbbd0',
      zh: '86b8fec9ad2aeda2',
      fr: '4a15081d5e78da2f',
      de: '0a33380be5e3794e',
      it: 'eec9ad4e7d65354b',
      ja: '6833aee81248f4b8',
      ko: 'cf6588a1e3080d45',
      pl: '1781a8a29dea21c9',
      pt: '16baa18bafb65003',
      ro: 'c8c0a04a47c687a0',
      ru: '13fc6e6be1f1dd2d',
      es: 'c7c8b79916f11316',
      th: 'caffccfdc5f167d4',
      vi: '64e15efe62185e37',
      ar: '5507cfb47ae101c1',
      bn: 'd092c7be436ef14f',
      ca: '94a2c63ee6f5bd1e',
      cs: 'fb2ba84719dc3b5a',
      el: 'd1bade44f1736d9e',
      eu: '9e70cfd5d87e536c',
      fa: 'a7326b3b27098d05',
      fil: '52cbe51e2ac58b5a',
      hi: '337f81aed330f1d5',
      hu: '04cc4aa4cf5e2d78',
      id: '3ea225eb37bf7bbb',
      'sr-Latn': '01f4dfd40f3626ba',
      tr: '7da4ee36dda5f446',
      uk: '59e9ad31ba31f200',
      ur: 'e02c670c3df45707',
      'zh-Hant': '48775e8c06cf504c',
    });
  });
});
