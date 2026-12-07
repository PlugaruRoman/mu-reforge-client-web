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

    expect(KEYS.length).toBe(3877);
    expect(hashes).toEqual({
      en: '6d4fc4b540f6e9db',
      bg: '303864b3d1672c95',
      zh: '0b4bec2958a61837',
      fr: '6ce24c456d67459f',
      de: '1b1d836dc5725f28',
      it: '2bddc64d2375d569',
      ja: '148f564917cd37d1',
      ko: '138d098813060ee0',
      pl: '37fce7205b50d285',
      pt: 'e792a143e66f2427',
      ro: 'b46ed0c51f5f4dda',
      ru: 'dd36d539860f6da3',
      es: '88d7bb6ed5991871',
      th: '04615d21ac461856',
      vi: '43fe38be319c7c0a',
      ar: 'b5dab6225e8640b6',
      bn: '664ab60f5469f190',
      ca: '86b5e2ed2ac570bb',
      cs: '4b18c8fd0d94ccb6',
      el: '76e104e401dbc4c2',
      eu: '1544046cee93e77f',
      fa: 'd0cfe759160ae423',
      fil: '8d222d2438b7d099',
      hi: 'e5232806b131ce44',
      hu: 'd9a09fcb53a7d39d',
      id: '174e15aaef80448c',
      'sr-Latn': 'c9515f56f054a23e',
      tr: 'edd242f743ac4594',
      uk: 'e53c7283e7574f3f',
      ur: 'b91bd691e88cb46f',
      'zh-Hant': '34326147f18bff0f',
    });
  });
});
