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

    expect(KEYS.length).toBe(3772);
    expect(hashes).toEqual({
      en: 'a21e56e3d1a89f10',
      bg: '23de74dcbde99990',
      zh: '7a8ea877bbeba026',
      fr: 'f3b6337ab17e7403',
      de: 'af3a48ce38e4d9f0',
      it: '373300d4bf62ad94',
      ja: '32aaa192479960cc',
      ko: '755d534ec25aefe8',
      pl: 'f3796a0318076a20',
      pt: '87ba248ebfb40cb5',
      ro: '516e78c3540e5452',
      ru: 'fee827aa8bf66253',
      es: 'c0f16d813dac127d',
      th: 'c44a1f5384a0740e',
      vi: '82cad45872736a3a',
      ar: '32c04bc9350e8aee',
      bn: '1e24c62f7f591031',
      ca: 'a2ba33d0f2b64894',
      cs: '93006ea711317c22',
      el: '1563a85eb531f81f',
      eu: '8b2fc146ab5d1be0',
      fa: 'af3151b6a1d7d516',
      fil: '0214928ff92138f9',
      hi: '755398700856dd98',
      hu: '51d888f2b88db386',
      id: '127ece58b085c06b',
      'sr-Latn': 'f684da1ebe86e9c5',
      tr: '2d8fd8ed6e69efd4',
      uk: '594705ff248414aa',
      ur: '935f663ef8d45af1',
      'zh-Hant': '1a61570c186ceec6',
    });
  });
});
