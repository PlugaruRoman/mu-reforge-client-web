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

    expect(KEYS.length).toBe(4076);
    expect(hashes).toEqual({
      en: '647d453bd313672c',
      bg: '7d519bb35834528d',
      zh: 'f7ddb12e5525c589',
      fr: 'fa649184ac8478e0',
      de: '6ac8765ea0ab6140',
      it: '0be6ca7fa4e256cb',
      ja: '01a0207b90c0ad4d',
      ko: '6b8a1d960a7d84ba',
      pl: '5b7854ca8b303879',
      pt: 'b3b6eba729e4cd6c',
      ro: '3b1c8971f052b966',
      ru: '4fa6116d44eaf900',
      es: '2e02a67356a47e8d',
      th: '575a4c2bdc9f9f3a',
      vi: 'fc33623e9976985b',
      ar: '8c3220536e9f32e4',
      bn: '08e3bc4bff149cb6',
      ca: 'f7fb8a5df2c4345b',
      cs: '0191d98baff0a6ad',
      el: '34a9eed2f46e94cd',
      eu: 'f351d15074f8e906',
      fa: '70d3fe44cb16e964',
      fil: '1e2031b10f6918c6',
      hi: '86138fa1bce81527',
      hu: 'b5520baf41cbdca1',
      id: '61c96fb55f9c6b62',
      'sr-Latn': '02fd94dfa79de13e',
      tr: '48872ed7ab2e978a',
      uk: '616fab8ca74dbf6f',
      ur: 'def7a86a1c0feb7f',
      'zh-Hant': 'b8552108eea6d8e9',
    });
  });
});
