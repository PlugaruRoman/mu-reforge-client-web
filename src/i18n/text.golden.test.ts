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
      en: '02a9078d75c7fd63',
      bg: 'd534d54fc007216d',
      zh: '9ed7575fcbc23d85',
      fr: '8e87b96a78cefcab',
      de: '4cb549af4d33b599',
      it: '81659197608ab7e9',
      ja: '2150fcf0327eebe7',
      ko: 'd7eec9e1556774b2',
      pl: 'd4f94b5197117666',
      pt: 'b6ec835f01768efd',
      ro: '5d78a0bc1bc00097',
      ru: '52f49bf11c7f7c78',
      es: '59db7c1b4e4d12b6',
      th: '19a334f886f5f440',
      vi: '0b82d0fa3e36e6ae',
      ar: '7951b455bfd9bf15',
      bn: '20d6f68a4e1e24fa',
      ca: '75d3853be3f1e6b9',
      cs: '86e7bf029a26a989',
      el: 'dced453d282f73af',
      eu: '1d4b51c49db58a4b',
      fa: '2ed5cb7ef3a9e0ab',
      fil: '44d549822c501bd8',
      hi: 'c5a20bce34239040',
      hu: 'fbd2da8faf778c58',
      id: '0172d17db3081a20',
      'sr-Latn': 'e216524c61d8a1cb',
      tr: 'a8bebb15186dbee5',
      uk: 'e1e9ebfac376aa9c',
      ur: '49fcb742722eea63',
      'zh-Hant': '1782709715f7e6a6',
    });
  });
});
