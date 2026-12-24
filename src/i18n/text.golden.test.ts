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

    expect(KEYS.length).toBe(3927);
    expect(hashes).toEqual({
      en: 'e6b5658fe4901a1e',
      bg: 'a987526eb86d5b3d',
      zh: 'be8855e7e8a55b5e',
      fr: 'e55dd7deff5ac625',
      de: '3a1c2c1c617cf3d7',
      it: '34de52508940d2da',
      ja: '8eeb4ca72048545d',
      ko: '54450be34299b31a',
      pl: '9f45871dcffcd752',
      pt: '1ea74e004e082e24',
      ro: '587a3cff6f622931',
      ru: 'cf985979d0f4cceb',
      es: '51a19349a71305be',
      th: '2cad4d6da6965feb',
      vi: 'dcb73daa8c9e0fd8',
      ar: '4db661d0be8c73da',
      bn: '62bb7cc7d8e3cdae',
      ca: 'cc2aa0862332c1e9',
      cs: '5a5e22df6b02182b',
      el: '18fb22bd68f89331',
      eu: 'e9587449d0098270',
      fa: '8ae55b337b324e4a',
      fil: '6306e50501a49cb8',
      hi: '181bb46ca64f5b32',
      hu: '643426b7e3dabc70',
      id: '33d591274611935f',
      'sr-Latn': '21aa52549889efee',
      tr: '09a8ccb6f2baf01f',
      uk: '6f00715673104181',
      ur: '7eb38ce4bda4e79e',
      'zh-Hant': '4e9e063b45ede426',
    });
  });
});
