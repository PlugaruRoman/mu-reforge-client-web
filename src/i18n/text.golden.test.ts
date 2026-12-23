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

    expect(KEYS.length).toBe(3894);
    expect(hashes).toEqual({
      en: '51e28cf188298edd',
      bg: '39c92c8e2c52e02c',
      zh: '181051db2f009687',
      fr: 'd370955775d71e3b',
      de: '7a1c13ac0d9d2198',
      it: 'c3dcdfc2cb6a457d',
      ja: '51c331dd8819c34c',
      ko: '415364e9b16961c9',
      pl: 'd8882a9dee111b94',
      pt: 'ae84a9ae91ccdcd5',
      ro: 'b17fc5921c35bac8',
      ru: '43e3d254f79de09a',
      es: 'b037ae08bd9c65ec',
      th: '2e797e4b42ca1a31',
      vi: 'ee37f4e9d5be7049',
      ar: '42f3540178529d30',
      bn: '36691c24d0856372',
      ca: 'cf4802fcf7f08655',
      cs: '491c4fbf0dfa1c94',
      el: '08379b1513fe2e0b',
      eu: 'abf356aae3b110ca',
      fa: '4174b6773df65884',
      fil: 'bbb9e7019ed231cf',
      hi: 'c5fd489aaa08f8ed',
      hu: 'a88ed9ab2768aa4d',
      id: 'cae38bb98631e8f2',
      'sr-Latn': '4f9bafeb02a9886b',
      tr: '23aa40c397926e9d',
      uk: 'b38969b3f15ee3d5',
      ur: '7650d719a1a0af6e',
      'zh-Hant': '9c3960c64c0b147c',
    });
  });
});
