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

    expect(KEYS.length).toBe(4172);
    expect(hashes).toEqual({
      en: '231d85f7b4b4e593',
      bg: 'cc97e773fd8bb741',
      zh: '37ac51e045bf439f',
      fr: 'f614806111f64a46',
      de: 'bfe4b90c2ff3cc1b',
      it: '76fbb5741d52ebf8',
      ja: '5b74470fc4ee83ef',
      ko: '66b9c0e5d86b8532',
      pl: '7e2a124b4786075b',
      pt: '5e2232002c12220d',
      ro: 'f2c7f70c4276e576',
      ru: '5a377686e82cc426',
      es: '338ab56d676a188f',
      th: '75258371ace9d7bf',
      vi: 'dea03ab61d62c908',
      ar: '0511ed1935041567',
      bn: '9b8f0944a9392931',
      ca: '3b6c914c4617c345',
      cs: '96a5e6021b4988a0',
      el: 'b872f6e4bf0a36a9',
      eu: 'cfd5614bc7440b75',
      fa: '127b594800e02797',
      fil: '1101e90fd7a8914c',
      hi: '96420d2d829b4935',
      hu: '881e0c0e98ccb0c9',
      id: '3d6b63e0037db066',
      'sr-Latn': 'b0b1012a2227820f',
      tr: '05d6f5f172f90c6a',
      uk: 'a361669f9f9741db',
      ur: 'cc4cc15a6a95858f',
      'zh-Hant': '13af9f1b78f7d3e7',
    });
  });
});
