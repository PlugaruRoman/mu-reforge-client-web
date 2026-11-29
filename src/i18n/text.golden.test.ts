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

    expect(KEYS.length).toBe(3809);
    expect(hashes).toEqual({
      en: '5a4fa2934d7c335e',
      bg: '2101205fb3d770f8',
      zh: 'c470efcfd962c0d4',
      fr: 'e60a25f1e455b26e',
      de: '4c0304fca72b8df1',
      it: '10c0dc81308401f3',
      ja: 'a93d0c62aa8f5abd',
      ko: '119ac27a857974f1',
      pl: 'bd620a2c659fdd51',
      pt: 'a80785da42e458fb',
      ro: '20950ca32efbfa05',
      ru: '883a31ee8d759a6f',
      es: '8bea8801798bca89',
      th: 'd3528261f30d1771',
      vi: '0e3c3a46993056b6',
      ar: '172eaad35e45dfc2',
      bn: '7b9e4e5574572291',
      ca: 'c09869f5a8a72aab',
      cs: '35226c2b1b950988',
      el: '32482839ba4a91b1',
      eu: '96361c3af2007c49',
      fa: 'b33f2ce73e11e261',
      fil: 'a382e118bbbc7379',
      hi: 'fe0a21e0374b5fee',
      hu: 'f368eef238975064',
      id: 'dd5b09a33749c6c7',
      'sr-Latn': '1330b549c649d26f',
      tr: '3acf4250e7d2dba5',
      uk: '77d019f55ac3d5cb',
      ur: '87299150d802ec8b',
      'zh-Hant': '113e53d9edac64e1',
    });
  });
});
