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

    expect(KEYS.length).toBe(3864);
    expect(hashes).toEqual({
      en: '032b193d41d7d36c',
      bg: 'a6c6b4b0f74173b2',
      zh: '77df249fc8264d2c',
      fr: '4dbc41a213d3893b',
      de: 'a2ed4d0993172c86',
      it: '1ea73196ba0021d7',
      ja: '5913eed367ef44e9',
      ko: '56504d64635664f3',
      pl: '03a44ea01e0cbbb0',
      pt: '023b829bc395e87c',
      ro: '48f7ac99f43635ee',
      ru: '00d2bc59a8fe185c',
      es: 'a486c7a9b793348c',
      th: '1b526a4ee90a1b80',
      vi: 'b386826c77d9eb5b',
      ar: '7204a985b0821648',
      bn: '589780c2fcfa6e3c',
      ca: '0a712e9d841c6c88',
      cs: 'cdc0e28d55ddca6d',
      el: '314e278fb22dc634',
      eu: '47cb60287d0101c5',
      fa: 'b0b03581a3ec39fa',
      fil: 'ac897a9454f4d430',
      hi: '756927239c2d8167',
      hu: '31e3fbb4067820b9',
      id: '53a3aeb17f380dce',
      'sr-Latn': '3ecabdd3917ea655',
      tr: 'a639b6a86167a48a',
      uk: 'b102b59cd40a1ffc',
      ur: '1e489dc660a2fafa',
      'zh-Hant': 'fd7a0fe89ce0dc43',
    });
  });
});
