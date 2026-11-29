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

    expect(KEYS.length).toBe(3867);
    expect(hashes).toEqual({
      en: '10499c7802b965f3',
      bg: '6f47db171bf29e9f',
      zh: 'a0f8fd5ad4197e64',
      fr: '1ebe5fa7daf0599b',
      de: '9c9379466ffd24a1',
      it: '7c66fda8b520d4da',
      ja: '2732b3c849c0c3b7',
      ko: '95a12d918b66d56d',
      pl: '82b13526cc1cd7a8',
      pt: 'ea3e96a77b3002cc',
      ro: '8bb5b4e3e65b2845',
      ru: 'bbb7ca20d53a943a',
      es: '330bd807eb17d8bb',
      th: '896d4f2dd62c6177',
      vi: 'd9f57c4f687da021',
      ar: '132a1d81be646101',
      bn: 'b36bda1bbb84c57a',
      ca: 'c796c2d15ac26e21',
      cs: '31aada64ed04afec',
      el: '51b1674bef5b2beb',
      eu: '792b3bc5e2ae44a6',
      fa: 'efaefa645d7e1b3a',
      fil: 'c43d0d2060755e8d',
      hi: '8af00a9b6c5505b0',
      hu: '5ef3ff6e97ebe580',
      id: '3a5a85ae6db8ace6',
      'sr-Latn': '8f546ba2b1150478',
      tr: '21e6d8301eb144d3',
      uk: '5a712dd47c0f29d1',
      ur: '0767380c3ffe5d2d',
      'zh-Hant': 'e6a0528a0b70d49b',
    });
  });
});
