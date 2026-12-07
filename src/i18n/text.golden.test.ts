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

    expect(KEYS.length).toBe(3871);
    expect(hashes).toEqual({
      en: '5db39275ff5b5229',
      bg: '74730ce1f8318107',
      zh: '5816ccaf829b206c',
      fr: '02cb29cef1bae5e7',
      de: '854992e1bb82c675',
      it: '4b4c53216e43bb30',
      ja: '2691dc3a29c62d76',
      ko: 'c527d42c857df9fc',
      pl: 'f5a90e18ae0a1314',
      pt: '0ed20f6c4f799ebb',
      ro: '56525e8587cfe174',
      ru: '2777e25fe494e248',
      es: '21fb0d9086764920',
      th: '0e38c4f7179b17b1',
      vi: '6d576f08d52a1bc6',
      ar: '039cbc3010738658',
      bn: '847a5eb8112ecb20',
      ca: '80662d35ee0765ea',
      cs: 'd48a116e80607ee0',
      el: 'dd16457e429c6e6d',
      eu: '648cff912d82cfcc',
      fa: '471c33f12068d751',
      fil: '72b8c54d0c8d6519',
      hi: '457e55376ba9a423',
      hu: 'fb22c08387312395',
      id: 'ea14ccc89de6764e',
      'sr-Latn': 'a7d5505207cc2d34',
      tr: 'b2e622e20e2440d8',
      uk: '1720b9abbe0b17b8',
      ur: '3064ad8b8ee05d1c',
      'zh-Hant': '50d67a378c36a4cb',
    });
  });
});
